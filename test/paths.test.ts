import assert from "node:assert/strict";
import { existsSync, mkdirSync, readdirSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { test, type TestContext } from "node:test";
import { fileURLToPath } from "node:url";
import { projectPath } from "../src/paths.ts";
import { runProc, systemTool } from "../src/util.ts";
import { tempDir } from "./helpers.ts";

function folders(t: TestContext) {
  const dir = tempDir(t);
  const project = join(dir, "project");
  const outside = join(dir, "outside");
  mkdirSync(join(project, "state"), { recursive: true });
  mkdirSync(outside);
  return { dir, project, outside, at: (argument: string) => projectPath(argument, "--state", project) };
}

const REJECTED = /^Error: --state must be a path below the project folder/;

test("paths below the project folder are accepted, whether or not they exist yet", (t) => {
  const { project, at } = folders(t);
  assert.equal(at("state"), join(project, "state"));
  assert.equal(at("state/new/deeper"), join(project, "state", "new", "deeper"));
  assert.equal(at("other/../state"), join(project, "state"));
  assert.equal(at("..name"), join(project, "..name"));
  assert.equal(at(join(project, "state")), join(project, "state"));
});

test("letter case does not matter on Windows", { skip: process.platform !== "win32" }, (t) => {
  const { project, at } = folders(t);
  assert.equal(at(join(project, "state").toUpperCase()), join(project, "state"));
});

test("paths outside the project folder are rejected", (t) => {
  const { project, outside, at } = folders(t);
  const paths = ["..", "../outside", "state/../../outside", ".", project, outside, `${project}-evil`, "/"];
  if (process.platform === "win32") paths.push("\\\\server\\share\\state", project.startsWith("Z:") ? "Y:\\state" : "Z:\\state");
  for (const path of paths) assert.throws(() => at(path), REJECTED, path);
});

test("a junction that leads out of the project is rejected, and so is anything below it", (t) => {
  const { project, outside, at } = folders(t);
  symlinkSync(outside, join(project, "link"), "junction");
  assert.throws(() => at("link"), REJECTED);
  assert.throws(() => at("link/new/state"), REJECTED);
  rmSync(outside, { recursive: true });
  assert.throws(() => at("link"), REJECTED, "a junction to a missing folder");
});

test("a junction that stays inside the project gives the real path", (t) => {
  const { project, at } = folders(t);
  symlinkSync(join(project, "state"), join(project, "link"), "junction");
  assert.equal(at("link/night"), join(project, "state", "night"));
});

test("a file symlink that leads out of the project is rejected", (t) => {
  const { project, outside, at } = folders(t);
  writeFileSync(join(outside, "repos.json"), "[]");
  try {
    symlinkSync(join(outside, "repos.json"), join(project, "repos.json"), "file");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EPERM") throw error;
    t.skip("Windows allows file symlinks only in Developer Mode or as administrator");
    return;
  }
  assert.throws(() => at("repos.json"), REJECTED);
});

test("the command line rejects outside paths before it writes anything", async (t) => {
  const { project, outside } = folders(t);
  writeFileSync(join(project, "repos.json"), "[]");
  writeFileSync(join(outside, "repos.json"), "[]");
  const cases: [string, string[]][] = [
    ["--state", ["report", "--state", outside]],
    ["--state", ["run", "--queue", "repos.json", "--state", "../outside"]],
    ["--queue", ["run", "--queue", "../outside/repos.json", "--state", "state"]]
  ];
  for (const [option, args] of cases) {
    const result = await runProc(["node", fileURLToPath(new URL("../src/cli.ts", import.meta.url)), ...args], { cwd: project, timeoutMs: 180_000 });
    assert.equal(result.code, 1);
    assert.ok(result.stderr.startsWith(`${option} must be a path below the project folder`), result.stderr);
  }
  assert.deepEqual(readdirSync(outside), ["repos.json"]);
  assert.deepEqual(readdirSync(join(project, "state")), []);
});

test("Windows tools are started by their full path", { skip: process.platform !== "win32" }, () => {
  for (const tool of [systemTool("taskkill.exe"), systemTool("WindowsPowerShell", "v1.0", "powershell.exe")]) {
    assert.ok(isAbsolute(tool) && existsSync(tool), tool);
  }
});
