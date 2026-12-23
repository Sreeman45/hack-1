import { existsSync, mkdirSync, rmSync } from "node:fs";
import { basename, join } from "node:path";
import type { AgentWorkflowCheckpoint } from "@future-agi/omega-core";
import { runFlow, type FlowContext, type MutationState, type Transient } from "./flow.ts";
import { realModels, type Models } from "./models.ts";
import { isMutable, listMutations, type Mutation } from "./mutations.ts";
import { Clone, repoName, type QueuedRepo } from "./repo.ts";
import { writeReport } from "./report.ts";
import { createLog, errorText, killTree, readJson, runProc, sleep, systemTool, tail, writeAtomic, type Log } from "./util.ts";

interface Active {
  readonly start: MutationState;
  readonly checkpoint?: AgentWorkflowCheckpoint;
}

interface ProcMark {
  readonly pid: number;
  readonly at: number;
}

/** Reads lock.json or child.json. What they hold is never printed or logged, not even inside a parse error. */
function readMark(file: string): ProcMark | undefined {
  let mark: ProcMark | undefined;
  try {
    mark = readJson<ProcMark>(file);
    if (mark === undefined || (Number.isSafeInteger(mark.pid) && mark.pid > 0 && Number.isFinite(mark.at))) return mark;
  } catch {
    // Reported below, without the content.
  }
  throw new Error(`${basename(file)} is damaged; delete it if no other run is using this state folder`);
}

/** True only for the same process: Windows reuses pids, so the start time must match too. */
async function isAlive({ pid, at }: ProcMark): Promise<boolean> {
  const script = `$p = Get-Process -Id ${pid} -ErrorAction SilentlyContinue; if ($p) { ([DateTimeOffset]$p.StartTime).ToUnixTimeMilliseconds() }`;
  const result = await runProc([systemTool("WindowsPowerShell", "v1.0", "powershell.exe"), "-NoProfile", "-NonInteractive", "-Command", script], { cwd: process.cwd(), timeoutMs: 30_000 });
  const started = Number(result.stdout.trim());
  return started > 0 && Math.abs(started - at) < 5_000;
}

/** One repo's turn-by-turn progress. */
interface Lane {
  readonly name: string;
  readonly clone: Clone;
  pending?: Mutation[];
}

/** The paths are used as given: the command line checks them with projectPath first. */
export interface RunOptions {
  readonly queueFile: string;
  readonly stateDir: string;
  readonly hours: number;
  readonly maxMissed: number;
  readonly models?: Models;
}

