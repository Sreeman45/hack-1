import assert from "node:assert/strict";
import { test } from "node:test";
import { runFlow } from "../src/flow.ts";
import { BRANCH } from "../src/repo.ts";
import { GOOD_TEST, SOURCE, WEAK_TEST, WRONG_TEST, fakeModels, git, setupFlow } from "./helpers.ts";

test("a missed bug is repaired, proven, reviewed and committed", async (t) => {
  const models = fakeModels([{ files: GOOD_TEST }]);
  const { clone, ctx, start } = await setupFlow(t, models);
  const result = await runFlow(ctx, start("comparison"));

  assert.equal(result.status, "repaired");
  assert.equal(result.attempt, 1);
  assert.match(result.diff!, /-  return age >= 18;\n\+  return age > 18;/);
  assert.match(result.proof!.original, /1 test files passed/);
  assert.match(result.proof!.mutation, /AssertionError/);
  assert.match(result.proof!.suite, /2 test files passed/);
  assert.equal(result.reviews[0]!.model, "fake:reviewer");
  assert.match(models.prompts[0]!, /return age > 18/);
  assert.equal(await git(clone.dir, "log", "-1", "--format=%b", BRANCH), `Mutation-ID: ${result.mutation.id}`);
  assert.equal(await git(clone.dir, "diff", "--name-only", result.base, BRANCH), "test/boundary.test.js");
  assert.equal(clone.read("src/sample.js"), SOURCE);
});

test("a bug the tests catch stops there, without calling a model", async (t) => {
  const models = fakeModels([]);
  const { ctx, start, events } = await setupFlow(t, models);
  assert.equal((await runFlow(ctx, start("logical"))).status, "caught");
  assert.equal(models.prompts.length + models.reviewed.length, 0);
  assert.deepEqual(events.filter((e) => e.event === "step").map((e) => e.step), ["mutate", "test"]);
});

test("a repair that touches source is rejected, and the second attempt starts clean", async (t) => {
  const models = fakeModels([{ files: { ...GOOD_TEST, "src/sample.js": "export const isAdult = () => true;\n" } }, { files: GOOD_TEST }]);
  const { clone, ctx, start } = await setupFlow(t, models);
  const result = await runFlow(ctx, start("comparison"));
  assert.equal(result.status, "repaired");
  assert.equal(result.attempt, 2);
  assert.match(models.prompts[1]!, /must not: M src\/sample\.js/);
  assert.equal(await git(clone.dir, "diff", "--name-only", result.base, BRANCH), "test/boundary.test.js");
});

test("tests that prove nothing are never committed, and two attempts is the limit", async (t) => {
  const models = fakeModels([{ files: WRONG_TEST }, { files: WEAK_TEST }, { files: GOOD_TEST }]);
  const { clone, ctx, start } = await setupFlow(t, models);
  const result = await runFlow(ctx, start("comparison"));
  assert.equal(result.status, "needs_human");
  assert.match(models.prompts[1]!, /fails on the original code/);
  assert.match(result.reason!, /after 2 attempts.*still passes with the bug applied/);
  assert.equal(models.prompts.length, 2);
  assert.equal(await clone.head(), result.base);
});

test("an equivalent mutation goes to a human", async (t) => {
  const models = fakeModels([{ answer: "EQUIVALENT: ages are never 18." }], [{ changesBehavior: false, reason: "No caller can tell." }]);
  const { ctx, start } = await setupFlow(t, models);
  const result = await runFlow(ctx, start("comparison"));
  assert.equal(result.status, "needs_human");
  assert.match(result.reason!, /does not change behavior. No caller can tell/);
  assert.match(models.reviewed[0]!, /ages are never 18/);
});

test("a brittle test is sent back with the reviewer's reason", async (t) => {
  const models = fakeModels([{ files: GOOD_TEST }, { files: GOOD_TEST }], [{ brittle: true, reason: "Depends on timing." }, {}]);
  const { ctx, start } = await setupFlow(t, models);
  const result = await runFlow(ctx, start("comparison"));
  assert.equal(result.status, "repaired");
  assert.equal(result.reviews.length, 2);
  assert.match(models.prompts[1]!, /brittle: Depends on timing/);
});

test("resuming from before the commit does not commit twice", async (t) => {
  const models = fakeModels([{ files: GOOD_TEST }]);
  const { clone, ctx, start, checkpoints } = await setupFlow(t, models);
  const first = await runFlow(ctx, start("comparison"));
  const beforeCommit = checkpoints.find((c) => c.nextNodeIds.includes("commit"));
  assert.ok(beforeCommit);
  const again = await runFlow(ctx, start("comparison"), beforeCommit);
  assert.equal(again.status, "repaired");
  assert.equal(again.commit, first.commit);
  assert.equal(await git(clone.dir, "rev-list", "--count", `${first.base}..${BRANCH}`), "1");
  assert.equal(models.prompts.length, 1);
});
