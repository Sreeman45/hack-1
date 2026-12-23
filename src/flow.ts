import { existsSync, readFileSync, rmSync } from "node:fs";
import { AgentWorkflowRunner, OmegaRuntime, ToolRegistry, defineWorkflow, inputStep, outputStep, tool, toolStep, type AgentWorkflowCheckpoint, type JsonObject, type JsonValue } from "@future-agi/omega-core";
import type { Models } from "./models.ts";
import { isRunnableTest, isTestPath, type Mutation } from "./mutations.ts";
import type { Clone } from "./repo.ts";
import { tail, type Log } from "./util.ts";

export interface Review {
  readonly model: string;
  readonly changesBehavior: boolean;
  readonly brittle: boolean;
  readonly reason: string;
}

/** Everything a mutation's workflow knows. It travels from step to step, so each checkpoint holds all of it. */
export interface MutationState {
  readonly repo: string;
  readonly base: string;
  readonly mutation: Mutation;
  readonly status: "open" | "caught" | "accepted" | "repaired" | "needs_human" | "error";
  readonly attempt: number;
  readonly diff?: string;
  readonly files?: Record<string, string>;
  readonly verified?: boolean;
  readonly testDiff?: string;
  readonly feedback?: string;
  readonly equivalentClaim?: string;
  readonly proof?: { readonly original: string; readonly mutation: string; readonly suite: string };
  readonly reviews: readonly Review[];
  readonly reason?: string;
  readonly commit?: string;
}

/** A model service is busy or unreachable: wait, then resume from the last checkpoint. */
export interface Transient {
  reason?: string | undefined;
}

export interface FlowContext {
  readonly clone: Clone;
  readonly log: Log;
  readonly deadline: number;
  readonly answerFile: string;
  readonly models: Models;
  readonly transient: Transient;
  readonly saveCheckpoint: (checkpoint: AgentWorkflowCheckpoint) => void;
}

const MAX_ATTEMPTS = 2;
const TRANSIENT = /rate.?limit|too many requests|\b(429|503|529)\b|overloaded|usage limit|quota|connection (lost|reset|refused)/i;

function repairPrompt(s: MutationState, clone: Clone): string {
  return [
    "This repository's test suite passes, but it would also pass if the bug below were introduced. Add a small test that catches it.",
    `The bug, as a diff (it is NOT applied; the working tree holds the correct code):\n${s.diff}`,
    `Rules:
- Change test files only: add to the existing test file that covers ${s.mutation.file}, or create a *.test.ts file beside the existing tests. Never change source, config, manifests or lockfiles, and never remove or weaken an existing test.
- The test must pass on the current code and fail with the bug applied. Assert observable behaviour through the public API, not implementation details, timing or source text.
- Run tests with: ${clone.repo.test} <test file>. You may apply the bug temporarily to check your test, but undo it before you finish.
- Do not commit, push, install packages or use the network.
- If the bug cannot change any observable behaviour, change nothing and make your final answer start with "EQUIVALENT:" and the reason.`,
    s.feedback ? `Your previous attempt was rejected:\n${s.feedback}` : "",
    s.files ? `The previous attempt's test changes, which are not in the tree now:\n${s.testDiff ?? JSON.stringify(s.files).slice(0, 8000)}` : ""
  ].filter(Boolean).join("\n\n").slice(0, 28_000);
}

const settled = (s: MutationState): boolean => s.status !== "open";

type Step = (s: MutationState, ctx: FlowContext) => Promise<MutationState>;

const mutate: Step = async (s, { clone }) => {
  clone.mutate(s.mutation);
  return { ...s, diff: await clone.git("diff", "--no-color", "--no-ext-diff", s.base) };
};

const test: Step = async (s, { clone, log }) => {
  clone.mutate(s.mutation);
  const result = await clone.test();
  const caught = result.code !== 0;
  log(caught ? "caught" : "missed", { repo: s.repo, mutation: s.mutation.id, ms: result.ms, timedOut: result.timedOut });
  return caught ? { ...s, status: "caught" } : s;
};