export async function run(options: RunOptions): Promise<number> {
  const state = options.stateDir;
  mkdirSync(state, { recursive: true });
  const queue = readJson<QueuedRepo[]>(options.queueFile);
  if (!queue) throw new Error(`queue not found: ${options.queueFile}`);
  if (!process.env.GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not set");

  const lockFile = join(state, "lock.json");
  const childFile = join(state, "child.json");
  const activeFile = join(state, "active.json");
  const lock = readMark(lockFile);
  if (lock && (await isAlive(lock))) throw new Error(`another run is using ${state}`);
  const orphan = readMark(childFile);
  writeAtomic(lockFile, JSON.stringify({ pid: process.pid, at: Math.round(Date.now() - process.uptime() * 1000) }));

  const log = createLog(join(state, "run.jsonl"));
  // A killed run can leave its Tirion or test process editing the clone.
  if (orphan && (await isAlive(orphan))) {
    log("orphan_killed");
    killTree(orphan.pid);
    await sleep(2_000);
  }

  const deadline = Date.now() + options.hours * 3_600_000;
  let current = "starting";
  log("start", { pid: process.pid, hours: options.hours, queue: queue.map(repoName) });
  const heartbeat = setInterval(() => log("heartbeat", { current, minutesLeft: Math.round((deadline - Date.now()) / 60_000) }), 60_000);
  heartbeat.unref();

  const resultFile = (repo: string, id: string): string => join(state, "results", repo, `${id}.json`);
  const lanes: Lane[] = queue.map((repo) => ({
    name: repoName(repo),
    clone: new Clone(join(state, "repos", repoName(repo)), repo, (pid) => writeAtomic(childFile, JSON.stringify({ pid, at: Date.now() })))
  }));

  let missed = 0;
  const process1 = async (lane: Lane, active: Active): Promise<boolean> => {
    const { mutation } = active.start;
    current = `${lane.name} ${mutation.id}`;
    const transient: Transient = {};
    const ctx: FlowContext = {
      clone: lane.clone, log, deadline, transient, models: options.models ?? realModels,
      answerFile: join(state, "last-answer.txt"),
      saveCheckpoint: (checkpoint) => writeAtomic(activeFile, JSON.stringify({ start: active.start, checkpoint }))
    };
    if (!active.checkpoint) writeAtomic(activeFile, JSON.stringify(active));
    let result: MutationState;
    for (let waits = 0; ; waits++) {
      transient.reason = undefined;
      try {
        const latest = readJson<Active>(activeFile)!;
        result = await runFlow(ctx, latest.start, latest.checkpoint);
        break;
      } catch (error) {
        if (!transient.reason) {
          result = { ...active.start, status: "error", reason: errorText(error) };
          break;
        }
        const waitMs = Math.min(60_000 * 2 ** waits, 15 * 60_000);
        if (Date.now() + waitMs >= deadline) return false; // Left unfinished: the next run resumes it.
        log("wait", { repo: lane.name, mutation: mutation.id, waitMs, reason: transient.reason });
        await sleep(waitMs);
      }
    }
    if (result.status !== "repaired") await lane.clone.restore((await lane.clone.commitFor(mutation.id)) ?? active.start.base).catch((error) => log("restore_failed", { repo: lane.name, error: errorText(error) }));
    writeAtomic(resultFile(lane.name, mutation.id), JSON.stringify({ ...result, finishedAt: new Date().toISOString() }, null, 2));
    rmSync(activeFile, { force: true });
    log("result", { repo: lane.name, mutation: mutation.id, at: `${mutation.file}:${mutation.line}`, status: result.status, commit: result.commit, reason: result.reason });
    if (result.status !== "caught") missed++;
    writeReport(state);
    return true;
  };

  let reason = "queue finished";
  try {
    const active = readJson<Active>(activeFile);
    const lane = active && lanes.find((l) => l.name === active.start.repo);
    if (active && lane) {
      if (existsSync(resultFile(lane.name, active.start.mutation.id))) rmSync(activeFile, { force: true });
      else {
        await prepare(lane, state, log);
        log("resume", { repo: lane.name, mutation: active.start.mutation.id, finishedSteps: active.checkpoint?.completedNodeIds ?? [], next: active.checkpoint?.nextNodeIds ?? ["input"] });
        if (!(await process1(lane, active))) reason = "deadline reached";
      }
    }
    // Repos take turns, one mutation each, so a big repo cannot use up the night.
    let open = lanes;
    outer: while (open.length > 0 && reason === "queue finished") {
      for (const lane of open) {
        if (Date.now() >= deadline) { reason = "deadline reached"; break outer; }
        if (missed >= options.maxMissed) { reason = "max missed reached"; break outer; }
        try {
          if (!lane.pending) {
            current = `${lane.name} baseline`;
            lane.pending = (await prepare(lane, state, log)).filter((m) => !existsSync(resultFile(lane.name, m.id)));
            writeReport(state);
          }
          const mutation = lane.pending.shift();
          if (!mutation) continue;
          const start: MutationState = { repo: lane.name, base: await lane.clone.head(), mutation, status: "open", attempt: 0, reviews: [] };
          if (!(await process1(lane, { start }))) { reason = "deadline reached"; break outer; }
        } catch (error) {
          log("error", { repo: lane.name, error: errorText(error) });
          lane.pending ??= [];
        }
      }
      open = open.filter((lane) => lane.pending!.length > 0);
    }
  } finally {
    clearInterval(heartbeat);
    rmSync(lockFile, { force: true });
  }
  log("end", { reason, hoursLeft: Math.max(0, Number(((deadline - Date.now()) / 3_600_000).toFixed(2))), report: writeReport(state) });
  return 0;
}

/** Clone, install and prove the baseline once; later runs reuse it. Returns the repo's mutations, none when it is skipped. */
async function prepare({ name, clone }: Lane, state: string, log: Log): Promise<Mutation[]> {
  const file = join(state, "baseline", `${name}.json`);
  const known = readJson<{ ok: boolean; commit: string; ms: number }>(file);
  if (known?.ok && known.commit === clone.repo.commit && existsSync(join(clone.dir, ".git"))) clone.testTimeoutMs = testTimeout(known.ms);
  else {
    log("clone", { repo: name, commit: clone.repo.commit });
    let reason = "";
    let ms = 0;
    try {
      await clone.clone();
      const install = await clone.install();
      if (install.code !== 0) throw new Error(`install failed: ${tail(install.stderr + install.stdout, 10)}`);
      for (let attempt = 1; attempt <= 2; attempt++) {
        await clone.restore(clone.repo.commit);
        const result = await clone.test();
        log("baseline", { repo: name, attempt, pass: result.code === 0, ms: result.ms });
        reason = result.code === 0 ? "" : `baseline tests failed twice: ${tail(result.stdout + result.stderr, 15)}`;
        ms = result.ms;
        if (!reason) break;
      }
    } catch (error) {
      reason = errorText(error);
    }
    if (reason) {
      writeAtomic(file, JSON.stringify({ repo: name, ok: false, reason }, null, 2));
      log("skip_repo", { repo: name, reason });
      return [];
    }
    clone.testTimeoutMs = testTimeout(ms);
    writeAtomic(file, JSON.stringify({ repo: name, ok: true, commit: clone.repo.commit, ms }, null, 2));
  }
  // Read the pinned commit, not the tree, which an interrupted step may have left changed.
  const files = (await clone.git("ls-tree", "-r", "--name-only", clone.repo.commit)).split("\n").filter((f) => isMutable(f, clone.repo.skip ?? []));
  const mutations: Mutation[] = [];
  for (const source of files) mutations.push(...listMutations(source, await clone.git("show", `${clone.repo.commit}:${source}`)));
  const first = clone.repo.first;
  const at = first ? mutations.findIndex((m) => m.file === first.file && m.kind === first.kind && m.original === first.original) : -1;
  if (at > 0) mutations.unshift(...mutations.splice(at, 1));
  if (first && at < 0) log("first_not_found", { repo: name });
  writeAtomic(file, JSON.stringify({ ...readJson<object>(file), mutations: mutations.length }, null, 2));
  log("mutations", { repo: name, count: mutations.length });
  return mutations;
}

/** Room for a slow machine, but short enough that an endless loop does not eat the night. */
const testTimeout = (baselineMs: number): number => Math.min(10 * 60_000, baselineMs * 5 + 60_000);
