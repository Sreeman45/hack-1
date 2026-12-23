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

See the [morning report](runs/morning-report.md) and the [full log](runs/run.jsonl).

- Started at 5:57:08 PM IST on 23 December 2026 on four open-source projects: ufo, citty, h3 and cookie-es. Unattended, with one start and no restarts.
- **Standby:** Windows went into standby from about 10:31 to 10:46 PM IST. The run paused and continued by itself, so active time is about 15 minutes less than elapsed time.
- That standby made one h3 test time out (mutation `298ca2ab5782`), so its "caught" result is not reliable.

## Install

You need Node 24, Git, [Tirion](https://github.com/tirioncode/tirion) and a [Gemini API key](https://aistudio.google.com/apikey).

Testimony itself also runs on Node 22.18 or later, but h3 in `repos.json` needs Node 24 and is skipped without it.

### macOS and Linux

Tirion has no build for Intel Macs, so a Mac needs Apple silicon.

```bash
# 1. Tirion (about 290 MB). On Linux its installer needs gpg or gpgv.
curl -fsSL https://raw.githubusercontent.com/tirioncode/tirion/main/install.sh | sh
~/.local/bin/tirion auth login --setup     # choose a provider with Claude Opus 5.6

# 2. Testimony
git clone https://github.com/Sreeman45/hack-1.git testimony
cd testimony
npm ci --ignore-scripts

# 3. Your Gemini key, for this terminal only
export GEMINI_API_KEY="your-key"

# 4. One tiny call to Tirion and one to Gemini
node src/cli.ts check
```

### Windows (PowerShell)

Install Tirion from its [releases page](https://github.com/tirioncode/tirion/releases) and sign in, then:

```powershell
git clone https://github.com/Sreeman45/hack-1.git testimony
cd testimony
npm.cmd ci --ignore-scripts
$env:GEMINI_API_KEY = "your-key"
node src/cli.ts check
```

If Tirion is somewhere else, set `TIRION_BIN` to its full path. By default Testimony looks in `~/.local/bin/tirion`, or in `%LOCALAPPDATA%\Programs\tirion\tirion.exe` on Windows.

## How to run it

The commands are the same on every system:

```bash
node src/cli.ts run --queue repos.json --state state/night --hours 6.5
node src/cli.ts report --state state/night     # rebuild the report
```

A sleeping computer pauses the run. To keep it awake, put `caffeinate -i` in front of the `run` command on macOS, or `systemd-inhibit --what=sleep:idle` on Linux. On Windows, turn off sleep in the power settings.

### Try the pull-the-plug test

1. Start a short run, which stops after the first missed bug: `node src/cli.ts run --queue repos.json --state state/demo --hours 0.5 --max-missed 1`
2. When the log shows `"step":"repair1"`, close the terminal or kill the process.
3. Run the same command again. The log shows `resume` with the finished steps, and carries on at `repair1`.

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
- A repair or test process can outlive a killed run. If the last recorded one is still running, the next run stops it first, matching it by process ID and start time.
- A lock stops two runs from sharing a state folder.

When a model is rate-limited or unreachable, the wait is logged and the step is retried with growing delays. Any other failure is recorded against that mutation and the run moves on.

## Limits

- The overnight run was on Windows. On Ubuntu 24.04 (WSL), the test suite passes, and so does a real run that was killed in the middle of a Tirion repair and restarted. macOS uses the same code as Linux. The test suite passed there once in GitHub Actions, but it is not tested regularly, and no real run has been tried.
- It does not keep the computer awake by itself.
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

## What's next

These are plans. None of them is built yet.

- **A real notification instead of a file.** Today you have to open `morning-report.md`. Next, a short message should reach you in Slack, Discord or email when the run ends: how many missed bugs are now caught, what needs your decision, and a link to each one.
- **Pull requests you can review.** Open one pull request per repository with the new tests, and show the bug and the proof beside each test. You would still decide what gets merged.
- **A web page for the report.** Filter by repository, compare nights, and approve or reject a test with one click.
- **Only what changed.** Plant bugs in the code changed that day, so large projects get useful results every night.
- **Easier to start.** Publish it on npm, so one command sets it up, and run it on a schedule.
- **More languages.** Go beyond JavaScript and TypeScript, starting with Python.

## Development

```bash
npm run typecheck
npm test
npm run coverage   # also writes lcov.info
```

In Windows PowerShell, use `npm.cmd` if `npm` is blocked.

The tests use fake models and small throwaway Git repositories, so they need no key and make no model calls. One of them kills a run in the middle of a repair and checks that the next run resumes it.

GitHub Actions runs the type check and tests on Windows and Linux, and a SonarQube Cloud scan on Windows. The scan needs a repository secret, `SONAR_TOKEN`, and two repository variables, `SONAR_ORGANIZATION` and `SONAR_PROJECT_KEY`. Turn off Automatic Analysis in the SonarQube Cloud project, because it conflicts with a scan from CI.

## Built with

- **Tirion with Claude Opus 5.6:** wrote this project, and writes the repairs.
- **Omega** ([`@future-agi/omega-core`](https://github.com/future-agi/omega)) **with Gemini:** runs the workflows, checkpoints and reviews. Gemini 3 Flash is tried first, then Gemini 3.5 Flash-Lite, which gave most of the overnight reviews, then Gemini 2.5 Flash.
- **Claude Code:** planning, repository selection, code review and a small `repos.json` fix.

## License

[MIT](LICENSE)