const repair: Step = async (previous, { clone, log, answerFile, models, transient }) => {
  const s: MutationState = { ...previous, attempt: previous.attempt + 1 };
  rmSync(answerFile, { force: true });
  const result = await models.runTirion(clone.dir, repairPrompt(s, clone), { onSpawn: clone.onSpawn, answerFile });
  const changes = await clone.changes(s.base);
  log("tirion", { repo: s.repo, mutation: s.mutation.id, attempt: s.attempt, exit: result.code, ms: result.ms, timedOut: result.timedOut, changed: changes.map((c) => c.file) });
  const output = `${result.stderr}\n${result.stdout}`;
  if (result.code === 75 || (result.code !== 0 && !result.timedOut && result.code !== 143 && TRANSIENT.test(output.slice(-20_000)))) {
    transient.reason = `tirion exit ${result.code}: ${tail(result.stderr, 3)}`;
    throw new Error(transient.reason);
  }
  const clean = { ...s, files: undefined, testDiff: undefined, verified: false, proof: undefined, equivalentClaim: undefined };
  const bad = changes.filter((c) => !isTestPath(c.file) || c.status === "D");
  if (bad.length > 0) return strip({ ...clean, feedback: `It changed or deleted files it must not: ${bad.map((c) => `${c.status} ${c.file}`).join(", ")}` });
  if (!changes.some((c) => isRunnableTest(c.file))) {
    const answer = existsSync(answerFile) ? readFileSync(answerFile, "utf8").trim() : "";
    return strip({
      ...clean,
      equivalentClaim: answer.startsWith("EQUIVALENT:") ? answer.slice(0, 2000) : undefined,
      feedback: `It changed no test file (exit ${result.code}${result.timedOut ? ", timed out" : ""}). ${answer.slice(0, 1000)}`
    });
  }
  const testDiff = await clone.git("diff", "--cached", "--no-color", "--no-ext-diff", s.base);
  return strip({ ...clean, feedback: undefined, files: Object.fromEntries(changes.map((c) => [c.file, clone.read(c.file)])), testDiff });
};

const verify: Step = async (s, { clone, log }) => {
  if (!s.files) return s;
  const tests = Object.keys(s.files).filter(isRunnableTest);
  const fail = (feedback: string): MutationState => {
    log("verify_failed", { repo: s.repo, mutation: s.mutation.id, attempt: s.attempt, feedback: feedback.slice(0, 300) });
    return { ...s, verified: false, feedback };
  };
  clone.write(s.files);
  const original = await clone.test(tests);
  if (original.code !== 0) return fail(`The test fails on the original code:\n${tail(original.stdout + original.stderr)}`);

  await clone.restore(s.base);
  clone.write(s.files);
  clone.mutate(s.mutation);
  const mutated = await clone.test(tests);
  if (mutated.code === 0) return fail("The test still passes with the bug applied, so it does not catch it.");
  if (mutated.timedOut) return fail("With the bug applied the test hangs instead of failing.");

  await clone.restore(s.base);
  clone.write(s.files);
  const suite = await clone.test();
  if (suite.code !== 0) return fail(`The full suite fails on the original code with the new test:\n${tail(suite.stdout + suite.stderr)}`);
  return { ...s, verified: true, proof: { original: tail(original.stdout, 8), mutation: tail(mutated.stdout + mutated.stderr, 30), suite: tail(suite.stdout, 8) } };
};

const review: Step = async (s, ctx) => {
  const last = s.attempt >= MAX_ATTEMPTS;
  // Without a verified test the reviewer has one question left: is the mutation equivalent?
  if (!s.verified && !last && !s.equivalentClaim) return s;
  const around = ctx.clone.read(s.mutation.file).split("\n").slice(Math.max(0, s.mutation.line - 30), s.mutation.line + 30).join("\n");
  const verdict: Review = await ctx.models.askReviewer([
    `A mutation was planted in ${s.mutation.file}:\n${s.diff}`,
    `The original code around it:\n${around}`,
    s.verified
      ? `A new test, already proven to pass on the original and fail on the mutation:\n${s.testDiff}\n\nFailure on the mutation:\n${s.proof?.mutation}`
      : `No test could be shown to catch it. ${s.equivalentClaim ?? s.feedback ?? ""}`
  ].join("\n\n"), ctx.log, ctx.deadline, ctx.transient);
  ctx.log("review", { repo: s.repo, mutation: s.mutation.id, attempt: s.attempt, ...verdict });
  const next: MutationState = { ...s, reviews: [...s.reviews, verdict] };
  if (!verdict.changesBehavior) return { ...next, status: "needs_human", reason: `Reviewer: the mutation does not change behavior. ${verdict.reason}` };
  if (s.verified && !verdict.brittle) return { ...next, status: "accepted" };
  const feedback = s.verified ? `The reviewer rejected the test as brittle: ${verdict.reason}` : s.feedback ?? "";
  return last ? { ...next, status: "needs_human", reason: `No accepted test after ${MAX_ATTEMPTS} attempts. ${feedback}` } : { ...next, feedback };
};

