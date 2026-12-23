import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { fileURLToPath } from "node:url";
import type { Models } from "../src/models.ts";
import { BRANCH, type QueuedRepo } from "../src/repo.ts";
import { run } from "../src/run.ts";
import { sleep } from "../src/util.ts";
import { GOOD_TEST, fakeModels, fixtureRepo, git, readLog, tempDir } from "./helpers.ts";

function isRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

/** A state dir and queue file, and a run over them that only the given models can answer. */
function setup(t: TestContext, dir: string, queue: QueuedRepo[]) {
  t.mock.method(console, "log", () => {});
  const state = join(dir, "state");
  const queueFile = join(dir, "repos.json");
  writeFileSync(queueFile, JSON.stringify(queue));
  return { state, queueFile, start: (models: Models, hours = 1) => run({ queueFile, stateDir: state, hours, maxMissed: Infinity, models }) };
}

const repairLog = (state: string): Promise<string> => git(join(state, "repos", "sample"), "log", BRANCH, "--format=%b");

test("a run killed mid-repair resumes there and repeats no finished step", async (t) => {
  const dir = tempDir(t);
  const { state, queueFile, start } = setup(t, dir, [await fixtureRepo(dir)]);

  const child = spawn(process.execPath, [fileURLToPath(new URL("crash-child.ts", import.meta.url)), queueFile, state], { cwd: dir, stdio: ["ignore", "pipe", "inherit"] });
  const exited = new Promise((resolve) => child.once("exit", resolve));
  let output = "";
  const orphan = await new Promise<number>((resolve, reject) => {
    child.stdout.setEncoding("utf8").on("data", (chunk: string) => {
      output += chunk;
      const pid = /HANGING (\d+)/.exec(output)?.[1];
      if (pid) resolve(Number(pid));
    });
    child.once("exit", () => reject(new Error(`the child ended before the repair:\n${output}`)));
  });
  t.after(() => {
    if (isRunning(orphan)) process.kill(orphan);
  });
  child.kill("SIGKILL");
  await exited;

  const before = readLog(state).length;
  const models = fakeModels([{ files: GOOD_TEST }]);
  await start(models);
  const log = readLog(state).slice(before);
  assert.equal(isRunning(orphan), false);
  const resume = log.find((e) => e.event === "resume");
  assert.ok(resume);
  assert.deepEqual(resume.finishedSteps, ["input", "mutate", "test"]);
  assert.deepEqual(log.filter((e) => e.event === "step" && e.mutation === resume.mutation).map((e) => e.step), ["repair1", "verify1", "review1", "commit"]);
  assert.equal(log.some((e) => e.event === "clone"), false);
  // The new test also catches the next mutation of the same line, so one repair is enough.
  assert.deepEqual(log.filter((e) => e.event === "result").map((e) => e.status), ["repaired", "caught", "caught"]);
  assert.equal((await repairLog(state)).match(/Mutation-ID/g)?.length, 1);
  assert.equal(existsSync(join(state, "active.json")), false);
  assert.equal(readdirSync(state).some((name) => name.endsWith(".tmp")), false);

  const finished = readLog(state).length;
  await start(fakeModels([]));
  const rerun = readLog(state).slice(finished);
  assert.equal(rerun.some((e) => e.event === "step"), false);
  assert.equal(rerun.at(-1)!.reason, "queue finished");
});

test("a rate limit near the deadline leaves the mutation for the next run", async (t) => {
  const dir = tempDir(t);
  const { state, start } = setup(t, dir, [await fixtureRepo(dir)]);
  await start(fakeModels([{ code: 1, stderr: "429 Too Many Requests" }]), 0.015);
  assert.equal(readLog(state).at(-1)!.reason, "deadline reached");
  assert.equal(existsSync(join(state, "active.json")), true);

  await start(fakeModels([{ files: GOOD_TEST }]));
  assert.deepEqual(readLog(state).find((e) => e.event === "resume")?.next, ["repair1"]);
  assert.match(await repairLog(state), /Mutation-ID/);
});

