#!/usr/bin/env node
import { parseArgs } from "node:util";
import { check } from "./models.ts";
import { projectPath } from "./paths.ts";
import { writeReport } from "./report.ts";
import { run } from "./run.ts";
import { errorText } from "./util.ts";

const USAGE = `Usage:
  testimony check
  testimony run --queue repos.json --state <dir> --hours 6.5 [--max-missed <n>]
  testimony report --state <dir>

--queue and --state must be below the current folder.`;

async function main(): Promise<number> {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { queue: { type: "string" }, state: { type: "string" }, hours: { type: "string" }, "max-missed": { type: "string" } }
  });
  switch (positionals[0]) {
    case "check":
      return (await check()) ? 0 : 1;
    case "run": {
      const hours = Number(values.hours ?? "6.5");
      const maxMissed = Number(values["max-missed"] ?? Infinity);
      if (!values.queue || !values.state || !(hours > 0) || !(maxMissed > 0)) break;
      return run({ queueFile: projectPath(values.queue, "--queue"), stateDir: projectPath(values.state, "--state"), hours, maxMissed });
    }
    case "report":
      if (!values.state) break;
      console.log(writeReport(projectPath(values.state, "--state")));
      return 0;
  }
  console.error(USAGE);
  return 2;
}

try {
  process.exitCode = await main();
} catch (error) {
  console.error(errorText(error));
  process.exitCode = 1;
}
