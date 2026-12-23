import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { listMutations } from "../src/mutations.ts";
import { writeReport, type Result } from "../src/report.ts";
import { childEnv, createLog, readJson, runProc, tail, writeAtomic } from "../src/util.ts";
import { SOURCE, tempDir } from "./helpers.ts";

const [mutation] = listMutations("src/sample.js", SOURCE);

function save(state: string, id: string, result: Partial<Result>): void {
  const full: Result = { repo: "sample", base: "base", mutation: { ...mutation!, id }, status: "caught", attempt: 1, reviews: [], finishedAt: "2026-01-01T00:00:00Z", ...result };
  writeAtomic(join(state, "results", "sample", `${id}.json`), JSON.stringify(full));
}

test("the report has totals, the bug, its test, the proof and what needs a human", (t) => {
  const state = tempDir(t);
  writeAtomic(join(state, "baseline", "sample.json"), JSON.stringify({ repo: "sample", ok: true, mutations: 9 }));
  writeAtomic(join(state, "baseline", "broken.json"), JSON.stringify({ repo: "broken", ok: false, reason: "install failed" }));
  save(state, "aaa", {});
  save(state, "bbb", {
    status: "repaired", commit: "c0ffee", diff: "THE BUG", testDiff: "THE TEST",
    proof: { original: "PASSES", mutation: "FAILS", suite: "ALL PASS" },
    reviews: [{ model: "fake:reviewer", changesBehavior: true, brittle: false, reason: "Good." }]
  });
  save(state, "ccc", { status: "needs_human", reason: "Equivalent.", testDiff: "PROPOSED" });
  save(state, "ddd", { status: "error", reason: "boom" });

  const report = readFileSync(writeReport(state), "utf8");
  assert.match(report, /\| sample \| 9 \| 4 \| 1 \| 1 \| 1 \| 1 \|/);
  assert.match(report, /Skipped broken: install failed/);
  const [repaired, human] = report.split("## Needs a human");
  for (const text of ["c0ffee", "THE BUG", "THE TEST", "PASSES", "FAILS", "ALL PASS", "fake:reviewer: Good."]) assert.ok(repaired!.includes(text), text);
  for (const text of ["Equivalent.", "PROPOSED", "Error: boom"]) assert.ok(human!.includes(text), text);
});

test("an empty state still gives a report", (t) => {
  const report = readFileSync(writeReport(tempDir(t)), "utf8");
  assert.match(report, /None yet\.[\s\S]*Nothing\./);
});

test("keys never reach the log, state files or child processes", (t) => {
  const dir = tempDir(t);
  const key = process.env.GEMINI_API_KEY!;
  const printed: string[] = [];
  t.mock.method(console, "log", (line: string) => void printed.push(line));
  createLog(join(dir, "run.jsonl"))("oops", { header: `Bearer ${key}` });
  writeAtomic(join(dir, "state.json"), JSON.stringify({ key }));
  const written = readdirSync(dir).map((name) => readFileSync(join(dir, name), "utf8"));
  assert.equal(written.length, 2);
  for (const text of [...written, ...printed]) {
    assert.ok(!text.includes(key));
    assert.ok(text.includes("[redacted]"));
  }
  assert.equal(childEnv().GEMINI_API_KEY, undefined);
});

test("small helpers", async (t) => {
  const dir = tempDir(t);
  assert.equal(readJson(join(dir, "missing.json")), undefined);
  assert.equal(tail("a\n\u001b[31mb\u001b[0m\nc\n", 2), "b\nc");
  const slow = await runProc(["node", "-e", "setTimeout(() => {}, 60000)"], { cwd: dir, timeoutMs: 500 });
  assert.equal(slow.timedOut, true);
  assert.notEqual(slow.code, 0);
});

test("the command line writes a report and explains bad usage", async (t) => {
  const dir = tempDir(t);
  const state = join(dir, "state");
  const cli = (...args: string[]) => runProc(["node", fileURLToPath(new URL("../src/cli.ts", import.meta.url)), ...args], { cwd: dir, timeoutMs: 180_000 });
  const report = await cli("report", "--state", state);
  assert.equal(report.code, 0);
  assert.match(report.stdout, /morning-report\.md/);
  for (const args of [[], ["run", "--queue", "q", "--state", state, "--hours", "0"]]) {
    const bad = await cli(...args);
    assert.equal(bad.code, 2);
    assert.match(bad.stderr, /Usage:/);
  }
});
