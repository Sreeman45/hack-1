import { spawn } from "node:child_process";
import { appendFileSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

/** Keys never reach disk or logs: anything written goes through here first. */
export function redact(text: string): string {
  let out = text;
  for (const [name, value] of Object.entries(process.env)) {
    if (value && value.length >= 8 && /(API_?KEY|TOKEN|SECRET|PASSWORD)$/i.test(name)) out = out.replaceAll(value, "[redacted]");
  }
  return out;
}

/** Child processes get the environment without the reviewer's key, which only this process needs. */
export function childEnv(): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, CI: "1", NO_COLOR: "1" };
  delete env.FORCE_COLOR;
  for (const name of Object.keys(env)) if (/^(GEMINI|GOOGLE)_API_KEY$/i.test(name)) delete env[name];
  return env;
}

/** Temp file plus rename, so a kill mid-write leaves the previous version whole. */
export function writeAtomic(file: string, text: string): void {
  mkdirSync(dirname(file), { recursive: true });
  const temp = `${file}.tmp`;
  writeFileSync(temp, redact(text));
  for (let attempt = 1; ; attempt++) {
    try {
      renameSync(temp, file);
      return;
    } catch (error) {
      // Windows refuses the rename while a virus scanner or editor briefly holds the target open.
      const code = (error as NodeJS.ErrnoException).code ?? "";
      if (attempt >= 10 || !["EPERM", "EACCES", "EBUSY"].includes(code)) throw error;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50 * attempt);
    }
  }
}

export function readJson<T>(file: string): T | undefined {
  try {
    return JSON.parse(readFileSync(file, "utf8")) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
}

export type Log = (event: string, data?: Record<string, unknown>) => void;

export function createLog(file: string): Log {
  mkdirSync(dirname(file), { recursive: true });
  return (event, data = {}) => {
    const line = redact(JSON.stringify({ ts: new Date().toISOString(), event, ...data }));
    appendFileSync(file, `${line}\n`);
    console.log(line.length > 400 ? `${line.slice(0, 400)}...` : line);
  };
}

export interface ProcResult {
  readonly code: number | null;
  readonly stdout: string;
  readonly stderr: string;
  readonly timedOut: boolean;
  readonly ms: number;
}

export interface ProcOptions {
  readonly cwd: string;
  readonly timeoutMs: number;
  readonly onSpawn?: (pid: number) => void;
}

/** `npx` and `npm` are .cmd shims on Windows, which spawn only runs through a shell. Run their scripts with node instead. */
export function resolveCommand(argv: readonly string[]): [string, string[]] {
  const [command, ...args] = argv;
  if (!command) throw new Error("empty command");
  if (command === "node") return [process.execPath, args];
  if (process.platform === "win32" && (command === "npx" || command === "npm")) {
    return [process.execPath, [join(dirname(process.execPath), "node_modules", "npm", "bin", `${command}-cli.js`), ...args]];
  }
  return [command, args];
}

/** A Windows tool by its full path, so a program of the same name elsewhere on PATH is never started. */
export const systemTool = (...parts: string[]): string => join(process.env.SystemRoot ?? "C:\\Windows", "System32", ...parts);

export function killTree(pid: number): void {
  if (process.platform === "win32") {
    spawn(systemTool("taskkill.exe"), ["/PID", String(pid), "/T", "/F"], { stdio: "ignore", windowsHide: true }).on("error", () => {});
    return;
  }
  // runProc gives each child its own process group, so the negative pid reaches everything the child started.
  for (const target of [-pid, pid]) {
    try {
      process.kill(target, "SIGKILL");
      return;
    } catch {
      // No such group or process: it has already ended.
    }
  }
}

/** When a process started, in milliseconds since the epoch, or undefined when it is not running. */
export async function processStart(pid: number): Promise<number | undefined> {
  const windows = process.platform === "win32";
  const script = `$p = Get-Process -Id ${pid} -ErrorAction SilentlyContinue; if ($p) { ([DateTimeOffset]$p.StartTime).ToUnixTimeMilliseconds() }`;
  const argv = windows
    ? [systemTool("WindowsPowerShell", "v1.0", "powershell.exe"), "-NoProfile", "-NonInteractive", "-Command", script]
    : ["/usr/bin/env", "LC_ALL=C", "/bin/ps", "-o", "lstart=", "-p", String(pid)];
  const { stdout } = await runProc(argv, { cwd: process.cwd(), timeoutMs: 30_000 });
  const text = stdout.trim();
  const started = windows ? Number(text) : Date.parse(text);
  return text && Number.isFinite(started) ? started : undefined;
}

const running = new Set<number>();
let stopping = false;

/** On macOS and Linux, children in their own group miss Ctrl+C and a closed terminal, so pass the stop on to them. */
export function stopChildrenOnSignal(): void {
  if (process.platform === "win32" || stopping) return;
  stopping = true;
  for (const [signal, code] of [["SIGINT", 130], ["SIGTERM", 143], ["SIGHUP", 129]] as const) {
    process.once(signal, () => {
      for (const pid of running) killTree(pid);
      process.exit(code);
    });
  }
}

export function runProc(argv: readonly string[], options: ProcOptions): Promise<ProcResult> {
  const [command, args] = resolveCommand(argv);
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: options.cwd, env: childEnv(), stdio: ["ignore", "pipe", "pipe"], windowsHide: true, detached: process.platform !== "win32" });
    if (child.pid) running.add(child.pid);
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    child.stdout.setEncoding("utf8").on("data", (chunk: string) => (stdout += chunk));
    child.stderr.setEncoding("utf8").on("data", (chunk: string) => (stderr += chunk));
    const timer = setTimeout(() => {
      timedOut = true;
      if (child.pid) killTree(child.pid);
    }, options.timeoutMs);
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (child.pid) running.delete(child.pid);
      resolve({ code, stdout, stderr, timedOut, ms: Date.now() - started });
    });
    if (child.pid) options.onSpawn?.(child.pid);
  });
}

/** The end of a command's output, without colour codes, for logs and proof. */
export function tail(text: string, lines = 25): string {
  // eslint-disable-next-line no-control-regex
  return text.replace(/\u001b\[[0-9;]*[A-Za-z]/g, "").trimEnd().split(/\r?\n/).slice(-lines).join("\n");
}

export const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export const errorText = (error: unknown): string => redact(error instanceof Error ? error.message : String(error));
