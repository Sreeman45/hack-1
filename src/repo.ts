import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { applyMutation, type Mutation } from "./mutations.ts";
import { runProc, sleep, tail, type ProcResult } from "./util.ts";

export const BRANCH = "testimony/repairs";

export interface QueuedRepo {
  readonly url: string;
  readonly commit: string;
  readonly install: string;
  readonly test: string;
  readonly skip?: readonly string[];
  /** A mutation to run before the others, matched by file, kind and original text. */
  readonly first?: { readonly file: string; readonly kind: string; readonly original: string };
}

export const repoName = (repo: QueuedRepo): string => repo.url.replace(/\.git$/, "").split("/").pop()!;

/** One clone, always driven back to a known commit before use. */
export class Clone {
  readonly dir: string;
  readonly repo: QueuedRepo;
  readonly onSpawn: (pid: number) => void;
  testTimeoutMs = 10 * 60_000;

  constructor(dir: string, repo: QueuedRepo, onSpawn: (pid: number) => void) {
    this.dir = dir;
    this.repo = repo;
    this.onSpawn = onSpawn;
  }

  async git(...args: string[]): Promise<string> {
    const result = await runProc(["git", ...args], { cwd: this.dir, timeoutMs: 5 * 60_000 });
    if (result.code !== 0) throw new Error(`git ${args[0]} failed: ${tail(result.stderr || result.stdout, 5)}`);
    return result.stdout;
  }

  async clone(): Promise<void> {
    mkdirSync(this.dir, { recursive: true });
    // Always init: without its own .git, git would act on whatever repository encloses the state dir.
    await this.git("init", "-q");
    for (const [key, value] of [["core.autocrlf", "false"], ["core.longpaths", "true"], ["commit.gpgsign", "false"], ["user.name", "Testimony"], ["user.email", "testimony@localhost"]]) {
      await this.git("config", key!, value!);
    }
    await this.git("fetch", "-q", "--depth", "1", this.repo.url, this.repo.commit);
    await this.restore(this.repo.commit);
  }

  /** The known state: the repairs branch at `commit`, nothing else in the tree but node_modules. */
  async restore(commit: string): Promise<void> {
    if (!existsSync(join(this.dir, ".git"))) throw new Error(`${this.dir} is not a clone`);
    for (let attempt = 1; ; attempt++) {
      try {
        await this.git("checkout", "-q", "-f", "-B", BRANCH, commit);
        await this.git("reset", "-q", "--hard", commit);
        await this.git("clean", "-q", "-fdx", "-e", "node_modules");
        return;
      } catch (error) {
        if (attempt === 4) throw error;
        await sleep(1000 * attempt); // A just-killed process can hold a file open for a moment.
      }
    }
  }

  async head(): Promise<string> {
    return (await this.git("rev-parse", BRANCH)).trim();
  }

  async commitFor(id: string): Promise<string | undefined> {
    return (await this.git("log", BRANCH, "--format=%H", "--fixed-strings", `--grep=Mutation-ID: ${id}`)).trim().split("\n")[0] || undefined;
  }

  read(file: string): string {
    return readFileSync(join(this.dir, file), "utf8");
  }

  write(files: Readonly<Record<string, string>>): void {
    for (const [file, text] of Object.entries(files)) {
      mkdirSync(dirname(join(this.dir, file)), { recursive: true });
      writeFileSync(join(this.dir, file), text);
    }
  }

  mutate(mutation: Mutation): void {
    this.write({ [mutation.file]: applyMutation(this.read(mutation.file), mutation) });
  }

  /** Everything that differs from `base`, commits made in between included. */
  async changes(base: string): Promise<{ status: string; file: string }[]> {
    await this.git("add", "-A");
    const fields = (await this.git("diff", "--cached", "--no-renames", "--name-status", "-z", base)).split("\0").filter(Boolean);
    return Array.from({ length: fields.length / 2 }, (_, i) => ({ status: fields[i * 2]!, file: fields[i * 2 + 1]! }));
  }

  install(): Promise<ProcResult> {
    return runProc(this.repo.install.split(/\s+/), { cwd: this.dir, timeoutMs: 15 * 60_000, onSpawn: this.onSpawn });
  }

  test(files: readonly string[] = []): Promise<ProcResult> {
    return runProc([...this.repo.test.split(/\s+/), ...files], { cwd: this.dir, timeoutMs: this.testTimeoutMs, onSpawn: this.onSpawn });
  }
}
