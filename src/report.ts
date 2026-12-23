import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { MutationState } from "./flow.ts";
import { readJson, writeAtomic } from "./util.ts";

export interface Result extends MutationState {
  readonly finishedAt: string;
}

const fence = (text: string | undefined, lang = ""): string => `\`\`\`\`${lang}\n${(text ?? "").trimEnd()}\n\`\`\`\``;

const jsonFiles = (dir: string): string[] => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => join(dir, f)) : []);

export function writeReport(stateDir: string): string {
  const results = join(stateDir, "results");
  const all = (existsSync(results) ? readdirSync(results) : []).flatMap((repo) => jsonFiles(join(results, repo)).map((file) => readJson<Result>(file)!));
  const baselines = jsonFiles(join(stateDir, "baseline")).map((file) => readJson<{ repo: string; ok: boolean; mutations?: number; reason?: string }>(file)!);
  const count = (repo: string, status?: string): number => all.filter((r) => r.repo === repo && (!status || r.status === status)).length;
  const title = (r: Result): string => `### ${r.repo} \`${r.mutation.file}:${r.mutation.line}\` ${r.mutation.kind} (${r.mutation.id})`;
  const repaired = all.filter((r) => r.status === "repaired");
  const human = all.filter((r) => r.status === "needs_human" || r.status === "error");
  const lines = [
    "# Testimony morning report", "", `Updated ${new Date().toISOString()}`, "",
    "| Repo | Mutations | Tested | Caught by existing tests | Missed, now caught | Needs a human | Errors |",
    "|---|---|---|---|---|---|---|",
    ...baselines.filter((b) => b.ok).map((b) => `| ${b.repo} | ${b.mutations ?? "?"} | ${count(b.repo)} | ${count(b.repo, "caught")} | ${count(b.repo, "repaired")} | ${count(b.repo, "needs_human")} | ${count(b.repo, "error")} |`),
    "",
    ...baselines.filter((b) => !b.ok).map((b) => `Skipped ${b.repo}: ${b.reason}\n`),
    "## Missed bugs, now caught", "",
    ...(repaired.length ? [] : ["None yet.", ""]),
    ...repaired.flatMap((r) => [
      title(r), "", `Commit \`${r.commit}\` on \`testimony/repairs\`. Attempts: ${r.attempt}. Reviewed by ${r.reviews.at(-1)?.model}: ${r.reviews.at(-1)?.reason}`, "",
      "The bug:", "", fence(r.diff, "diff"), "", "The test that catches it:", "", fence(r.testDiff, "diff"), "",
      "Passes on the original:", "", fence(r.proof?.original), "", "Fails on the bug:", "", fence(r.proof?.mutation), "", "Full suite on the original:", "", fence(r.proof?.suite), ""
    ]),
    "## Needs a human", "",
    ...(human.length ? [] : ["Nothing.", ""]),
    ...human.flatMap((r) => [title(r), "", `${r.status === "error" ? "Error: " : ""}${r.reason ?? ""}`, "", fence(r.diff, "diff"), "", ...(r.testDiff ? ["Last proposed test (not committed):", "", fence(r.testDiff, "diff"), ""] : [])])
  ];
  const file = join(stateDir, "morning-report.md");
  writeAtomic(file, `${lines.join("\n")}\n`);
  return file;
}