test("a broken repo and a failed mutation do not stop the run", async (t) => {
  const dir = tempDir(t);
  const broken = await fixtureRepo(dir, "broken", { test: "node -e process.exit(1)" });
  const { state, start } = setup(t, dir, [broken, await fixtureRepo(dir)]);
  await start(fakeModels([{ error: "boom" }, { files: GOOD_TEST }]));
  const log = readLog(state);
  assert.equal(log.filter((e) => e.event === "baseline" && e.repo === "broken" && e.pass === false).length, 2);
  assert.ok(log.some((e) => e.event === "skip_repo" && e.repo === "broken"));
  assert.deepEqual(log.filter((e) => e.event === "result").map((e) => e.status), ["error", "repaired", "caught"]);
  const report = readFileSync(join(state, "morning-report.md"), "utf8");
  assert.match(report, /Skipped broken: baseline tests failed twice/);
  assert.match(report, /\| sample \| 3 \| 3 \| 1 \| 1 \| 0 \| 1 \|/);
});

test("a leftover process recorded by an earlier run is stopped, but not one that only reuses its pid", async (t) => {
  const dir = tempDir(t);
  const { state, start } = setup(t, dir, []);
  await start(fakeModels([]));
  const leftover = spawn(process.execPath, ["-e", "setTimeout(() => {}, 120000)"], { stdio: "ignore" });
  const startedAt = Date.now();
  const exited = new Promise((resolve) => leftover.once("exit", resolve));
  t.after(() => leftover.kill());

  writeFileSync(join(state, "child.json"), JSON.stringify({ pid: leftover.pid, at: startedAt - 3_600_000 }));
  await start(fakeModels([]));
  assert.equal(isRunning(leftover.pid!), true);

  writeFileSync(join(state, "child.json"), JSON.stringify({ pid: leftover.pid, at: startedAt }));
  await start(fakeModels([]));
  await exited;
  const killed = readLog(state).filter((e) => e.event === "orphan_killed");
  assert.deepEqual(killed.map((e) => Object.keys(e)), [["ts", "event"]], "logged once, without the recorded pid");
});

test("two runs cannot share a state folder", async (t) => {
  const dir = tempDir(t);
  const { state, start } = setup(t, dir, []);
  await start(fakeModels([]));
  writeFileSync(join(state, "lock.json"), JSON.stringify({ pid: process.pid, at: Math.round(Date.now() - process.uptime() * 1000) }));
  await assert.rejects(start(fakeModels([])), { message: `another run is using ${state}` });
});

test("a damaged lock or child file stops the run without showing its content", async (t) => {
  const dir = tempDir(t);
  const { state, start } = setup(t, dir, []);
  await start(fakeModels([]));
  for (const name of ["lock.json", "child.json"]) {
    for (const content of ["private-value", '{"pid":"private-value","at":1}', "null"]) {
      writeFileSync(join(state, name), content);
      await assert.rejects(start(fakeModels([])), { message: `${name} is damaged; delete it if no other run is using this state folder` });
    }
    rmSync(join(state, name));
  }
});

test("stopping a run on macOS or Linux also stops what its commands started", { skip: process.platform === "win32" && "Windows ends the process tree itself" }, async (t) => {
  const dir = tempDir(t);
  const pidFile = join(dir, "grandchild.pid");
  // Like npx, the command starts a second process that does the work.
  writeFileSync(join(dir, "command.cjs"), `
    const { pid } = require("node:child_process").spawn(process.execPath, ["-e", "setTimeout(() => {}, 120000)"]);
    require("node:fs").writeFileSync(${JSON.stringify(pidFile)}, pid + "\\n");
    setTimeout(() => {}, 120000);`);
  writeFileSync(join(dir, "run.mjs"), `
    import { runProc, stopChildrenOnSignal } from ${JSON.stringify(new URL("../src/util.ts", import.meta.url).href)};
    stopChildrenOnSignal();
    await runProc(["node", "command.cjs"], { cwd: ${JSON.stringify(dir)}, timeoutMs: 120000 });`);
  const waitFor = async (ready: () => boolean): Promise<void> => {
    for (const until = Date.now() + 20_000; !ready(); await sleep(50)) assert.ok(Date.now() < until, "timed out");
  };
  for (const signal of ["SIGINT", "SIGHUP"] as const) {
    rmSync(pidFile, { force: true });
    const parent = spawn(process.execPath, [join(dir, "run.mjs")], { stdio: "ignore" });
    const exited = new Promise((resolve) => parent.once("exit", resolve));
    await waitFor(() => existsSync(pidFile) && readFileSync(pidFile, "utf8").endsWith("\n"));
    const grandchild = Number(readFileSync(pidFile, "utf8"));
    assert.equal(isRunning(grandchild), true);
    parent.kill(signal);
    await exited;
    await waitFor(() => !isRunning(grandchild));
  }
});
