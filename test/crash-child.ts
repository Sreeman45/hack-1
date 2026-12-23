/** Started by run.test.ts: runs the queue with a repair that never ends, so the test can kill this process in the middle of it. */
import { appendFileSync } from "node:fs";
import { join } from "node:path";
import { projectPath } from "../src/paths.ts";
import { run } from "../src/run.ts";
import { runProc } from "../src/util.ts";
import { fakeModels } from "./helpers.ts";

const [queueFile, stateDir] = process.argv.slice(2);
await run({
  queueFile: projectPath(queueFile!, "queue"),
  stateDir: projectPath(stateDir!, "state"),
  hours: 1,
  maxMissed: Infinity,
  models: {
    ...fakeModels([]),
    runTirion: (cwd, _prompt, options = {}) => {
      appendFileSync(join(cwd, "src", "sample.js"), "half-finished edit");
      return runProc(["node", "-e", "setTimeout(() => {}, 120000)"], {
        cwd,
        timeoutMs: 120_000,
        onSpawn: (pid) => {
          options.onSpawn?.(pid);
          console.log(`HANGING ${pid}`);
        }
      });
    }
  }
});
