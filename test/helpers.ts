import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import type { TestContext } from "node:test";
import type { AgentWorkflowCheckpoint } from "@future-agi/omega-core";
import type { FlowContext, MutationState, Review } from "../src/flow.ts";
import type { Models } from "../src/models.ts";
import { listMutations } from "../src/mutations.ts";
import { Clone, type QueuedRepo } from "../src/repo.ts";
import { runProc } from "../src/util.ts";

// No test may reach a real model: the key is fake and the Tirion path does not exist.
process.env.GEMINI_API_KEY = "fake-gemini-key-for-tests";
process.env.TIRION_BIN = join(tmpdir(), "testimony-no-such-tirion.exe");

export const SOURCE = `export function isAdult(age) {
  return age >= 18;
}

export function both(a, b) {
  return a && b;
}
`;

const EXISTING_TEST = `import assert from "node:assert/strict";
import { both, isAdult } from "../src/sample.js";
assert.equal(isAdult(30), true);
assert.equal(isAdult(3), false);
assert.equal(both(true, false), false);
`;

const RUNNER = `import { readdirSync } from "node:fs";
const named = process.argv.slice(2);
const files = named.length ? named : readdirSync("test").map((name) => "test/" + name);
for (const file of files) await import(new URL(file, import.meta.url));
console.log(files.length + " test files passed");
`;

const testOf = (assertion: string): string => `import assert from "node:assert/strict";\nimport { isAdult } from "../src/sample.js";\n${assertion}\n`;

/** Catches both isAdult mutations. */
export const GOOD_TEST = { "test/boundary.test.js": testOf("assert.equal(isAdult(18), true);") };
/** Passes with and without the bug. */
export const WEAK_TEST = { "test/boundary.test.js": testOf("assert.equal(isAdult(40), true);") };
/** Fails on the correct code. */
export const WRONG_TEST = { "test/boundary.test.js": testOf("assert.equal(isAdult(18), false);") };

export function writeFiles(dir: string, files: Readonly<Record<string, string>>): void {
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), text);
  }
}

export function tempDir(t: TestContext): string {
  const dir = realpathSync.native(mkdtempSync(join(tmpdir(), "testimony-test-")));
  t.after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }));
  return dir;
}

export async function git(cwd: string, ...args: string[]): Promise<string> {
  const result = await runProc(["git", ...args], { cwd, timeoutMs: 60_000 });
  if (result.code !== 0) throw new Error(result.stderr);
  return result.stdout.trim();
}

/** A tiny upstream repository whose tests miss both isAdult mutations and catch the one in both(). */
export async function fixtureRepo(dir: string, name = "sample", overrides: Partial<QueuedRepo> = {}): Promise<QueuedRepo> {
  const root = join(dir, "upstream", name);
  writeFiles(root, { "package.json": '{ "type": "module" }\n', "run-tests.mjs": RUNNER, "src/sample.js": SOURCE, "test/sample.test.js": EXISTING_TEST });
  await git(root, "init", "-q");
  await git(root, "config", "core.autocrlf", "false");
  await git(root, "add", "-A");
  await git(root, "-c", "user.name=Test", "-c", "user.email=test@localhost", "-c", "commit.gpgsign=false", "commit", "-q", "-m", "initial");
  return { url: root.replaceAll("\\", "/"), commit: await git(root, "rev-parse", "HEAD"), install: "node --version", test: "node run-tests.mjs", ...overrides };
}

export interface FakeRepair {
  readonly files?: Readonly<Record<string, string>>;
  readonly answer?: string;
  readonly code?: number;
  readonly stderr?: string;
  readonly error?: string;
}

/** Plays the given repairs and verdicts in order. An unexpected repair is an error; reviews approve by default. */
export function fakeModels(repairs: FakeRepair[], verdicts: Partial<Review>[] = []): Models & { readonly prompts: string[]; readonly reviewed: string[] } {
  const prompts: string[] = [];
  const reviewed: string[] = [];
  return {
    prompts,
    reviewed,
    runTirion: async (cwd, prompt, options = {}) => {
      prompts.push(prompt);
      const repair = repairs.shift();
      if (!repair) throw new Error("unexpected repair");
      if (repair.error) throw new Error(repair.error);
      writeFiles(cwd, repair.files ?? {});
      if (options.answerFile && repair.answer) writeFileSync(options.answerFile, repair.answer);
      return { code: repair.code ?? 0, stdout: "{}", stderr: repair.stderr ?? "", timedOut: false, ms: 1 };
    },
    askReviewer: async (input) => {
      reviewed.push(input);
      return { model: "fake:reviewer", changesBehavior: true, brittle: false, reason: "Looks right.", ...verdicts.shift() };
    }
  };
}

export interface FlowSetup {
  readonly clone: Clone;
  readonly ctx: FlowContext;
  readonly checkpoints: AgentWorkflowCheckpoint[];
  readonly events: { readonly event: string; readonly step?: unknown }[];
  start(kind: string): MutationState;
}

export async function setupFlow(t: TestContext, models: Models): Promise<FlowSetup> {
  const dir = tempDir(t);
  const repo = await fixtureRepo(dir);
  const clone = new Clone(join(dir, "clone"), repo, () => {});
  await clone.clone();
  const checkpoints: AgentWorkflowCheckpoint[] = [];
  const events: { event: string; step?: unknown }[] = [];
  const ctx: FlowContext = {
    clone, models, checkpoints, events,
    log: (event, data) => void events.push({ event, ...data }),
    deadline: Date.now() + 600_000,
    answerFile: join(dir, "answer.txt"),
    transient: {},
    saveCheckpoint: (checkpoint) => void checkpoints.push(structuredClone(checkpoint))
  } as FlowContext;
  const start = (kind: string): MutationState => {
    const mutation = listMutations("src/sample.js", SOURCE).find((m) => m.kind === kind);
    if (!mutation) throw new Error(`no ${kind} mutation`);
    return { repo: "sample", base: repo.commit, mutation, status: "open", attempt: 0, reviews: [] };
  };
  return { clone, ctx, checkpoints, events, start };
}

export interface LogLine {
  readonly ts: string;
  readonly event: string;
  readonly [key: string]: unknown;
}

export const readLog = (state: string): LogLine[] =>
  readFileSync(join(state, "run.jsonl"), "utf8").trim().split("\n").map((line) => JSON.parse(line) as LogLine);
