import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { askReviewer, check, runTirion } from "../src/models.ts";
import type { Transient } from "../src/flow.ts";
import "./helpers.ts";

const VERDICT = '```json\n{"changesBehavior": true, "brittle": false, "reason": "Clear."}\n```';
const [FLASH, LITE, OLDER] = ["gemini-3-flash-preview", "gemini-3.5-flash-lite", "gemini-2.5-flash"];

/** Replaces the network. Each model answers with text, or fails with an HTTP status. Returns the models called, in order. */
function fakeGemini(t: TestContext, answers: Readonly<Record<string, string | number>>): string[] {
  const calls: string[] = [];
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request, init?: RequestInit) => {
    const body = (await new Request(input, init).json()) as { model: string; stream?: boolean };
    calls.push(body.model);
    const answer = answers[body.model] ?? 404;
    if (typeof answer === "number") return Response.json({ error: { message: `status ${answer}` } }, { status: answer });
    if (!body.stream) return Response.json({ choices: [{ index: 0, message: { role: "assistant", content: answer }, finish_reason: "stop" }] });
    const chunks = [{ delta: { role: "assistant", content: answer }, finish_reason: null }, { delta: {}, finish_reason: "stop" }];
    const events = chunks.map((chunk) => `data: ${JSON.stringify({ id: "1", object: "chat.completion.chunk", choices: [{ index: 0, ...chunk }] })}\n\n`);
    return new Response(`${events.join("")}data: [DONE]\n\n`, { headers: { "content-type": "text/event-stream" } });
  });
  return calls;
}

const soon = (): number => Date.now() + 30_000;

test("a busy model gets two retries, any other failure none, and the answering model is named", async (t) => {
  const calls = fakeGemini(t, { [FLASH!]: 503, [LITE!]: 400, [OLDER!]: VERDICT });
  const failures: unknown[] = [];
  const review = await askReviewer("diff", (event, data) => void failures.push([event, data?.model]), soon(), {});
  assert.deepEqual(review, { model: `google:${OLDER}`, changesBehavior: true, brittle: false, reason: "Clear." });
  assert.deepEqual(calls, [FLASH, FLASH, FLASH, LITE, OLDER]);
  assert.equal(failures.length, 4);
});

test("a reply that is not a verdict moves on to the next model", async (t) => {
  fakeGemini(t, { [FLASH!]: '{"verdict": "fine"}', [LITE!]: VERDICT });
  assert.equal((await askReviewer("diff", () => {}, soon(), {})).model, `google:${LITE}`);
});

test("when no model can answer before the deadline, the failure is marked as temporary", async (t) => {
  fakeGemini(t, {});
  const transient: Transient = {};
  await assert.rejects(askReviewer("diff", () => {}, soon(), transient), /no reviewer model answered/);
  assert.match(transient.reason!, /before the deadline/);
});

test("check tries both sides and fails when Tirion is missing", async (t) => {
  fakeGemini(t, { [FLASH!]: "READY" });
  const lines: string[] = [];
  t.mock.method(console, "log", (line: string) => void lines.push(line));
  assert.equal(await check(), false);
  assert.match(lines[0]!, /^FAIL {2}repairs.*Tirion binary not found/);
  assert.match(lines[1]!, /^ok {4}reviewer.*gemini-3-flash-preview answered READY/);
});

test("a failing Tirion process is reported by its exit code", async (t) => {
  const missing = process.env.TIRION_BIN;
  t.after(() => void (process.env.TIRION_BIN = missing));
  process.env.TIRION_BIN = process.execPath; // node rejects Tirion's flags
  const result = await runTirion(process.cwd(), "hello", { timeoutMs: 60_000 });
  assert.notEqual(result.code, 0);
  assert.match(result.stderr, /bad option/);
});
