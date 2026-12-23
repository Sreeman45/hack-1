import assert from "node:assert/strict";
import { test } from "node:test";
import { applyMutation, isMutable, isRunnableTest, isTestPath, listMutations } from "../src/mutations.ts";

/** Every mutated version of a snippet, as [kind, mutated text]. */
const mutants = (text: string): [string, string][] => listMutations("src/a.ts", text).map((m) => [m.kind, applyMutation(text, m)]);

test("plants each kind of bug", () => {
  const cases: [string, string, string][] = [
    ["x = a < b;", "comparison", "x = a <= b;"],
    ["x = a >= b;", "comparison", "x = a > b;"],
    ["x = a === b;", "comparison", "x = a !== b;"],
    ["x = a != b;", "comparison", "x = a == b;"],
    ["x = a && b;", "logical", "x = a || b;"],
    ["x = a || b;", "logical", "x = a && b;"],
    ["x = a + b;", "arithmetic", "x = a - b;"],
    ["x = a % b;", "arithmetic", "x = a * b;"],
    ["x = true;", "boolean", "x = false;"],
    ["x = false;", "boolean", "x = true;"],
    ["x = 7;", "boundary number", "x = 8;"],
    ['x = "";', "empty string", 'x = "testimony";'],
    ["x = !a;", "negated condition", "x = (a);"],
    ["if (a) b = c;", "negated condition", "if (!(a)) b = c;"],
    ["x = a ? b : c;", "swapped ternary", "x = a ? (c) : (b);"],
    ["save(a);", "removed call", ";"],
    ["await save(a);", "removed call", ";"]
  ];
  for (const [text, kind, expected] of cases) assert.deepEqual(mutants(text), [[kind, expected]], text);
});

test("mutates a condition once, not twice", () => {
  assert.deepEqual(mutants("if (!a) b = c;"), [["negated condition", "if ((a)) b = c;"]]);
  assert.deepEqual(mutants("if (a < b) c = d;"), [["comparison", "if (a <= b) c = d;"]]);
});

test("leaves types, imports, super calls and generated files alone", () => {
  assert.deepEqual(mutants('import a from ""; type A = 1 | true; interface B { c: false } let d: 5;'), []);
  assert.deepEqual(mutants("class A extends B { constructor() { super(); } }"), []);
  assert.deepEqual(mutants("// @generated\nx = true;"), []);
});

test("IDs are unique, repeatable and survive edits elsewhere in the file", () => {
  const text = "x = a && b;\ny = a && b;\nz = true;\n";
  const ids = listMutations("src/a.ts", text).map((m) => m.id);
  assert.equal(new Set(ids).size, 3);
  assert.deepEqual(listMutations("src/a.ts", text).map((m) => m.id), ids);
  const moved = listMutations("src/a.ts", `const unrelated = c;\n\n${text}`);
  assert.deepEqual(moved.map((m) => m.id), ids);
  assert.deepEqual(moved.map((m) => m.line), [3, 4, 5]);
  assert.notDeepEqual(listMutations("src/b.ts", text).map((m) => m.id), ids);
});

test("refuses to apply a mutation to text it was not made from", () => {
  const [mutation] = listMutations("src/a.ts", "x = true;");
  assert.throws(() => applyMutation("y = 1234567;", mutation!), /does not match/);
});

test("selects source files only", () => {
  for (const file of ["src/a.ts", "src/deep/b.mjs", "packages/core/src/c.tsx"]) assert.equal(isMutable(file, []), true, file);
  for (const file of ["src/a.d.ts", "src/types.ts", "src/_types.ts", "src/types/a.ts", "src/a.test.ts", "src/vendor/a.ts", "src/a.gen.ts", "build/a.ts", "src/data.json"]) {
    assert.equal(isMutable(file, []), false, file);
  }
  assert.equal(isMutable("src/a.ts", ["src/a.ts"]), false);
});

test("recognises test files", () => {
  assert.equal(isTestPath("test/helpers.ts"), true);
  assert.equal(isTestPath("test/__snapshots__/a.snap"), true);
  assert.equal(isTestPath("src/a.ts"), false);
  assert.equal(isTestPath("test/tsconfig.json"), false);
  assert.equal(isRunnableTest("test/helpers.ts"), false);
  assert.equal(isRunnableTest("test/a.spec.ts"), true);
});
