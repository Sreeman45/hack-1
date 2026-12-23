/** Runs after the coverage tests: Node writes src\\cli.ts on Windows, and SonarQube names the file src/cli.ts. */
import { readFileSync, writeFileSync } from "node:fs";

const report = readFileSync("lcov.info", "utf8");
writeFileSync("lcov.info", report.replace(/^SF:.*$/gm, (line) => line.replaceAll("\\", "/")));
