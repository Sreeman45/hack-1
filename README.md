# Testimony

**Your tests are green. Would they notice a bug?** Testimony finds out overnight, then writes the missing tests and proves they work.

## The problem

Coverage tells you a line **ran**. It does not tell you a test would **fail if that line broke**. AI now writes many of our tests, so a green build is even easier to trust and a gap is even easier to miss. Finding these gaps by hand is slow, so it rarely gets done.

A real example from [ufo](https://github.com/unjs/ufo), a URL library:

```diff
- if (key === "__proto__" || key === "constructor")
+ if (key === "__proto__" && key === "constructor")
```

This switches off a safety check, and all 489 existing tests still passed. Testimony added a test that catches it.

## How it works

```mermaid
flowchart TD
    A["Omega: plant one small bug"] --> B{"Do the existing tests fail?"}
    B -- "Yes" --> C["Already caught: next bug"]
    B -- "No, the bug was missed" --> D["Tirion: write the missing test"]
    D --> E{"Proof, in plain code:<br/>passes on the original,<br/>fails on the bug?"}
    E -- "Yes" --> F{"Omega reviewer (Gemini):<br/>is it a good test?"}
    F -- "Yes" --> G["Commit the test locally"]
    E -- "No" --> H["One more try, then ask a human"]
    F -- "No" --> H
    G --> I["Morning report"]
    C --> I
    H --> I
    I --> J["Developer reviews the report<br/>and merges the tests they want"]
```

**Omega** runs the night shift: it moves each bug through the steps and saves a checkpoint after every one. **Tirion** does the repair. Only test files may change, and nothing is pushed.

| Role | Who | What it decides |
|---|---|---|
| Repairer | Tirion with Claude Opus 5.6 | Writes the missing test |
| Verifier | Plain code, no AI | Whether the test really catches the bug |
| Reviewer | Omega agent on Gemini | Whether a proven test is worth keeping |

### If a model is unavailable

The reviewer tries these models in order:

1. **Gemini 3 Flash**
2. **Gemini 3.5 Flash-Lite** (first fallback)
3. **Gemini 2.5 Flash** (second fallback)

If all three fail, Testimony logs it, waits and tries again. In the overnight run, Gemini 3 Flash reached its daily limit after about 27 minutes, and Flash-Lite took over by itself.

## What you get in the morning

Open **`morning-report.md`** in the state folder, for example `state/night/morning-report.md`. It is a plain file, updated after every bug, so it is there even if the run stops early. For each missed bug it shows:

- the bug, as a diff
- the new test that catches it
- the proof: the test passes on the original and fails on the bug
- anything that needs a human decision, with the reason

The accepted tests are commits on a local branch, `testimony/repairs`, in each cloned repository. Review them, then keep the ones you want:

```powershell
git -C state/night/repos/ufo log testimony/repairs                        # see the new tests
git -C state/night/repos/ufo format-patch <pinned commit>..testimony/repairs   # export them as patches
```

Testimony never pushes or opens a pull request. You decide what gets merged.

## Overnight run

See the [morning report](results/morning-report.md) and the [full log](results/run.jsonl).

- Started at 5:57:08 PM IST on 23 December 2026 on four open-source projects: ufo, citty, h3 and cookie-es. Unattended, with one start and no restarts.
- **Standby:** Windows went into standby from about 10:31 to 10:46 PM IST. The run paused and continued by itself, so active time is about 15 minutes less than elapsed time.
- That standby made one h3 test time out (mutation `298ca2ab5782`), so its "caught" result is not reliable.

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