const commit: Step = async (s, { clone }) => {
  clone.write(s.files!);
  await clone.git("add", "--", ...Object.keys(s.files!));
  await clone.git("commit", "-q", "-m", `test: catch ${s.mutation.kind} bug at ${s.mutation.file}:${s.mutation.line}`, "-m", `Mutation-ID: ${s.mutation.id}`);
  return { ...s, status: "repaired", commit: await clone.head() };
};

/** Checkpoints are JSON, so absent fields must be absent rather than undefined. */
const strip = (s: { [K in keyof MutationState]: MutationState[K] | undefined }): MutationState => JSON.parse(JSON.stringify(s)) as MutationState;

const STEPS: readonly [string, Step][] = [
  ["mutate", mutate], ["test", test],
  ["repair1", repair], ["verify1", verify], ["review1", review],
  ["repair2", repair], ["verify2", verify], ["review2", review],
  ["commit", commit]
];

/** A straight line of steps: once a mutation is settled the remaining steps pass it through untouched. */
function buildFlow(ctx: FlowContext) {
  const tools = STEPS.map(([id, run]) => tool<JsonObject, JsonValue>({
    name: id,
    description: `Testimony ${id} step`,
    inputSchema: { type: "object", properties: {}, additionalProperties: true },
    execute: async (input) => {
      const s = (input.content ?? input) as unknown as MutationState;
      if (id === "commit" ? s.status !== "accepted" : settled(s)) return s as unknown as JsonValue;
      ctx.log("step", { repo: s.repo, mutation: s.mutation.id, step: id });
      if (id === "commit") {
        const done = await ctx.clone.commitFor(s.mutation.id);
        if (done) return { ...s, status: "repaired", commit: done } as unknown as JsonValue;
      }
      await ctx.clone.restore(s.base);
      return strip(await run(s, ctx)) as unknown as JsonValue;
    }
  }));
  const flow = defineWorkflow({
    id: "testimony-mutation",
    name: "Testimony mutation",
    steps: [
      inputStep(),
      ...tools.map((t) => toolStep(t.name, t, t.name.startsWith("repair") ? { config: { timeoutMs: 10 * 60_000 } } : {})),
      outputStep("final")
    ]
  });
  const registry = new ToolRegistry();
  for (const t of tools) registry.register(t);
  const runner = new AgentWorkflowRunner({
    runtime: new OmegaRuntime({ tools: registry, autoTracing: false }),
    journal: false, // Every step is safe to repeat, so a resume simply runs the unfinished one again.
    onEvent: (event) => {
      // Only completed steps are worth resuming from: a failed step runs again from the checkpoint before it.
      if (event.kind === "workflow.checkpointed" && event.checkpoint?.phase === "after_superstep") ctx.saveCheckpoint(event.checkpoint);
    }
  });
  return { runner, workflow: flow.workflow };
}

export async function runFlow(ctx: FlowContext, start: MutationState, checkpoint?: AgentWorkflowCheckpoint): Promise<MutationState> {
  const { runner, workflow } = buildFlow(ctx);
  const input = { input: start as unknown as JsonValue };
  const run = checkpoint ? await runner.resume(workflow, input, { checkpoint }) : await runner.run(workflow, input);
  if (run.status !== "succeeded") throw new Error(run.steps.findLast((step) => step.error)?.error ?? `workflow ${run.status}: ${JSON.stringify(run.output).slice(0, 500)}`);
  const last = run.steps.findLast((step) => step.nodeId === "commit")?.output as unknown as { content: MutationState } | undefined;
  if (!last?.content?.mutation) throw new Error("workflow finished without a result");
  return last.content;
}
