# Testimony

Testimony plants small bugs in a repository, finds the ones its tests miss, and adds tests that provably catch them. It is a command-line tool for Windows, built to run overnight.

## The problem

A passing test suite shows that the tests pass, not that they would notice a bug. Coverage has the same gap: a line can run in a test that never checks its result. Mutation testing finds these gaps, but leaves you with a long list of them and no tests. Testimony writes the missing tests and commits only those it has proven.

In its first trial, on [ufo](https://github.com/unjs/ufo), it changed `||` to `&&` in the check that drops `__proto__` and `constructor` from query strings. All the existing tests still passed. Testimony added a test that fails on that bug.

## How it works

For each repository in the queue, Testimony clones a pinned commit, installs it and runs its tests. A repository whose tests fail twice is skipped. It then lists possible bugs from the TypeScript syntax tree: changed comparisons, `&&` and `||`, booleans, arithmetic, boundary numbers, empty strings, negated conditions, swapped ternaries and removed calls. Tests, types, generated and vendored files are left out.

Each bug goes through one Omega workflow:

1. **Mutate:** plant the bug and record the diff.
2. **Test:** run the full suite. If it fails, the bug is recorded as caught and the workflow stops there.
3. **Repair:** ask Tirion for a test. Changes to anything but test files are rejected.
4. **Verify:** without a model, run the new test on the original code (it must pass) and on the bug (it must fail), then run the full suite on the original (it must pass).
5. **Review:** a second model rejects brittle tests and flags bugs that do not change behavior.
6. **Commit:** commit the test to the local branch `testimony/repairs`, with the mutation ID in the message.

A rejected test gets one more attempt. After that the bug is listed under "Needs a human". Repositories take turns, one bug each, so a large one cannot use up the night.

## Agent roles

| Role | Who | What it may decide |
|---|---|---|
| Repairer | Tirion with Claude Opus 5.6 | Writes the test, or claims that the bug changes nothing |
| Verifier | Plain code, no model | Whether the test really catches the bug |
| Reviewer | An Omega agent on Gemini 3 Flash or a fallback | Whether a proven test is good enough to keep |

The reviewer cannot approve a test that failed verification. If Gemini 3 Flash is busy, it is retried twice, then Gemini 3.5 Flash-Lite and Gemini 2.5 Flash are tried. The log and the report name the model behind each review. In the overnight run, most reviews came from Gemini 3.5 Flash-Lite, after Gemini 3 Flash reached its daily limit.

## How to run it

You need Windows, Node 22.18 or later, Git, a signed-in Tirion and a Gemini API key. Testimony looks for Tirion in `TIRION_BIN`, then in `%LOCALAPPDATA%\Programs\tirion\tirion.exe`.

```powershell
npm.cmd ci --ignore-scripts
$env:GEMINI_API_KEY = [Environment]::GetEnvironmentVariable('GEMINI_API_KEY', 'User')

node src/cli.ts check                                                     # one tiny call to each side
node src/cli.ts run --queue repos.json --state state/night --hours 6.5
node src/cli.ts report --state state/night                                # rebuild the report
```

Run these from the project folder. `--queue` and `--state` must be below it, and a link or junction that leads out of it is rejected.

Add `--max-missed 1` to `run` for a short trial that stops after the first missed bug.

Each entry in `repos.json` has a `url`, a `commit`, an `install` and a `test` command, and optionally `skip` (source files to leave alone) and `first` (a mutation to try before the others). Commands are split on spaces and run without a shell, so quoting does not work in them.

The state folder holds the results:

- `morning-report.md`: totals, each missed bug with its test and proof, and what needs a human. It is updated after every mutation.
- `run.jsonl`: every event with its time, and a heartbeat each minute.
- `repos/<name>`: the clones, with the accepted tests on `testimony/repairs`. Nothing is ever pushed.

## Restart safety

If a run stops for any reason, run the same command again. The hours start over, but the work does not:

- Omega's checkpoint is saved after every step, to a temporary file that is then renamed, so a crash cannot leave half a checkpoint.
- The unfinished mutation continues at the step that was interrupted. Finished mutations are skipped.
- Every step first resets the clone to a known commit, so repeating one is safe.
- Before committing, Testimony looks for the mutation ID in the branch, so no test is committed twice.
- Windows normally ends the repair or test process together with a killed run. If the last recorded one is still running, the next run stops it first, matching it by process ID and start time.
- A lock stops two runs from sharing a state folder.

When a model is rate-limited or unreachable, the wait is logged and the step is retried with growing delays. Any other failure is recorded against that mutation and the run moves on.

## Limits

- Windows only, and it does not keep the PC awake.
- It mutates JavaScript and TypeScript in `src/` or `packages/*/src/` only.
- Mutations run one at a time, each with a full test run. A slow suite means few mutations per night.
- A bug that makes the tests time out counts as caught, and so does a failure from a flaky test.
- The reviewer is a model and can be wrong. Read the tests before you merge them.
- The queued repositories' code and tests run with your user's permissions, not in a sandbox. Queue only code you trust.
- Child processes do not receive the Gemini key, and known key values are removed from logs and state files.

### Excluded h3 tests

The queue leaves these out of [h3](https://github.com/h3js/h3)'s suite:

- `test/unit/iron-crypto.test.ts` times out on the machine used for the run. Because nothing else would check it properly, the source it covers, `src/utils/internal/iron-crypto.ts`, is not mutated either.
- `test/unit/cli.test.ts` and `test/happydom.test.ts` are excluded, and type checking is turned off.

A bug that only an excluded test would catch is therefore reported as missed.

## Development

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run coverage   # also writes lcov.info
```

The tests use fake models and small throwaway Git repositories, so they need no key and make no model calls. One of them kills a run in the middle of a repair and checks that the next run resumes it.

GitHub Actions runs the same checks and a SonarQube Cloud scan. The scan needs a repository secret, `SONAR_TOKEN`, and two repository variables, `SONAR_ORGANIZATION` and `SONAR_PROJECT_KEY`. Turn off Automatic Analysis in the SonarQube Cloud project, because it conflicts with a scan from CI.

## Built with

- **Tirion with Claude Opus 5.6:** wrote this project, and writes the repairs.
- **Omega** ([`@future-agi/omega-core`](https://github.com/future-agi/omega)) **with Gemini:** runs the workflows, checkpoints and reviews. Gemini 3 Flash is tried first, then Gemini 3.5 Flash-Lite, which gave most of the overnight reviews, then Gemini 2.5 Flash.
- **Claude Code:** planning, repository selection, code review and a small `repos.json` fix.

## License

[MIT](LICENSE)
