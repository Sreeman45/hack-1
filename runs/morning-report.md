# Testimony morning report

Updated 2026-12-23T18:26:54.670Z

| Repo | Mutations | Tested | Caught by existing tests | Missed, now caught | Needs a human | Errors |
|---|---|---|---|---|---|---|
| citty | 320 | 286 | 235 | 38 | 13 | 0 |
| cookie-es | 279 | 279 | 235 | 17 | 27 | 0 |
| h3 | 3012 | 286 | 247 | 35 | 4 | 0 |
| ufo | 312 | 286 | 252 | 23 | 11 | 0 |

## Missed bugs, now caught

### citty `src/command.ts:52` comparison (0199dfdbbd4a)

Commit `fdcdf62bf6e203252c910c03f103c2aa584e7fb8` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly checks that a command with empty subCommands falls through to execute its own run function rather than treating positional arguments as unknown subcommands.

The bug:

````diff
diff --git a/src/command.ts b/src/command.ts
index e0c7316..b7b8254 100644
--- a/src/command.ts
+++ b/src/command.ts
@@ -49,7 +49,7 @@ export async function runCommand<T extends ArgsDef = ArgsDef>(
 
     // Handle sub command
     const subCommands = await resolveValue(cmd.subCommands);
-    if (subCommands && Object.keys(subCommands).length > 0) {
+    if (subCommands && Object.keys(subCommands).length >= 0) {
       const subCommandArgIndex = findSubCommandIndex(opts.rawArgs, cmdArgs);
       const explicitName = opts.rawArgs[subCommandArgIndex];
````

The test that catches it:

````diff
diff --git a/test/main.test.ts b/test/main.test.ts
index 13cc609..beb3c5c 100644
--- a/test/main.test.ts
+++ b/test/main.test.ts
@@ -373,6 +373,27 @@ describe("sub command with parent args", () => {
   });
 });
 
+describe("empty sub commands", () => {
+  it("runs the command with positional args when subCommands is empty", async () => {
+    const runMock = vi.fn();
+
+    const command = defineCommand({
+      args: {
+        name: { type: "positional" },
+      },
+      subCommands: {},
+      run: async ({ args }) => {
+        runMock(args.name);
+      },
+    });
+
+    await commandModule.runCommand(command, { rawArgs: ["Citty"] });
+
+    expect(runMock).toHaveBeenCalledOnce();
+    expect(runMock).toHaveBeenCalledWith("Citty");
+  });
+});
+
 describe("resolveSubCommand", () => {
   it("resolves subcommand with parent string args", async () => {
     const command = defineCommand({
````

Passes on the original:

````

 ✓ test/main.test.ts (36 tests) 53ms

 Test Files  1 passed (1)
      Tests  36 passed (36)
Type Errors  no errors
   Start at  21:44:04
   Duration  1.03s (transform 277ms, setup 0ms, import 489ms, tests 53ms, environment 0ms)
````

Fails on the bug:

````
     ✓ allows -h alias to be used by user args (e.g. --host) 1ms
     ✓ still supports --help when -h is taken by user args 1ms
     ✓ disables builtin help when user defines --help arg 1ms
     ✓ allows -v alias to be used by user args (e.g. --verbose) 1ms
     ✓ still supports --version when -v is taken by user args 1ms
     ✓ disables builtin version when user defines --version arg 1ms
     ✓ creates and returns a function 1ms

 Test Files  1 failed (1)
      Tests  1 failed | 35 passed (36)
Type Errors  no errors
   Start at  21:44:07
   Duration  995ms (transform 245ms, setup 0ms, import 450ms, tests 59ms, environment 0ms)

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/main.test.ts > empty sub commands > runs the command with positional args when subCommands is empty
CLIError: Unknown command Citty
 ❯ Module.runCommand src/command.ts:59:17
     57|         const subCommand = await _findSubCommand(subCommands, explicit…
     58|         if (!subCommand) {
     59|           throw new CLIError(`Unknown command ${cyan(explicitName)}`, …
       |                 ^
     60|         }
     61|         await runCommand(subCommand, {

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/main.test.ts (36 tests) 123ms
 ✓ test/parser.test.ts (23 tests) 95ms

 Test Files  7 passed (7)
      Tests  135 passed | 1 expected fail (136)
Type Errors  no errors
   Start at  21:44:10
   Duration  2.00s (transform 1.78s, setup 0ms, import 2.99s, tests 804ms, environment 5ms)
````

### citty `src/_color.ts:14` boundary number (0d65d3eb1520)

Commit `6a108673c69b5d67fc5e52989262a1f1faea83ee` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3-flash-preview: The mutation changes the ANSI escape code for bold text, which is a visible change in terminal output. The test correctly verifies the presence of the expected code and absence of the incorrect one in the rendered usage output.

The bug:

````diff
diff --git a/src/_color.ts b/src/_color.ts
index 7b1557f..a378fe9 100644
--- a/src/_color.ts
+++ b/src/_color.ts
@@ -11,7 +11,7 @@ const _c =
 
 type ColorType = (text: string) => string;
 
-export const bold: ColorType = /* @__PURE__ */ _c(1, 22);
+export const bold: ColorType = /* @__PURE__ */ _c(2, 22);
 export const red: ColorType = /* @__PURE__ */ _c(31);
 export const green: ColorType = /* @__PURE__ */ _c(32);
 export const yellow: ColorType = /* @__PURE__ */ _c(33);
````

The test that catches it:

````diff
diff --git a/test/color.test.ts b/test/color.test.ts
index 3cec696..118e924 100644
--- a/test/color.test.ts
+++ b/test/color.test.ts
@@ -38,6 +38,17 @@ describe("color support", () => {
     expect(codes.findLastIndex(isReset)).toBeGreaterThan(codes.findLastIndex(isColor));
   });
 
+  it("renders section headings in bold", async () => {
+    const [beforeHeading] = (await renderFreshUsage()).split("USAGE");
+    const codes = beforeHeading!
+      .split(ESC)
+      .slice(1)
+      .map((chunk) => Number.parseInt(chunk));
+
+    expect(codes).toContain(1); // bold
+    expect(codes).not.toContain(2); // dim
+  });
+
   it.each([
     ["NO_COLOR", "1"],
     ["TERM", "dumb"],
````

Passes on the original:

````
 ✓ test/color.test.ts (7 tests) 465ms
     ✓ colors usage by default  442ms

 Test Files  1 passed (1)
      Tests  7 passed (7)
Type Errors  no errors
   Start at  18:18:43
   Duration  1.10s (transform 265ms, setup 0ms, import 111ms, tests 465ms, environment 0ms)
````

Fails on the bug:

````
     ✓ colors usage by default  354ms
     ✓ does not leak a text color into the output after the usage 5ms
     × renders section headings in bold 12ms
     ✓ disables colors when only NO_COLOR=1 is set 4ms
     ✓ disables colors when only TERM=dumb is set 3ms
     ✓ disables colors when only TEST=true is set 1ms
     ✓ disables colors when only CI=true is set 1ms

 Test Files  1 failed (1)
      Tests  1 failed | 6 passed (7)
Type Errors  no errors
   Start at  18:18:46
   Duration  1.06s (transform 253ms, setup 0ms, import 129ms, tests 384ms, environment 0ms)

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/color.test.ts > color support > renders section headings in bold
AssertionError: expected [ 90, 39, 4, 2 ] to include 1
 ❯ test/color.test.ts:48:19
     46|       .map((chunk) => Number.parseInt(chunk));
     47|
     48|     expect(codes).toContain(1); // bold
       |                   ^
     49|     expect(codes).not.toContain(2); // dim
     50|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/usage.test.ts (8 tests) 62ms
 ✓ test/main.test.ts (35 tests) 84ms

 Test Files  7 passed (7)
      Tests  116 passed | 1 expected fail (117)
Type Errors  no errors
   Start at  18:18:49
   Duration  1.88s (transform 1.99s, setup 0ms, import 3.04s, tests 848ms, environment 6ms)
````

### citty `src/_color.ts:22` boundary number (135c9dbd2b1a)

Commit `4d405644c13c331cd865ce6870aaafdce35ba28f` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly checks that the underline styling is properly reset with the correct ANSI reset code (24) rather than code 25.

The bug:

````diff
diff --git a/src/_color.ts b/src/_color.ts
index 7b1557f..05583b6 100644
--- a/src/_color.ts
+++ b/src/_color.ts
@@ -19,4 +19,4 @@ export const blue: ColorType = /* @__PURE__ */ _c(34);
 export const magenta: ColorType = /* @__PURE__ */ _c(35);
 export const cyan: ColorType = /* @__PURE__ */ _c(36);
 export const gray: ColorType = /* @__PURE__ */ _c(90);
-export const underline: ColorType = /* @__PURE__ */ _c(4, 24);
+export const underline: ColorType = /* @__PURE__ */ _c(4, 25);
````

The test that catches it:

````diff
diff --git a/test/color.test.ts b/test/color.test.ts
index 07821a7..9dc2f42 100644
--- a/test/color.test.ts
+++ b/test/color.test.ts
@@ -93,6 +93,18 @@ describe("color support", () => {
     expect(codes.findLastIndex(isReset)).toBeGreaterThan(codes.lastIndexOf(1));
   });
 
+  it("does not leak underline into the output after the usage", async () => {
+    const codes = (await renderFreshUsage())
+      .split(ESC)
+      .slice(1)
+      .map((chunk) => Number.parseInt(chunk));
+    const isReset = (code: number) => code === 24 || code === 0;
+
+    expect(codes).toContain(4);
+    // Whatever is printed next is not underlined.
+    expect(codes.findLastIndex(isReset)).toBeGreaterThan(codes.lastIndexOf(4));
+  });
+
   it.each([
     ["NO_COLOR", "1"],
     ["TERM", "dumb"],
````

Passes on the original:

````

 ✓ test/color.test.ts (12 tests) 244ms

 Test Files  1 passed (1)
      Tests  12 passed (12)
Type Errors  no errors
   Start at  18:39:50
   Duration  466ms (transform 88ms, setup 0ms, import 50ms, tests 244ms, environment 0ms)
````

Fails on the bug:

````
     ✓ renders the command description in gray 3ms
     ✓ does not leak bold into the output after the usage 5ms
     × does not leak underline into the output after the usage 8ms
     ✓ disables colors when only NO_COLOR=1 is set 3ms
     ✓ disables colors when only TERM=dumb is set 1ms
     ✓ disables colors when only TEST=true is set 1ms
     ✓ disables colors when only CI=true is set 2ms

 Test Files  1 failed (1)
      Tests  1 failed | 11 passed (12)
Type Errors  no errors
   Start at  18:39:51
   Duration  531ms (transform 95ms, setup 0ms, import 53ms, tests 309ms, environment 0ms)

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/color.test.ts > color support > does not leak underline into the output after the usage
AssertionError: expected -1 to be greater than 2
 ❯ test/color.test.ts:105:42
    103|     expect(codes).toContain(4);
    104|     // Whatever is printed next is not underlined.
    105|     expect(codes.findLastIndex(isReset)).toBeGreaterThan(codes.lastInd…
       |                                          ^
    106|   });
    107|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/color.test.ts (12 tests) 119ms
 ✓ test/main.test.ts (35 tests) 17ms

 Test Files  7 passed (7)
      Tests  121 passed | 1 expected fail (122)
Type Errors  no errors
   Start at  18:39:52
   Duration  451ms (transform 307ms, setup 0ms, import 832ms, tests 195ms, environment 1ms)
````

### citty `src/_parser.ts:44` removed call (1f4aa25d5293)

Commit `89318783e5e0ded29f22bdbbcf1d21bfb7141415` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly catches the mutation where the reverse alias mapping is omitted, causing aliases not to inherit negation or correct parsing behavior.

The bug:

````diff
diff --git a/src/_parser.ts b/src/_parser.ts
index 0543957..3d659ce 100644
--- a/src/_parser.ts
+++ b/src/_parser.ts
@@ -41,7 +41,7 @@ export function parseRawArgs<T = Record<string, any>>(
       if (!mainToAliases.has(key)) {
         mainToAliases.set(key, []);
       }
-      mainToAliases.get(key)!.push(target);
+      ;
     }
   }
````

The test that catches it:

````diff
diff --git a/test/parser.test.ts b/test/parser.test.ts
index 9f2c414..99c5a76 100644
--- a/test/parser.test.ts
+++ b/test/parser.test.ts
@@ -170,6 +170,14 @@ describe("parseRawArgs", () => {
     });
   });
 
+  it("negates every alias when --no- follows one of several aliases", () => {
+    const parsed = parseArgs(["--loud", "--no-verbose"], {
+      verbose: { type: "boolean", alias: ["loud", "chatty"], default: false },
+    });
+
+    expect(parsed).toEqual({ _: [], verbose: false, loud: false, chatty: false });
+  });
+
   it("coerces --flag=true to boolean true for boolean args", () => {
     const result = parseRawArgs(["--flag=true"], { boolean: ["flag"] });
     expect(result.flag).toBe(true);
````

Passes on the original:

````

 ✓ test/parser.test.ts (19 tests) 18ms

 Test Files  1 passed (1)
      Tests  18 passed | 1 expected fail (19)
Type Errors  no errors
   Start at  18:57:42
   Duration  509ms (transform 97ms, setup 0ms, import 251ms, tests 18ms, environment 0ms)
````

Fails on the bug:

````

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/parser.test.ts > parseRawArgs > negates every alias when --no- follows one of several aliases
AssertionError: expected { _: [], loud: true, …(2) } to deeply equal { _: [], verbose: false, …(2) }

- Expected
+ Received

  {
    "_": [],
    "chatty": false,
-   "loud": false,
-   "verbose": false,
+   "loud": true,
+   "verbose": true,
  }

 ❯ test/parser.test.ts:178:20
    176|     });
    177|
    178|     expect(parsed).toEqual({ _: [], verbose: false, loud: false, chatt…
       |                    ^
    179|   });
    180|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/main.test.ts (35 tests) 34ms
 ✓ test/parser.test.ts (19 tests) 30ms

 Test Files  7 passed (7)
      Tests  124 passed | 1 expected fail (125)
Type Errors  no errors
   Start at  18:57:45
   Duration  644ms (transform 377ms, setup 0ms, import 1.19s, tests 313ms, environment 1ms)
````

### citty `src/_parser.ts:37` removed call (2894d858b7e2)

Commit `e8e934369d605e591671d1e227ca8543a65753e2` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly checks that boolean options configured via alias do not consume subsequent positional arguments as values, which fails when the alias mapping mutation prevents correct option type resolution.

The bug:

````diff
diff --git a/src/_parser.ts b/src/_parser.ts
index 0543957..b2451d2 100644
--- a/src/_parser.ts
+++ b/src/_parser.ts
@@ -34,7 +34,7 @@ export function parseRawArgs<T = Record<string, any>>(
       if (!mainToAliases.has(target)) {
         mainToAliases.set(target, []);
       }
-      mainToAliases.get(target)!.push(key);
+      ;
 
       // Also set up reverse: target is an alias for key
       aliasToMain.set(target, key);
````

The test that catches it:

````diff
diff --git a/test/args.test.ts b/test/args.test.ts
index b1e1c71..71ed1c0 100644
--- a/test/args.test.ts
+++ b/test/args.test.ts
@@ -125,6 +125,13 @@ describe("args", () => {
     expect(typeof parsed.install).toBe("boolean");
   });
 
+  it("should not consume the next positional as the value of a long boolean alias", () => {
+    const parsed = parseArgs(["--yes", "build"], {
+      force: { type: "boolean", alias: "yes" },
+    });
+    expect(parsed).toEqual({ _: ["build"], force: true, yes: true });
+  });
+
   it("should return empty string for string arg without value", () => {
     const parsed = parseArgs(["--nightly"], { nightly: { type: "string" } });
     expect(parsed.nightly).toBe("");
````

Passes on the original:

````

 ✓ test/args.test.ts (24 tests) 12ms

 Test Files  1 passed (1)
      Tests  24 passed (24)
Type Errors  no errors
   Start at  18:50:09
   Duration  313ms (transform 48ms, setup 0ms, import 128ms, tests 12ms, environment 0ms)
````

Fails on the bug:

````
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/args.test.ts > args > should not consume the next positional as the value of a long boolean alias
AssertionError: expected { _: [], yes: 'build', force: 'build' } to deeply equal { _: [ 'build' ], force: true, …(1) }

- Expected
+ Received

  {
-   "_": [
-     "build",
-   ],
-   "force": true,
-   "yes": true,
+   "_": [],
+   "force": "build",
+   "yes": "build",
  }

 ❯ test/args.test.ts:132:20
    130|       force: { type: "boolean", alias: "yes" },
    131|     });
    132|     expect(parsed).toEqual({ _: ["build"], force: true, yes: true });
       |                    ^
    133|   });
    134|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/main.test.ts (35 tests) 39ms
 ✓ test/parser.test.ts (18 tests) 36ms

 Test Files  7 passed (7)
      Tests  123 passed | 1 expected fail (124)
Type Errors  no errors
   Start at  18:50:11
   Duration  511ms (transform 334ms, setup 0ms, import 899ms, tests 294ms, environment 1ms)
````

### citty `src/_parser.ts:187` comparison (29bd7789e581)

Commit `47fff206b0b82f368a4769e4887d546857e77f18` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly checks that passing a main option propagates its value to all of its aliases, catching the mutation which only propagates when an alias was previously undefined.

The bug:

````diff
diff --git a/src/_parser.ts b/src/_parser.ts
index 0543957..19b5e51 100644
--- a/src/_parser.ts
+++ b/src/_parser.ts
@@ -184,7 +184,7 @@ export function parseRawArgs<T = Record<string, any>>(
     if ((out as any)[alias] !== undefined && (out as any)[main] === undefined) {
       (out as any)[main] = (out as any)[alias];
     }
-    if ((out as any)[main] !== undefined && (out as any)[alias] === undefined) {
+    if ((out as any)[main] !== undefined && (out as any)[alias] !== undefined) {
       (out as any)[alias] = (out as any)[main];
     }
     if ((out as any)[alias] !== (out as any)[main] && defaults[main] === (out as any)[main]) {
````

The test that catches it:

````diff
diff --git a/test/parser.test.ts b/test/parser.test.ts
index 449ea76..eb8960b 100644
--- a/test/parser.test.ts
+++ b/test/parser.test.ts
@@ -178,6 +178,14 @@ describe("parseRawArgs", () => {
     expect(parsed).toEqual({ _: [], verbose: false, loud: false, chatty: false });
   });
 
+  it("sets every alias when the main option is passed", () => {
+    const parsed = parseArgs(["--name", "John"], {
+      name: { type: "string", alias: ["label", "title"] },
+    });
+
+    expect(parsed).toEqual({ _: [], name: "John", label: "John", title: "John" });
+  });
+
   it("coerces --flag=true to boolean true for boolean args", () => {
     const result = parseRawArgs(["--flag=true"], { boolean: ["flag"] });
     expect(result.flag).toBe(true);
````

Passes on the original:

````

 ✓ test/parser.test.ts (23 tests) 19ms

 Test Files  1 passed (1)
      Tests  22 passed | 1 expected fail (23)
Type Errors  no errors
   Start at  20:31:25
   Duration  542ms (transform 103ms, setup 0ms, import 302ms, tests 19ms, environment 0ms)
````

Fails on the bug:

````
   Start at  20:31:26
   Duration  564ms (transform 95ms, setup 0ms, import 312ms, tests 22ms, environment 0ms)

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/parser.test.ts > parseRawArgs > sets every alias when the main option is passed
AssertionError: expected { _: [], name: 'John', title: 'John' } to deeply equal { _: [], name: 'John', …(2) }

- Expected
+ Received

  {
    "_": [],
-   "label": "John",
    "name": "John",
    "title": "John",
  }

 ❯ test/parser.test.ts:186:20
    184|     });
    185|
    186|     expect(parsed).toEqual({ _: [], name: "John", label: "John", title…
       |                    ^
    187|   });
    188|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/main.test.ts (35 tests) 32ms
 ✓ test/parser.test.ts (23 tests) 27ms

 Test Files  7 passed (7)
      Tests  128 passed | 1 expected fail (129)
Type Errors  no errors
   Start at  20:31:28
   Duration  639ms (transform 453ms, setup 0ms, import 1.24s, tests 285ms, environment 1ms)
````

### citty `src/usage.ts:104` boundary number (2cc725bc5717)

Commit `8d61efaf0c0ad6dc603590e188d4f408c6561b55` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that a single positional argument triggers the [OPTIONS] placeholder in the usage string, which fails under the mutated code requiring more than one positional line.

The bug:

````diff
diff --git a/src/usage.ts b/src/usage.ts
index dbb5dfb..b510847 100644
--- a/src/usage.ts
+++ b/src/usage.ts
@@ -101,7 +101,7 @@ export async function renderUsage<T extends ArgsDef = ArgsDef>(
     "",
   );
 
-  const hasOptions = argLines.length > 0 || posLines.length > 0;
+  const hasOptions = argLines.length > 0 || posLines.length > 1;
   usageLines.push(
     `${colors.underline(colors.bold("USAGE"))} ${colors.cyan(
       `${commandName}${hasOptions ? " [OPTIONS]" : ""} ${usageLine.join(" ")}`,
````

The test that catches it:

````diff
diff --git a/test/usage.test.ts b/test/usage.test.ts
index 3e669fe..922ff5f 100644
--- a/test/usage.test.ts
+++ b/test/usage.test.ts
@@ -172,6 +172,25 @@ describe("usage", () => {
     expect(usage).not.toContain("(Required)");
   });
 
+  it("renders the options placeholder for a single positional argument", async () => {
+    const command = defineCommand({
+      meta: {
+        name: "Commander",
+        description: "A command",
+      },
+      args: {
+        foo: {
+          type: "positional",
+          description: "A foo",
+        },
+      },
+    });
+
+    const usage = await renderUsage(command);
+
+    expect(usage).toContain("USAGE Commander [OPTIONS] <FOO>");
+  });
+
   it('renders arguments hints when "valueHint" is provided', async () => {
     const command = defineCommand({
       meta: {
````

Passes on the original:

````

 ✓ test/usage.test.ts (15 tests) 51ms

 Test Files  1 passed (1)
      Tests  15 passed (15)
Type Errors  no errors
   Start at  23:48:51
   Duration  1.02s (transform 251ms, setup 0ms, import 468ms, tests 51ms, environment 0ms)
````

Fails on the bug:

````
Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/usage.test.ts > usage > renders the options placeholder for a single positional argument
AssertionError: expected 'A command (Commander)\n\nUSAGE Comman…' to contain 'USAGE Commander [OPTIONS] <FOO>'

- Expected
+ Received

- USAGE Commander [OPTIONS] <FOO>
+ A command (Commander)
+
+ USAGE Commander <FOO>
+
+ ARGUMENTS
+
+   FOO    A foo (Required)
+

 ❯ test/usage.test.ts:191:19
    189|     const usage = await renderUsage(command);
    190|
    191|     expect(usage).toContain("USAGE Commander [OPTIONS] <FOO>");
       |                   ^
    192|   });
    193|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/parser.test.ts (23 tests) 73ms
 ✓ test/main.test.ts (48 tests) 107ms

 Test Files  7 passed (7)
      Tests  156 passed | 1 expected fail (157)
Type Errors  no errors
   Start at  23:48:56
   Duration  2.02s (transform 1.67s, setup 0ms, import 2.67s, tests 759ms, environment 6ms)
````

### citty `src/command.ts:142` arithmetic (376b649358af)

Commit `cc6747dfdc2c4bc03b40727035dc481618effb49` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that nested subcommands and their arguments are passed down correctly during command resolution, catching the slicing bug where arguments were incorrectly sliced from `subCommandArgIndex - 1` instead of `subCommandArgIndex + 1`.

The bug:

````diff
diff --git a/src/command.ts b/src/command.ts
index e0c7316..4f1a969 100644
--- a/src/command.ts
+++ b/src/command.ts
@@ -139,7 +139,7 @@ export async function resolveSubCommand<T extends ArgsDef = ArgsDef>(
     const subCommandName = rawArgs[subCommandArgIndex]!;
     const subCommand = await _findSubCommand(subCommands, subCommandName);
     if (subCommand) {
-      return resolveSubCommand(subCommand, rawArgs.slice(subCommandArgIndex + 1), cmd);
+      return resolveSubCommand(subCommand, rawArgs.slice(subCommandArgIndex - 1), cmd);
     }
   }
   return [cmd, parent];
````

The test that catches it:

````diff
diff --git a/test/main.test.ts b/test/main.test.ts
index f7e4a77..2c527e6 100644
--- a/test/main.test.ts
+++ b/test/main.test.ts
@@ -522,6 +522,22 @@ describe("resolveSubCommand", () => {
       bar: { type: "positional" },
     });
   });
+
+  it("shows usage of the nested sub command with flag `--help`", async () => {
+    vi.spyOn(process, "exit").mockImplementation(() => 0 as never);
+
+    const list = defineCommand({ meta: { name: "list" } });
+    const workspace = defineCommand({ meta: { name: "workspace" }, subCommands: { list } });
+    const command = defineCommand({ meta: { name: "cli" }, subCommands: { workspace } });
+    const usageMock = vi.fn(async () => {});
+
+    await runMain(command, {
+      rawArgs: ["workspace", "list", "--help"],
+      showUsage: usageMock,
+    });
+
+    expect(usageMock).toHaveBeenCalledExactlyOnceWith(list, workspace);
+  });
 });
 
 describe("default sub command", () => {
````

Passes on the original:

````

 ✓ test/main.test.ts (41 tests) 18ms

 Test Files  1 passed (1)
      Tests  41 passed (41)
Type Errors  no errors
   Start at  22:11:25
   Duration  446ms (transform 79ms, setup 0ms, import 257ms, tests 18ms, environment 0ms)
````

Fails on the bug:

````
+     },
+     "subCommands": {
+       "workspace": {
          "meta": {
            "name": "workspace",
          },
          "subCommands": {
            "list": {
              "meta": {
                "name": "list",
+             },
+           },
          },
        },
      },
    },
  ]


Number of calls: 1

 ❯ test/main.test.ts:539:23
    537|     });
    538|
    539|     expect(usageMock).toHaveBeenCalledExactlyOnceWith(list, workspace);
       |                       ^
    540|   });
    541| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/main.test.ts (41 tests) 29ms
 ✓ test/parser.test.ts (23 tests) 21ms

 Test Files  7 passed (7)
      Tests  142 passed | 1 expected fail (143)
Type Errors  no errors
   Start at  22:11:27
   Duration  564ms (transform 326ms, setup 0ms, import 1.04s, tests 246ms, environment 1ms)
````

### citty `src/command.ts:84` negated condition (48d3a71c9d12)

Commit `076bc3a8a45085ff8c327f52cca5b27341bb7e1d` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that a command without subcommands or a run function throws an E_NO_COMMAND error, which is the exact behavior broken by the mutation.

The bug:

````diff
diff --git a/src/command.ts b/src/command.ts
index e0c7316..56287a5 100644
--- a/src/command.ts
+++ b/src/command.ts
@@ -81,7 +81,7 @@ export async function runCommand<T extends ArgsDef = ArgsDef>(
           await runCommand(subCommand, {
             rawArgs: opts.rawArgs,
           });
-        } else if (!cmd.run) {
+        } else if ((cmd.run)) {
           throw new CLIError(`No command specified.`, "E_NO_COMMAND");
         }
       }
````

The test that catches it:

````diff
diff --git a/test/main.test.ts b/test/main.test.ts
index fa0417b..caa8051 100644
--- a/test/main.test.ts
+++ b/test/main.test.ts
@@ -422,6 +422,37 @@ describe("empty sub commands", () => {
   });
 });
 
+describe("no sub command specified", () => {
+  it("runs the parent command when it defines run", async () => {
+    const subRunMock = vi.fn();
+
+    const command = defineCommand({
+      subCommands: {
+        build: { run: subRunMock },
+      },
+      run: async () => "parent",
+    });
+
+    await expect(commandModule.runCommand(command, { rawArgs: [] })).resolves.toEqual({
+      result: "parent",
+    });
+    expect(subRunMock).not.toHaveBeenCalled();
+  });
+
+  it("throws when the parent command has no run", async () => {
+    const command = defineCommand({
+      subCommands: {
+        build: { run: async () => {} },
+      },
+    });
+
+    await expect(commandModule.runCommand(command, { rawArgs: [] })).rejects.toMatchObject({
+      code: "E_NO_COMMAND",
+      message: "No command specified.",
+    });
+  });
+});
+
 describe("resolveSubCommand", () => {
   it("resolves subcommand with parent string args", async () => {
     const command = defineCommand({
````

Passes on the original:

````

 ✓ test/main.test.ts (39 tests) 23ms

 Test Files  1 passed (1)
      Tests  39 passed (39)
Type Errors  no errors
   Start at  21:57:46
   Duration  550ms (transform 108ms, setup 0ms, import 309ms, tests 23ms, environment 0ms)
````

Fails on the bug:

````
    438|     });

Caused by: CLIError: No command specified.
 ❯ Module.runCommand src/command.ts:85:17

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯
Serialized Error: { code: 'E_NO_COMMAND' }
⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  test/main.test.ts > no sub command specified > throws when the parent command has no run
AssertionError: promise resolved "{ result: undefined }" instead of rejecting

- Expected
+ Received

- Error {
-   "message": "rejected promise",
+ {
+   "result": undefined,
  }

 ❯ test/main.test.ts:449:69
    447|     });
    448|
    449|     await expect(commandModule.runCommand(command, { rawArgs: [] })).r…
       |                                                                     ^
    450|       code: "E_NO_COMMAND",
    451|       message: "No command specified.",

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯
````

Full suite on the original:

````
 ✓ test/main.test.ts (39 tests) 41ms
 ✓ test/parser.test.ts (23 tests) 30ms

 Test Files  7 passed (7)
      Tests  138 passed | 1 expected fail (139)
Type Errors  no errors
   Start at  21:57:49
   Duration  706ms (transform 497ms, setup 0ms, import 1.28s, tests 303ms, environment 1ms)
````

### citty `src/_color.ts:20` boundary number (48f0a22ea337)

Commit `8a2351a640804bc3d90fbcc4357852b164d35d4f` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly checks that the cyan color utility produces the correct ANSI escape code (36) instead of 37.

The bug:

````diff
diff --git a/src/_color.ts b/src/_color.ts
index 7b1557f..2a8b7b4 100644
--- a/src/_color.ts
+++ b/src/_color.ts
@@ -17,6 +17,6 @@ export const green: ColorType = /* @__PURE__ */ _c(32);
 export const yellow: ColorType = /* @__PURE__ */ _c(33);
 export const blue: ColorType = /* @__PURE__ */ _c(34);
 export const magenta: ColorType = /* @__PURE__ */ _c(35);
-export const cyan: ColorType = /* @__PURE__ */ _c(36);
+export const cyan: ColorType = /* @__PURE__ */ _c(37);
 export const gray: ColorType = /* @__PURE__ */ _c(90);
 export const underline: ColorType = /* @__PURE__ */ _c(4, 24);
````

The test that catches it:

````diff
diff --git a/test/color.test.ts b/test/color.test.ts
index 32f805c..afad285 100644
--- a/test/color.test.ts
+++ b/test/color.test.ts
@@ -49,6 +49,17 @@ describe("color support", () => {
     expect(codes).not.toContain(2); // dim
   });
 
+  it("renders the command synopsis in cyan", async () => {
+    const [, afterHeading] = (await renderFreshUsage()).split("USAGE");
+    const [beforeSynopsis] = afterHeading!.split("cli");
+    const codes = beforeSynopsis!
+      .split(ESC)
+      .slice(1)
+      .map((chunk) => Number.parseInt(chunk));
+
+    expect(codes.at(-1)).toBe(36); // cyan
+  });
+
   it("does not leak bold into the output after the usage", async () => {
     const codes = (await renderFreshUsage())
       .split(ESC)
````

Passes on the original:

````

 ✓ test/color.test.ts (9 tests) 182ms

 Test Files  1 passed (1)
      Tests  9 passed (9)
Type Errors  no errors
   Start at  18:32:16
   Duration  416ms (transform 73ms, setup 0ms, import 58ms, tests 182ms, environment 0ms)
````

Fails on the bug:

````

 Test Files  1 failed (1)
      Tests  1 failed | 8 passed (9)
Type Errors  no errors
   Start at  18:32:17
   Duration  447ms (transform 68ms, setup 0ms, import 50ms, tests 244ms, environment 0ms)

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/color.test.ts > color support > renders the command synopsis in cyan
AssertionError: expected 37 to be 36 // Object.is equality

- Expected
+ Received

- 36
+ 37

 ❯ test/color.test.ts:60:26
     58|       .map((chunk) => Number.parseInt(chunk));
     59|
     60|     expect(codes.at(-1)).toBe(36); // cyan
       |                          ^
     61|   });
     62|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/usage.test.ts (8 tests) 21ms
 ✓ test/main.test.ts (35 tests) 30ms

 Test Files  7 passed (7)
      Tests  118 passed | 1 expected fail (119)
Type Errors  no errors
   Start at  18:32:18
   Duration  474ms (transform 263ms, setup 0ms, import 740ms, tests 248ms, environment 1ms)
````

### citty `src/args.ts:78` boundary number (49970b3d3bc4)

Commit `7e6ca8d393e6322cd1d75ac849ca14bfe1ab39a7` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that an enum argument with a single option rejects invalid values, which fails under the mutated code that only validates options when length > 1.

The bug:

````diff
diff --git a/src/args.ts b/src/args.ts
index 6fe9499..f1d84bc 100644
--- a/src/args.ts
+++ b/src/args.ts
@@ -75,7 +75,7 @@ export function parseArgs<T extends ArgsDef = ArgsDef>(
     } else if (arg.type === "enum") {
       const argument = parsedArgsProxy[arg.name];
       const options = arg.options || [];
-      if (argument !== undefined && options.length > 0 && !options.includes(argument)) {
+      if (argument !== undefined && options.length > 1 && !options.includes(argument)) {
         throw new CLIError(
           `Invalid value for argument: ${cyan(`--${arg.name}`)} (${cyan(argument)}). Expected one of: ${options.map((o) => cyan(o)).join(", ")}.`,
           "EARG",
````

The test that catches it:

````diff
diff --git a/test/args.test.ts b/test/args.test.ts
index 8c71d90..c26e60f 100644
--- a/test/args.test.ts
+++ b/test/args.test.ts
@@ -73,6 +73,11 @@ describe("args", () => {
       { value: { type: "enum", options: ["one", "two"] } },
       "Invalid value for argument: --value (three). Expected one of: one, two.",
     ],
+    [
+      ["--value", "two"],
+      { value: { type: "enum", options: ["one"] } },
+      "Invalid value for argument: --value (two). Expected one of: one.",
+    ],
   ])("should throw error with %o (%o)", (rawArgs, definition, result) => {
     // TODO: should check for exact match
     // https://github.com/vitest-dev/vitest/discussions/6048
````

Passes on the original:

````

 ✓ test/args.test.ts (30 tests) 27ms

 Test Files  1 passed (1)
      Tests  30 passed (30)
Type Errors  no errors
   Start at  21:33:05
   Duration  800ms (transform 131ms, setup 0ms, import 272ms, tests 27ms, environment 0ms)
````

Fails on the bug:

````

 Test Files  1 failed (1)
      Tests  1 failed | 29 passed (30)
Type Errors  no errors
   Start at  21:33:07
   Duration  792ms (transform 127ms, setup 0ms, import 275ms, tests 39ms, environment 0ms)

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/args.test.ts > args > should throw error with [ '--value', 'two' ] ({ value: { type: 'enum', options: [ 'one' ] } })
AssertionError: expected [Function] to throw an error

- Expected:
null

+ Received:
undefined

 ❯ test/args.test.ts:86:8
     84|     expect(() => {
     85|       parseArgs(rawArgs, definition);
     86|     }).toThrowError(result);
       |        ^
     87|   });
     88|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/main.test.ts (35 tests) 95ms
 ✓ test/parser.test.ts (23 tests) 69ms

 Test Files  7 passed (7)
      Tests  134 passed | 1 expected fail (135)
Type Errors  no errors
   Start at  21:33:09
   Duration  1.96s (transform 2.12s, setup 0ms, import 3.42s, tests 809ms, environment 6ms)
````

### citty `src/usage.ts:61` logical (5870cd7189f6)

Commit `458f6ecea9713787031ebc27e553101ecbc35206` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that boolean argument aliases are correctly mapped to their negative variants in the usage output.

The bug:

````diff
diff --git a/src/usage.ts b/src/usage.ts
index dbb5dfb..9879762 100644
--- a/src/usage.ts
+++ b/src/usage.ts
@@ -58,7 +58,7 @@ export async function renderUsage<T extends ArgsDef = ArgsDef>(
         !negativePrefixRe.test(arg.name)
       ) {
         const negativeArgStr = [
-          ...(arg.alias || []).map((a) => `--no-${a}`),
+          ...(arg.alias && []).map((a) => `--no-${a}`),
           `--no-${arg.name}`,
         ].join(", ");
         argLines.push([
````

The test that catches it:

````diff
diff --git a/test/usage.test.ts b/test/usage.test.ts
index e071d0d..b3c6d8f 100644
--- a/test/usage.test.ts
+++ b/test/usage.test.ts
@@ -123,6 +123,28 @@ describe("usage", () => {
     expect(usage).not.toContain("--no-baz");
   });
 
+  it("renders every alias in the negative variant of a boolean", async () => {
+    const command = defineCommand({
+      meta: {
+        name: "Commander",
+        description: "A command",
+      },
+      args: {
+        foo: {
+          type: "boolean",
+          alias: ["f", "fu"],
+          default: true,
+          description: "A foo",
+          negativeDescription: "A negative foo",
+        },
+      },
+    });
+
+    const usage = await renderUsage(command);
+
+    expect(usage).toMatch(/--no-f, --no-fu, --no-foo\s+A negative foo/);
+  });
+
   it("renders positional arguments as optional when not required or with a default", async () => {
     const command = defineCommand({
       meta: {
````

Passes on the original:

````

 ✓ test/usage.test.ts (13 tests) 26ms

 Test Files  1 passed (1)
      Tests  13 passed (13)
Type Errors  no errors
   Start at  23:31:15
   Duration  1.03s (transform 256ms, setup 0ms, import 484ms, tests 26ms, environment 0ms)
````

Fails on the bug:

````
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/usage.test.ts > usage > renders every alias in the negative variant of a boolean
AssertionError: expected 'A command (Commander)\n\nUSAGE Comman…' to match /--no-f, --no-fu, --no-foo\s+A negativ…/

- Expected:
/--no-f, --no-fu, --no-foo\s+A negative foo/

+ Received:
"A command (Commander)

USAGE Commander [OPTIONS] 

OPTIONS

  -f, -fu, --foo    A foo (Default: true)
        --no-foo    A negative foo       
"

 ❯ test/usage.test.ts:145:19
    143|     const usage = await renderUsage(command);
    144|
    145|     expect(usage).toMatch(/--no-f, --no-fu, --no-foo\s+A negative foo/…
       |                   ^
    146|   });
    147|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/main.test.ts (48 tests) 79ms
 ✓ test/parser.test.ts (23 tests) 53ms

 Test Files  7 passed (7)
      Tests  154 passed | 1 expected fail (155)
Type Errors  no errors
   Start at  23:31:21
   Duration  1.89s (transform 1.90s, setup 0ms, import 2.93s, tests 661ms, environment 6ms)
````

### citty `src/_color.ts:8` boundary number (5c1ebb7f3b28)

Commit `0aa52dee18dc9569fb93b2fda8992c9aa50c912e` on `testimony/repairs`. Attempts: 2. Reviewed by google:gemini-3-flash-preview: The mutation changes the default ANSI reset code for foreground colors from 39 (default foreground) to 40 (black background), which causes colors to leak or display incorrectly in a terminal. The test correctly identifies this by verifying that any foreground color code used in the output is followed by a standard reset code (39 or 0).

The bug:

````diff
diff --git a/src/_color.ts b/src/_color.ts
index 7b1557f..5c74abd 100644
--- a/src/_color.ts
+++ b/src/_color.ts
@@ -5,7 +5,7 @@ const noColor = /* @__PURE__ */ (() => {
 })();
 
 const _c =
-  (c: number, r: number = 39) =>
+  (c: number, r: number = 40) =>
   (t: string) =>
     noColor ? t : `\u001B[${c}m${t}\u001B[${r}m`;
````

The test that catches it:

````diff
diff --git a/test/color.test.ts b/test/color.test.ts
index da902ba..3cec696 100644
--- a/test/color.test.ts
+++ b/test/color.test.ts
@@ -25,6 +25,19 @@ describe("color support", () => {
     expect(await renderFreshUsage()).toContain(ESC);
   });
 
+  it("does not leak a text color into the output after the usage", async () => {
+    const codes = (await renderFreshUsage())
+      .split(ESC)
+      .slice(1)
+      .map((chunk) => Number.parseInt(chunk));
+    const isColor = (code: number) => (code >= 30 && code <= 37) || (code >= 90 && code <= 97);
+    const isReset = (code: number) => code === 39 || code === 0;
+
+    expect(codes.some(isColor)).toBe(true);
+    // Whatever is printed next uses the terminal's default text color.
+    expect(codes.findLastIndex(isReset)).toBeGreaterThan(codes.findLastIndex(isColor));
+  });
+
   it.each([
     ["NO_COLOR", "1"],
     ["TERM", "dumb"],
````

Passes on the original:

````
 ✓ test/color.test.ts (6 tests) 411ms
     ✓ colors usage by default  383ms

 Test Files  1 passed (1)
      Tests  6 passed (6)
Type Errors  no errors
   Start at  18:14:31
   Duration  1.05s (transform 254ms, setup 0ms, import 109ms, tests 411ms, environment 0ms)
````

Fails on the bug:

````
 ❯ test/color.test.ts (6 tests | 1 failed) 392ms
     ✓ colors usage by default  351ms
     × does not leak a text color into the output after the usage 13ms
     ✓ disables colors when only NO_COLOR=1 is set 5ms
     ✓ disables colors when only TERM=dumb is set 5ms
     ✓ disables colors when only TEST=true is set 4ms
     ✓ disables colors when only CI=true is set 8ms

 Test Files  1 failed (1)
      Tests  1 failed | 5 passed (6)
Type Errors  no errors
   Start at  18:14:34
   Duration  1.05s (transform 260ms, setup 0ms, import 121ms, tests 392ms, environment 0ms)

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/color.test.ts > color support > does not leak a text color into the output after the usage
AssertionError: expected -1 to be greater than 6
 ❯ test/color.test.ts:38:42
     36|     expect(codes.some(isColor)).toBe(true);
     37|     // Whatever is printed next uses the terminal's default text color.
     38|     expect(codes.findLastIndex(isReset)).toBeGreaterThan(codes.findLas…
       |                                          ^
     39|   });
     40|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/plugin.test.ts (18 tests) 52ms
 ✓ test/main.test.ts (35 tests) 68ms

 Test Files  7 passed (7)
      Tests  115 passed | 1 expected fail (116)
Type Errors  no errors
   Start at  18:14:37
   Duration  1.99s (transform 1.62s, setup 0ms, import 2.48s, tests 784ms, environment 4ms)
````

### citty `src/_parser.ts:116` removed call (620fbe9f298b)

Commit `7455ccc91de32a82cb5b81d3afafe1f25993ba00` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly asserts that arguments following '--' are preserved as positionals, which fails when the mutation removes that functionality.

The bug:

````diff
diff --git a/src/_parser.ts b/src/_parser.ts
index 0543957..90e0da5 100644
--- a/src/_parser.ts
+++ b/src/_parser.ts
@@ -113,7 +113,7 @@ export function parseRawArgs<T = Record<string, any>>(
 
     if (arg === "--") {
       // Pass through -- and everything after
-      processedArgs.push(...args.slice(i));
+      ;
       break;
     }
````

The test that catches it:

````diff
diff --git a/test/parser.test.ts b/test/parser.test.ts
index bc920d0..25cbe3a 100644
--- a/test/parser.test.ts
+++ b/test/parser.test.ts
@@ -203,4 +203,13 @@ describe("parseRawArgs", () => {
 
     expect(parsed).toEqual({ _: [], name: "", label: "" });
   });
+
+  it("keeps everything after -- as positionals", () => {
+    const parsed = parseArgs(["--verbose", "--", "file.txt", "--name", "--no-verbose"], {
+      verbose: { type: "boolean" },
+      name: { type: "string" },
+    });
+
+    expect(parsed).toEqual({ _: ["file.txt", "--name", "--no-verbose"], verbose: true });
+  });
 });
````

Passes on the original:

````

 ✓ test/parser.test.ts (21 tests) 91ms

 Test Files  1 passed (1)
      Tests  20 passed | 1 expected fail (21)
Type Errors  no errors
   Start at  19:48:04
   Duration  1.82s (transform 405ms, setup 0ms, import 688ms, tests 91ms, environment 0ms)
````

Fails on the bug:

````
Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/parser.test.ts > parseRawArgs > keeps everything after -- as positionals
AssertionError: expected { _: [], verbose: true } to deeply equal { …(2) }

- Expected
+ Received

  {
-   "_": [
-     "file.txt",
-     "--name",
-     "--no-verbose",
-   ],
+   "_": [],
    "verbose": true,
  }

 ❯ test/parser.test.ts:213:20
    211|     });
    212|
    213|     expect(parsed).toEqual({ _: ["file.txt", "--name", "--no-verbose"]…
       |                    ^
    214|   });
    215| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/main.test.ts (35 tests) 234ms
 ✓ test/parser.test.ts (21 tests) 171ms

 Test Files  7 passed (7)
      Tests  126 passed | 1 expected fail (127)
Type Errors  no errors
   Start at  19:48:15
   Duration  4.75s (transform 5.79s, setup 0ms, import 8.95s, tests 1.75s, environment 8ms)
````

### citty `src/usage.ts:30` boundary number (72edef1dfbe9)

Commit `66764b4e314ab5d234a1ebac87f0ca26ed4c1299` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that the fallback command name uses `process.argv[1]` (the script path) rather than `process.argv[2]` when a command has no explicit name.

The bug:

````diff
diff --git a/src/usage.ts b/src/usage.ts
index dbb5dfb..b25a0ea 100644
--- a/src/usage.ts
+++ b/src/usage.ts
@@ -27,7 +27,7 @@ export async function renderUsage<T extends ArgsDef = ArgsDef>(
   const parentMeta = await resolveValue(parent?.meta || {});
 
   const commandName =
-    `${parentMeta.name ? `${parentMeta.name} ` : ""}` + (cmdMeta.name || process.argv[1]);
+    `${parentMeta.name ? `${parentMeta.name} ` : ""}` + (cmdMeta.name || process.argv[2]);
 
   const argLines: string[][] = [];
   const posLines: string[][] = [];
````

The test that catches it:

````diff
diff --git a/test/usage.test.ts b/test/usage.test.ts
index ef2ce60..f2dddb3 100644
--- a/test/usage.test.ts
+++ b/test/usage.test.ts
@@ -304,6 +304,25 @@ describe("usage", () => {
       Use parent-command child-command <command> --help for more information about a command."
     `);
   });
+
+  it("falls back to the script path when the command has no name", async () => {
+    const command = defineCommand({
+      meta: {
+        description: "A command",
+      },
+    });
+    const originalArgv = process.argv;
+    process.argv = ["node", "my-cli", "first-argument"];
+
+    try {
+      const usage = await renderUsage(command);
+
+      expect(usage).toContain("A command (my-cli)");
+      expect(usage).toContain("USAGE my-cli");
+    } finally {
+      process.argv = originalArgv;
+    }
+  });
 });
 
 describe("showUsage", () => {
````

Passes on the original:

````

 ✓ test/usage.test.ts (10 tests) 12ms

 Test Files  1 passed (1)
      Tests  10 passed (10)
Type Errors  no errors
   Start at  23:14:05
   Duration  407ms (transform 76ms, setup 0ms, import 241ms, tests 12ms, environment 0ms)
````

Fails on the bug:

````
Type Errors  no errors
   Start at  23:14:06
   Duration  451ms (transform 75ms, setup 0ms, import 278ms, tests 15ms, environment 0ms)

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/usage.test.ts > usage > falls back to the script path when the command has no name
AssertionError: expected 'A command (first-argument)\n\nUSAGE f…' to contain 'A command (my-cli)'

- Expected
+ Received

- A command (my-cli)
+ A command (first-argument)
+
+ USAGE first-argument 
+

 ❯ test/usage.test.ts:320:21
    318|       const usage = await renderUsage(command);
    319|
    320|       expect(usage).toContain("A command (my-cli)");
       |                     ^
    321|       expect(usage).toContain("USAGE my-cli");
    322|     } finally {

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/parser.test.ts (23 tests) 29ms
 ✓ test/main.test.ts (48 tests) 44ms

 Test Files  7 passed (7)
      Tests  151 passed | 1 expected fail (152)
Type Errors  no errors
   Start at  23:14:07
   Duration  479ms (transform 314ms, setup 0ms, import 968ms, tests 333ms, environment 1ms)
````

### citty `src/command.ts:62` arithmetic (765815d4b43c)

Commit `4df0169a321823bb5571d43b849e6f0dea6cc938` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly asserts that only arguments after the subcommand name are passed to the subcommand, catching the slicing index mutation.

The bug:

````diff
diff --git a/src/command.ts b/src/command.ts
index e0c7316..d926622 100644
--- a/src/command.ts
+++ b/src/command.ts
@@ -59,7 +59,7 @@ export async function runCommand<T extends ArgsDef = ArgsDef>(
           throw new CLIError(`Unknown command ${cyan(explicitName)}`, "E_UNKNOWN_COMMAND");
         }
         await runCommand(subCommand, {
-          rawArgs: opts.rawArgs.slice(subCommandArgIndex + 1),
+          rawArgs: opts.rawArgs.slice(subCommandArgIndex - 1),
         });
       } else {
         // No explicit sub command — check for default
````

The test that catches it:

````diff
diff --git a/test/main.test.ts b/test/main.test.ts
index beb3c5c..fa0417b 100644
--- a/test/main.test.ts
+++ b/test/main.test.ts
@@ -371,6 +371,34 @@ describe("sub command with parent args", () => {
 
     expect(runMock).toHaveBeenCalledOnce();
   });
+
+  it("passes only the arguments after the subcommand name to the subcommand", async () => {
+    const runMock = vi.fn();
+
+    const command = defineCommand({
+      args: {
+        name: { type: "string" },
+      },
+      subCommands: {
+        copy: {
+          args: {
+            from: { type: "positional" },
+            to: { type: "positional" },
+          },
+          run: async ({ args, rawArgs }) => {
+            runMock(args.from, args.to, rawArgs);
+          },
+        },
+      },
+    });
+
+    await commandModule.runCommand(command, {
+      rawArgs: ["--name", "Citty", "copy", "src", "dist"],
+    });
+
+    expect(runMock).toHaveBeenCalledOnce();
+    expect(runMock).toHaveBeenCalledWith("src", "dist", ["src", "dist"]);
+  });
 });
 
 describe("empty sub commands", () => {
````

Passes on the original:

````

 ✓ test/main.test.ts (37 tests) 53ms

 Test Files  1 passed (1)
      Tests  37 passed (37)
Type Errors  no errors
   Start at  21:51:16
   Duration  1.06s (transform 254ms, setup 0ms, import 505ms, tests 53ms, environment 0ms)
````

Fails on the bug:

````

Received:

  1st vi.fn() call:

  [
-   "src",
-   "dist",
+   "Citty",
+   "copy",
    [
+     "Citty",
+     "copy",
      "src",
      "dist",
    ],
  ]


Number of calls: 1

 ❯ test/main.test.ts:400:21
    398|
    399|     expect(runMock).toHaveBeenCalledOnce();
    400|     expect(runMock).toHaveBeenCalledWith("src", "dist", ["src", "dist"…
       |                     ^
    401|   });
    402| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/main.test.ts (37 tests) 85ms
 ✓ test/parser.test.ts (23 tests) 67ms

 Test Files  7 passed (7)
      Tests  136 passed | 1 expected fail (137)
Type Errors  no errors
   Start at  21:51:22
   Duration  1.91s (transform 1.75s, setup 0ms, import 2.89s, tests 624ms, environment 4ms)
````

### citty `src/command.ts:121` boundary number (794727a5b41a)

Commit `8c7803e0355ffb42281c5f329cf445e0d1af5699` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly asserts that the exact error thrown during cleanup is rethrown when there is only one cleanup error, catching the mutation that incorrectly attempts to access `cleanupErrors[1]`.

The bug:

````diff
diff --git a/src/command.ts b/src/command.ts
index e0c7316..d23178e 100644
--- a/src/command.ts
+++ b/src/command.ts
@@ -118,7 +118,7 @@ export async function runCommand<T extends ArgsDef = ArgsDef>(
     throw runError;
   }
   if (cleanupErrors.length === 1) {
-    throw cleanupErrors[0];
+    throw cleanupErrors[1];
   }
   if (cleanupErrors.length > 1) {
     throw new Error("Multiple cleanup errors", { cause: cleanupErrors });
````

The test that catches it:

````diff
diff --git a/test/plugin.test.ts b/test/plugin.test.ts
index 30f3049..cbb3027 100644
--- a/test/plugin.test.ts
+++ b/test/plugin.test.ts
@@ -268,6 +268,19 @@ describe("plugin hooks in commands", () => {
     expect(pluginCleanup).toHaveBeenCalledOnce();
   });
 
+  it("rejects with the original error when a single cleanup fails", async () => {
+    const error = new Error("cleanup-boom");
+    const cmd = defineCommand({
+      run() {},
+      cleanup() {
+        throw error;
+      },
+    });
+
+    // `rejects.toThrow(message)` also passes for an `undefined` rejection, so check identity
+    await expect(runCommand(cmd, { rawArgs: [] })).rejects.toBe(error);
+  });
+
   it("runs multiple plugins in order, cleanup in reverse", async () => {
     const order: string[] = [];
````

Passes on the original:

````

 ✓ test/plugin.test.ts (20 tests) 10ms

 Test Files  1 passed (1)
      Tests  20 passed (20)
Type Errors  no errors
   Start at  22:06:28
   Duration  465ms (transform 81ms, setup 0ms, import 268ms, tests 10ms, environment 0ms)
````

Fails on the bug:

````
      Tests  1 failed | 19 passed (20)
Type Errors  no errors
   Start at  22:06:30
   Duration  463ms (transform 76ms, setup 0ms, import 276ms, tests 15ms, environment 0ms)

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/plugin.test.ts > plugin hooks in commands > rejects with the original error when a single cleanup fails
AssertionError: expected undefined to be Error: cleanup-boom // Object.is equality

- Expected:
Error {
  "message": "cleanup-boom",
}

+ Received:
undefined

 ❯ test/plugin.test.ts:281:51
    279|
    280|     // `rejects.toThrow(message)` also passes for an `undefined` rejec…
    281|     await expect(runCommand(cmd, { rawArgs: [] })).rejects.toBe(error);
       |                                                   ^
    282|   });
    283|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/main.test.ts (39 tests) 26ms
 ✓ test/parser.test.ts (23 tests) 24ms

 Test Files  7 passed (7)
      Tests  140 passed | 1 expected fail (141)
Type Errors  no errors
   Start at  22:06:31
   Duration  507ms (transform 335ms, setup 0ms, import 962ms, tests 241ms, environment 1ms)
````

### citty `src/args.ts:78` comparison (7ab64b66473a)

Commit `e31256d9063a5da486ae4fd22a80343ded02f2c1` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that enum arguments with zero or omitted options accept arbitrary values without throwing an error, which fails under the mutated `>= 0` condition.

The bug:

````diff
diff --git a/src/args.ts b/src/args.ts
index 6fe9499..a42833b 100644
--- a/src/args.ts
+++ b/src/args.ts
@@ -75,7 +75,7 @@ export function parseArgs<T extends ArgsDef = ArgsDef>(
     } else if (arg.type === "enum") {
       const argument = parsedArgsProxy[arg.name];
       const options = arg.options || [];
-      if (argument !== undefined && options.length > 0 && !options.includes(argument)) {
+      if (argument !== undefined && options.length >= 0 && !options.includes(argument)) {
         throw new CLIError(
           `Invalid value for argument: ${cyan(`--${arg.name}`)} (${cyan(argument)}). Expected one of: ${options.map((o) => cyan(o)).join(", ")}.`,
           "EARG",
````

The test that catches it:

````diff
diff --git a/test/args.test.ts b/test/args.test.ts
index 5597a2e..8c71d90 100644
--- a/test/args.test.ts
+++ b/test/args.test.ts
@@ -168,4 +168,15 @@ describe("args", () => {
     expect(parsed.nightly).toBe("");
     expect(typeof parsed.nightly).toBe("string");
   });
+
+  it.each([
+    ["empty", { type: "enum", options: [] }],
+    ["omitted", { type: "enum" }],
+  ] as [string, ArgsDef[string]][])(
+    "should accept any value for enum arg with %s options",
+    (_label, value) => {
+      const parsed = parseArgs(["--value", "anything"], { value });
+      expect(parsed.value).toBe("anything");
+    },
+  );
 });
````

Passes on the original:

````

 ✓ test/args.test.ts (29 tests) 11ms

 Test Files  1 passed (1)
      Tests  29 passed (29)
Type Errors  no errors
   Start at  21:31:26
   Duration  397ms (transform 52ms, setup 0ms, import 171ms, tests 11ms, environment 0ms)
````

Fails on the bug:

````
     ✓ should coerce --flag=false to false even with default true 0ms
     ✓ should not consume the next positional as the value of a long boolean alias 0ms
     ✓ should return empty string for string arg without value 0ms
     × should accept any value for enum arg with empty options 6ms
     × should accept any value for enum arg with omitted options 1ms

 Test Files  1 failed (1)
      Tests  2 failed | 27 passed (29)
Type Errors  no errors
   Start at  21:31:28
   Duration  723ms (transform 180ms, setup 0ms, import 326ms, tests 34ms, environment 0ms)

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/args.test.ts > args > should accept any value for enum arg with empty options
 FAIL  test/args.test.ts > args > should accept any value for enum arg with omitted options
CLIError: Invalid value for argument: --value (anything). Expected one of: .
 ❯ parseArgs src/args.ts:79:15
     77|       const options = arg.options || [];
     78|       if (argument !== undefined && options.length >= 0 && !options.in…
     79|         throw new CLIError(
       |               ^
     80|           `Invalid value for argument: ${cyan(`--${arg.name}`)} (${cya…
     81|           "EARG",
 ❯ test/args.test.ts:178:22

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯
````

Full suite on the original:

````
 ✓ test/main.test.ts (35 tests) 29ms
 ✓ test/parser.test.ts (23 tests) 27ms

 Test Files  7 passed (7)
      Tests  133 passed | 1 expected fail (134)
Type Errors  no errors
   Start at  21:31:30
   Duration  1.35s (transform 579ms, setup 0ms, import 1.36s, tests 249ms, environment 1ms)
````

### citty `src/_color.ts:4` logical (7d080bb46096)

Commit `7fbc174bccf4b2523e72d95ec5178780c4c160fe` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3-flash-preview: The test correctly identifies the logic regression where colors were previously disabled if either TEST or CI were set, but the mutation requires both.

The bug:

````diff
diff --git a/src/_color.ts b/src/_color.ts
index 7b1557f..2432ffc 100644
--- a/src/_color.ts
+++ b/src/_color.ts
@@ -1,7 +1,7 @@
 // Colors support for terminal output
 const noColor = /* @__PURE__ */ (() => {
   const env = globalThis.process?.env ?? {};
-  return env.NO_COLOR === "1" || env.TERM === "dumb" || env.TEST || env.CI;
+  return env.NO_COLOR === "1" || env.TERM === "dumb" || env.TEST && env.CI;
 })();
 
 const _c =
````

The test that catches it:

````diff
diff --git a/test/color.test.ts b/test/color.test.ts
new file mode 100644
index 0000000..da902ba
--- /dev/null
+++ b/test/color.test.ts
@@ -0,0 +1,37 @@
+import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
+
+const ESC = "\u001B[";
+
+// Color support is detected once at import time, so load a fresh copy per test.
+async function renderFreshUsage() {
+  vi.resetModules();
+  const { defineCommand, renderUsage } = await import("../src/index.ts");
+  return renderUsage(defineCommand({ meta: { name: "cli", description: "A command" } }));
+}
+
+describe("color support", () => {
+  beforeEach(() => {
+    for (const name of ["NO_COLOR", "TERM", "TEST", "CI"]) {
+      vi.stubEnv(name, undefined);
+    }
+  });
+
+  afterEach(() => {
+    vi.unstubAllEnvs();
+    vi.resetModules();
+  });
+
+  it("colors usage by default", async () => {
+    expect(await renderFreshUsage()).toContain(ESC);
+  });
+
+  it.each([
+    ["NO_COLOR", "1"],
+    ["TERM", "dumb"],
+    ["TEST", "true"],
+    ["CI", "true"],
+  ])("disables colors when only %s=%s is set", async (name, value) => {
+    vi.stubEnv(name, value);
+    expect(await renderFreshUsage()).not.toContain(ESC);
+  });
+});
````

Passes on the original:

````
 ✓ test/color.test.ts (5 tests) 378ms
     ✓ colors usage by default  360ms

 Test Files  1 passed (1)
      Tests  5 passed (5)
Type Errors  no errors
   Start at  17:59:26
   Duration  1.03s (transform 208ms, setup 0ms, import 94ms, tests 378ms, environment 0ms)
````

Fails on the bug:

````
   Start at  17:59:29
   Duration  1.02s (transform 233ms, setup 0ms, import 96ms, tests 377ms, environment 0ms)

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/color.test.ts > color support > disables colors when only TEST=true is set
 FAIL  test/color.test.ts > color support > disables colors when only CI=true is set
AssertionError: expected '\u001b[90mA command (cli)\u001b[39m\n…' not to contain '\u001b['

- Expected
+ Received

- [
+ A command (cli)
+
+ USAGE cli 
+

 ❯ test/color.test.ts:35:42
     33|   ])("disables colors when only %s=%s is set", async (name, value) => {
     34|     vi.stubEnv(name, value);
     35|     expect(await renderFreshUsage()).not.toContain(ESC);
       |                                          ^
     36|   });
     37| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯
````

Full suite on the original:

````
 ✓ test/plugin.test.ts (18 tests) 15ms
 ✓ test/main.test.ts (35 tests) 18ms

 Test Files  7 passed (7)
      Tests  114 passed | 1 expected fail (115)
Type Errors  no errors
   Start at  17:59:31
   Duration  457ms (transform 264ms, setup 0ms, import 754ms, tests 207ms, environment 1ms)
````

### citty `src/args.ts:40` logical (83ddee0b35b3)

Commit `f87a93b72f8bd6e66a48e7a584aafb64b47fced0` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly checks that explicitly defined aliases are preserved alongside automatically generated camelCase/kebab-case aliases when parsing arguments.

The bug:

````diff
diff --git a/src/args.ts b/src/args.ts
index 6fe9499..1028195 100644
--- a/src/args.ts
+++ b/src/args.ts
@@ -37,7 +37,7 @@ export function parseArgs<T extends ArgsDef = ArgsDef>(
     const camelName = camelCase(arg.name);
     const kebabName = kebabCase(arg.name);
     if (camelName !== arg.name || kebabName !== arg.name) {
-      const existingAliases = toArray(parseOptions.alias[arg.name] || []);
+      const existingAliases = toArray(parseOptions.alias[arg.name] && []);
       if (camelName !== arg.name && !existingAliases.includes(camelName)) {
         existingAliases.push(camelName);
       }
````

The test that catches it:

````diff
diff --git a/test/args.test.ts b/test/args.test.ts
index 71ed1c0..7b8090c 100644
--- a/test/args.test.ts
+++ b/test/args.test.ts
@@ -105,6 +105,23 @@ describe("args", () => {
     expect(parsed._).toEqual([]);
   });
 
+  it.each(["userName", "user-name"])(
+    "should keep explicit aliases for multi-word arg %s",
+    (name) => {
+      const parsed = parseArgs(["-u", "Jane"], {
+        [name]: { type: "string", alias: ["u", "login"] },
+      });
+
+      expect(parsed).toEqual({
+        _: [],
+        userName: "Jane",
+        "user-name": "Jane",
+        u: "Jane",
+        login: "Jane",
+      });
+    },
+  );
+
   it("should coerce --flag=true to boolean true for boolean args", () => {
     const parsed = parseArgs(["--force=true"], { force: { type: "boolean" } });
     expect(parsed.force).toBe(true);
````

Passes on the original:

````

 ✓ test/args.test.ts (26 tests) 28ms

 Test Files  1 passed (1)
      Tests  26 passed (26)
Type Errors  no errors
   Start at  21:07:06
   Duration  793ms (transform 129ms, setup 0ms, import 274ms, tests 28ms, environment 0ms)
````

Fails on the bug:

````
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/args.test.ts > args > should keep explicit aliases for multi-word arg userName
 FAIL  test/args.test.ts > args > should keep explicit aliases for multi-word arg user-name
AssertionError: expected { _: [ 'Jane' ], u: true } to deeply equal { _: [], userName: 'Jane', …(3) }

- Expected
+ Received

  {
-   "_": [],
-   "login": "Jane",
-   "u": "Jane",
-   "user-name": "Jane",
-   "userName": "Jane",
+   "_": [
+     "Jane",
+   ],
+   "u": true,
  }

 ❯ test/args.test.ts:115:22
    113|       });
    114|
    115|       expect(parsed).toEqual({
       |                      ^
    116|         _: [],
    117|         userName: "Jane",

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯
````

Full suite on the original:

````
 ✓ test/main.test.ts (35 tests) 28ms
 ✓ test/parser.test.ts (23 tests) 28ms

 Test Files  7 passed (7)
      Tests  130 passed | 1 expected fail (131)
Type Errors  no errors
   Start at  21:07:10
   Duration  609ms (transform 463ms, setup 0ms, import 1.24s, tests 272ms, environment 1ms)
````

### citty `src/main.ts:21` removed call (856e4735b1e3)

Commit `75b8d6cd8d5cdbd40b4cec721b82bfaee11b64de` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly asserts that `process.exit(0)` is called when displaying help information, which fails on the mutation where `process.exit(0)` was removed.

The bug:

````diff
diff --git a/src/main.ts b/src/main.ts
index e36a971..f18a495 100644
--- a/src/main.ts
+++ b/src/main.ts
@@ -18,7 +18,7 @@ export async function runMain<T extends ArgsDef = ArgsDef>(
     const builtinFlags = await _resolveBuiltinFlags(cmd);
     if (builtinFlags.help.length > 0 && rawArgs.some((arg) => builtinFlags.help.includes(arg))) {
       await showUsage(...(await resolveSubCommand(cmd, rawArgs)));
-      process.exit(0);
+      ;
     } else if (rawArgs.length === 1 && builtinFlags.version.includes(rawArgs[0]!)) {
       const meta = typeof cmd.meta === "function" ? await cmd.meta() : await cmd.meta;
       if (!meta?.version) {
````

The test that catches it:

````diff
diff --git a/test/main.test.ts b/test/main.test.ts
index 1b47457..3ef28d1 100644
--- a/test/main.test.ts
+++ b/test/main.test.ts
@@ -82,6 +82,18 @@ describe("runMain", () => {
     expect(consoleMock).toHaveBeenCalledWith("Custom usage");
   });
 
+  it.each([["--help"], ["-h"]])("exits with code 0 after showing usage with `%s`", async (flag) => {
+    const exitMock = vi.spyOn(process, "exit").mockImplementation(() => 0 as never);
+    exitMock.mockClear();
+    const usageMock = vi.fn(async () => {});
+
+    await runMain(defineCommand({}), { rawArgs: [flag], showUsage: usageMock });
+
+    expect(usageMock).toHaveBeenCalledOnce();
+    expect(exitMock).toHaveBeenCalledExactlyOnceWith(0);
+    expect(usageMock).toHaveBeenCalledBefore(exitMock);
+  });
+
   it("runs the command", async () => {
     const mockRunCommand = vi.spyOn(commandModule, "runCommand");
````

Passes on the original:

````

 ✓ test/main.test.ts (46 tests) 18ms

 Test Files  1 passed (1)
      Tests  46 passed (46)
Type Errors  no errors
   Start at  22:29:53
   Duration  499ms (transform 91ms, setup 0ms, import 312ms, tests 18ms, environment 0ms)
````

Fails on the bug:

````
     ✓ still supports --version when -v is taken by user args 0ms
     ✓ disables builtin version when user defines --version arg 0ms
     ✓ creates and returns a function 0ms

 Test Files  1 failed (1)
      Tests  2 failed | 44 passed (46)
Type Errors  no errors
   Start at  22:29:54
   Duration  551ms (transform 109ms, setup 0ms, import 344ms, tests 25ms, environment 0ms)

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/main.test.ts > runMain > exits with code 0 after showing usage with `--help`
 FAIL  test/main.test.ts > runMain > exits with code 0 after showing usage with `-h`
AssertionError: expected "Mock" to be called once with arguments: [ +0 ]

Number of calls: 0

 ❯ test/main.test.ts:93:22
     91|
     92|     expect(usageMock).toHaveBeenCalledOnce();
     93|     expect(exitMock).toHaveBeenCalledExactlyOnceWith(0);
       |                      ^
     94|     expect(usageMock).toHaveBeenCalledBefore(exitMock);
     95|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯
````

Full suite on the original:

````
 ✓ test/main.test.ts (46 tests) 29ms
 ✓ test/parser.test.ts (23 tests) 22ms

 Test Files  7 passed (7)
      Tests  147 passed | 1 expected fail (148)
Type Errors  no errors
   Start at  22:29:56
   Duration  518ms (transform 293ms, setup 0ms, import 1.03s, tests 237ms, environment 1ms)
````

### citty `src/_color.ts:21` boundary number (86ef3caae54d)

Commit `f780d0cba9175886e2b2b9aabfe98f6f6ad812bf` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test directly checks that the gray color utility outputs the correct ANSI escape code (90) instead of the mutated one (91).

The bug:

````diff
diff --git a/src/_color.ts b/src/_color.ts
index 7b1557f..b2f5267 100644
--- a/src/_color.ts
+++ b/src/_color.ts
@@ -18,5 +18,5 @@ export const yellow: ColorType = /* @__PURE__ */ _c(33);
 export const blue: ColorType = /* @__PURE__ */ _c(34);
 export const magenta: ColorType = /* @__PURE__ */ _c(35);
 export const cyan: ColorType = /* @__PURE__ */ _c(36);
-export const gray: ColorType = /* @__PURE__ */ _c(90);
+export const gray: ColorType = /* @__PURE__ */ _c(91);
 export const underline: ColorType = /* @__PURE__ */ _c(4, 24);
````

The test that catches it:

````diff
diff --git a/test/color.test.ts b/test/color.test.ts
index afad285..f15ba96 100644
--- a/test/color.test.ts
+++ b/test/color.test.ts
@@ -60,6 +60,16 @@ describe("color support", () => {
     expect(codes.at(-1)).toBe(36); // cyan
   });
 
+  it("renders the command description in gray", async () => {
+    const [beforeDescription] = (await renderFreshUsage()).split("A command");
+    const codes = beforeDescription!
+      .split(ESC)
+      .slice(1)
+      .map((chunk) => Number.parseInt(chunk));
+
+    expect(codes.at(-1)).toBe(90); // gray
+  });
+
   it("does not leak bold into the output after the usage", async () => {
     const codes = (await renderFreshUsage())
       .split(ESC)
````

Passes on the original:

````

 ✓ test/color.test.ts (10 tests) 290ms

 Test Files  1 passed (1)
      Tests  10 passed (10)
Type Errors  no errors
   Start at  18:34:49
   Duration  544ms (transform 92ms, setup 0ms, import 67ms, tests 290ms, environment 0ms)
````

Fails on the bug:

````

 Test Files  1 failed (1)
      Tests  1 failed | 9 passed (10)
Type Errors  no errors
   Start at  18:34:51
   Duration  587ms (transform 106ms, setup 0ms, import 83ms, tests 287ms, environment 0ms)

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/color.test.ts > color support > renders the command description in gray
AssertionError: expected 91 to be 90 // Object.is equality

- Expected
+ Received

- 90
+ 91

 ❯ test/color.test.ts:70:26
     68|       .map((chunk) => Number.parseInt(chunk));
     69|
     70|     expect(codes.at(-1)).toBe(90); // gray
       |                          ^
     71|   });
     72|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/plugin.test.ts (18 tests) 16ms
 ✓ test/main.test.ts (35 tests) 21ms

 Test Files  7 passed (7)
      Tests  119 passed | 1 expected fail (120)
Type Errors  no errors
   Start at  18:34:52
   Duration  481ms (transform 285ms, setup 0ms, import 863ms, tests 236ms, environment 1ms)
````

### citty `src/usage.ts:14` removed call (90fc52a4d54e)

Commit `4d3b57366f30e236c53c72c1844286db74d3bb8a` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that `showUsage` logs errors encountered during usage rendering to `console.error`, which the mutation removes.

The bug:

````diff
diff --git a/src/usage.ts b/src/usage.ts
index dbb5dfb..8ffe4ec 100644
--- a/src/usage.ts
+++ b/src/usage.ts
@@ -11,7 +11,7 @@ export async function showUsage<T extends ArgsDef = ArgsDef>(
   try {
     console.log((await renderUsage(cmd, parent)) + "\n");
   } catch (error) {
-    console.error(error);
+    ;
   }
 }
````

The test that catches it:

````diff
diff --git a/test/usage.test.ts b/test/usage.test.ts
index ae38570..ef2ce60 100644
--- a/test/usage.test.ts
+++ b/test/usage.test.ts
@@ -1,6 +1,6 @@
-import { expect, it, describe } from "vitest";
+import { expect, it, describe, vi } from "vitest";
 import { renderUsage } from "../src/usage.ts";
-import { defineCommand } from "../src/index.ts";
+import { defineCommand, showUsage } from "../src/index.ts";
 
 describe("usage", () => {
   it("renders arguments", async () => {
@@ -305,3 +305,21 @@ describe("usage", () => {
     `);
   });
 });
+
+describe("showUsage", () => {
+  it("reports the error when the usage cannot be rendered", async () => {
+    const consoleErrorMock = vi.spyOn(console, "error").mockImplementation(() => undefined);
+    const error = new Error("Failed to load meta");
+    const command = defineCommand({
+      meta: () => Promise.reject(error),
+    });
+
+    try {
+      await showUsage(command);
+
+      expect(consoleErrorMock).toHaveBeenCalledExactlyOnceWith(error);
+    } finally {
+      consoleErrorMock.mockRestore();
+    }
+  });
+});
````

Passes on the original:

````

 ✓ test/usage.test.ts (9 tests) 12ms

 Test Files  1 passed (1)
      Tests  9 passed (9)
Type Errors  no errors
   Start at  23:10:06
   Duration  400ms (transform 73ms, setup 0ms, import 231ms, tests 12ms, environment 0ms)
````

Fails on the bug:

````
     ✓ renders both arguments and subcommands 0ms
     ✓ does not render hidden subcommands 0ms
     ✓ uses parents meta to explain how to run sub commands 0ms
     × reports the error when the usage cannot be rendered 2ms

 Test Files  1 failed (1)
      Tests  1 failed | 8 passed (9)
Type Errors  no errors
   Start at  23:10:07
   Duration  434ms (transform 69ms, setup 0ms, import 259ms, tests 11ms, environment 0ms)

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/usage.test.ts > showUsage > reports the error when the usage cannot be rendered
AssertionError: expected "error" to be called once with arguments: [ Error: Failed to load meta ]

Number of calls: 0

 ❯ test/usage.test.ts:320:32
    318|       await showUsage(command);
    319|
    320|       expect(consoleErrorMock).toHaveBeenCalledExactlyOnceWith(error);
       |                                ^
    321|     } finally {
    322|       consoleErrorMock.mockRestore();

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/main.test.ts (48 tests) 29ms
 ✓ test/parser.test.ts (23 tests) 24ms

 Test Files  7 passed (7)
      Tests  150 passed | 1 expected fail (151)
Type Errors  no errors
   Start at  23:10:08
   Duration  465ms (transform 315ms, setup 0ms, import 930ms, tests 244ms, environment 1ms)
````

### citty `src/main.ts:15` boundary number (94b722b993d8)

Commit `d75fe11fec0878e85e55483daf7b5671db7347ad` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly checks that arguments are sliced from index 2 rather than 3 when using `process.argv`, matching the intended CLI behavior.

The bug:

````diff
diff --git a/src/main.ts b/src/main.ts
index e36a971..8d7644b 100644
--- a/src/main.ts
+++ b/src/main.ts
@@ -12,7 +12,7 @@ export async function runMain<T extends ArgsDef = ArgsDef>(
   cmd: CommandDef<T>,
   opts: RunMainOptions = {},
 ) {
-  const rawArgs = opts.rawArgs || process.argv.slice(2);
+  const rawArgs = opts.rawArgs || process.argv.slice(3);
   const showUsage = opts.showUsage || _showUsage;
   try {
     const builtinFlags = await _resolveBuiltinFlags(cmd);
````

The test that catches it:

````diff
diff --git a/test/main.test.ts b/test/main.test.ts
index c057a1e..1b47457 100644
--- a/test/main.test.ts
+++ b/test/main.test.ts
@@ -103,6 +103,26 @@ describe("runMain", () => {
 
     expect(mockRunCommand).toHaveBeenCalledWith(command, { rawArgs });
   });
+
+  it("reads all user arguments from `process.argv` when `rawArgs` is not provided", async () => {
+    const runMock = vi.fn();
+    const originalArgv = process.argv;
+
+    const command = defineCommand({
+      run: ({ rawArgs }) => {
+        runMock(rawArgs);
+      },
+    });
+
+    process.argv = ["node", "cli.mjs", "foo", "bar"];
+    try {
+      await runMain(command);
+    } finally {
+      process.argv = originalArgv;
+    }
+
+    expect(runMock).toHaveBeenCalledExactlyOnceWith(["foo", "bar"]);
+  });
 });
 
 describe("sub command", () => {
````

Passes on the original:

````

 ✓ test/main.test.ts (44 tests) 79ms

 Test Files  1 passed (1)
      Tests  44 passed (44)
Type Errors  no errors
   Start at  22:25:44
   Duration  1.20s (transform 326ms, setup 0ms, import 626ms, tests 79ms, environment 0ms)
````

Fails on the bug:

````
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/main.test.ts > runMain > reads all user arguments from `process.argv` when `rawArgs` is not provided
AssertionError: expected "vi.fn()" to be called once with arguments: [ [ 'foo', 'bar' ] ]

Received:

  1st vi.fn() call:

  [
    [
-     "foo",
      "bar",
    ],
  ]


Number of calls: 1

 ❯ test/main.test.ts:124:21
    122|     }
    123|
    124|     expect(runMock).toHaveBeenCalledExactlyOnceWith(["foo", "bar"]);
       |                     ^
    125|   });
    126| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/main.test.ts (44 tests) 94ms
 ✓ test/parser.test.ts (23 tests) 68ms

 Test Files  7 passed (7)
      Tests  145 passed | 1 expected fail (146)
Type Errors  no errors
   Start at  22:25:49
   Duration  1.78s (transform 1.60s, setup 0ms, import 2.83s, tests 731ms, environment 5ms)
````

### citty `src/command.ts:104` removed call (987b1ad99a75)

Commit `33566d7a95e762cc62c600b03dc41643162fafa5` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly checks that errors thrown during command cleanup are properly rethrown rather than silently swallowed.

The bug:

````diff
diff --git a/src/command.ts b/src/command.ts
index e0c7316..0c50a56 100644
--- a/src/command.ts
+++ b/src/command.ts
@@ -101,7 +101,7 @@ export async function runCommand<T extends ArgsDef = ArgsDef>(
     try {
       await cmd.cleanup(context);
     } catch (error) {
-      cleanupErrors.push(error);
+      ;
     }
   }
   // Plugin cleanup hooks (reverse order)
````

The test that catches it:

````diff
diff --git a/test/plugin.test.ts b/test/plugin.test.ts
index 1754796..30f3049 100644
--- a/test/plugin.test.ts
+++ b/test/plugin.test.ts
@@ -254,6 +254,20 @@ describe("plugin hooks in commands", () => {
     expect((err.cause as Error[])[1]!.message).toBe("error-1");
   });
 
+  it("rejects with the command cleanup error after running plugin cleanups", async () => {
+    const pluginCleanup = vi.fn();
+    const cmd = defineCommand({
+      plugins: [defineCittyPlugin({ name: "test", cleanup: pluginCleanup })],
+      run() {},
+      cleanup() {
+        throw new Error("cmd-cleanup-boom");
+      },
+    });
+
+    await expect(runCommand(cmd, { rawArgs: [] })).rejects.toThrow("cmd-cleanup-boom");
+    expect(pluginCleanup).toHaveBeenCalledOnce();
+  });
+
   it("runs multiple plugins in order, cleanup in reverse", async () => {
     const order: string[] = [];
````

Passes on the original:

````

 ✓ test/plugin.test.ts (19 tests) 33ms

 Test Files  1 passed (1)
      Tests  19 passed (19)
Type Errors  no errors
   Start at  22:01:45
   Duration  1.18s (transform 378ms, setup 0ms, import 610ms, tests 33ms, environment 0ms)
````

Fails on the bug:

````
Type Errors  no errors
   Start at  22:01:48
   Duration  1.13s (transform 282ms, setup 0ms, import 541ms, tests 46ms, environment 0ms)

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/plugin.test.ts > plugin hooks in commands > rejects with the command cleanup error after running plugin cleanups
AssertionError: promise resolved "{ result: undefined }" instead of rejecting

- Expected
+ Received

- Error {
-   "message": "rejected promise",
+ {
+   "result": undefined,
  }

 ❯ test/plugin.test.ts:267:51
    265|     });
    266|
    267|     await expect(runCommand(cmd, { rawArgs: [] })).rejects.toThrow("cm…
       |                                                   ^
    268|     expect(pluginCleanup).toHaveBeenCalledOnce();
    269|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/main.test.ts (39 tests) 87ms
 ✓ test/parser.test.ts (23 tests) 59ms

 Test Files  7 passed (7)
      Tests  139 passed | 1 expected fail (140)
Type Errors  no errors
   Start at  22:01:50
   Duration  1.82s (transform 1.66s, setup 0ms, import 2.73s, tests 773ms, environment 4ms)
````

### citty `src/usage.ts:97` logical (988a05e7c235)

Commit `bb5e0c09fb517b6392bcfa0c38e10551dd93d53d` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that command version resolution falls back to parent version or uses its own version independently, exposing the logical mutation of `||` to `&&`.

The bug:

````diff
diff --git a/src/usage.ts b/src/usage.ts
index dbb5dfb..4717b42 100644
--- a/src/usage.ts
+++ b/src/usage.ts
@@ -94,7 +94,7 @@ export async function renderUsage<T extends ArgsDef = ArgsDef>(
 
   const usageLines: (string | undefined)[] = [];
 
-  const version = cmdMeta.version || parentMeta.version;
+  const version = cmdMeta.version && parentMeta.version;
 
   usageLines.push(
     colors.gray(`${cmdMeta.description} (${commandName + (version ? ` v${version}` : "")})`),
````

The test that catches it:

````diff
diff --git a/test/usage.test.ts b/test/usage.test.ts
index b3c6d8f..3e669fe 100644
--- a/test/usage.test.ts
+++ b/test/usage.test.ts
@@ -385,6 +385,22 @@ describe("usage", () => {
     `);
   });
 
+  it("renders the command version and falls back to the parent version", async () => {
+    const versioned = defineCommand({
+      meta: { name: "child", version: "2.0.0", description: "A child" },
+    });
+    const unversioned = defineCommand({
+      meta: { name: "child", description: "A child" },
+    });
+    const parent = defineCommand({
+      meta: { name: "parent", version: "1.0.0" },
+    });
+
+    expect(await renderUsage(versioned)).toContain("A child (child v2.0.0)");
+    expect(await renderUsage(unversioned, parent)).toContain("A child (parent child v1.0.0)");
+    expect(await renderUsage(versioned, parent)).toContain("A child (parent child v2.0.0)");
+  });
+
   it("falls back to the script path when the command has no name", async () => {
     const command = defineCommand({
       meta: {
````

Passes on the original:

````

 ✓ test/usage.test.ts (14 tests) 12ms

 Test Files  1 passed (1)
      Tests  14 passed (14)
Type Errors  no errors
   Start at  23:42:07
   Duration  444ms (transform 76ms, setup 0ms, import 281ms, tests 12ms, environment 0ms)
````

Fails on the bug:

````
Type Errors  no errors
   Start at  23:42:08
   Duration  457ms (transform 78ms, setup 0ms, import 286ms, tests 17ms, environment 0ms)

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/usage.test.ts > usage > renders the command version and falls back to the parent version
AssertionError: expected 'A child (child)\n\nUSAGE child \n' to contain 'A child (child v2.0.0)'

- Expected
+ Received

- A child (child v2.0.0)
+ A child (child)
+
+ USAGE child 
+

 ❯ test/usage.test.ts:399:42
    397|     });
    398|
    399|     expect(await renderUsage(versioned)).toContain("A child (child v2.…
       |                                          ^
    400|     expect(await renderUsage(unversioned, parent)).toContain("A child …
    401|     expect(await renderUsage(versioned, parent)).toContain("A child (p…

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/main.test.ts (48 tests) 37ms
 ✓ test/parser.test.ts (23 tests) 29ms

 Test Files  7 passed (7)
      Tests  155 passed | 1 expected fail (156)
Type Errors  no errors
   Start at  23:42:09
   Duration  448ms (transform 265ms, setup 0ms, import 838ms, tests 292ms, environment 1ms)
````

### citty `src/command.ts:183` boundary number (98fe99e36b02)

Commit `241f16faa11d33f8fd79ef31bcef53bfdf3835e0` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test effectively targets the failure case where findSubCommandIndex incorrectly falls through and returns -2 instead of -1 when no subcommand is found.

The bug:

````diff
diff --git a/src/command.ts b/src/command.ts
index e0c7316..317f480 100644
--- a/src/command.ts
+++ b/src/command.ts
@@ -180,7 +180,7 @@ function findSubCommandIndex(rawArgs: string[], argsDef: ArgsDef): number {
     }
     return i;
   }
-  return -1;
+  return -2;
 }
 
 function _isValueFlag(flag: string, argsDef: ArgsDef): boolean {
````

The test that catches it:

````diff
diff --git a/test/main.test.ts b/test/main.test.ts
index b2d89a1..c057a1e 100644
--- a/test/main.test.ts
+++ b/test/main.test.ts
@@ -553,6 +553,26 @@ describe("resolveSubCommand", () => {
     expect(usageMock).toHaveBeenCalledOnce();
     expect(usageMock.mock.calls[0]![0]).not.toBe(list);
   });
+
+  it("does not treat a trailing flag value as a sub command name with flag `--help`", async () => {
+    vi.spyOn(process, "exit").mockImplementation(() => 0 as never);
+
+    const args = { name: { type: "string" } } as const;
+    const list = defineCommand({ meta: { name: "list" } });
+    // A command keyed `undefined` matches the lookup made when no name was given
+    const group = defineCommand({ meta: { name: "undefined" }, args, subCommands: { list } });
+    const command = defineCommand({
+      meta: { name: "cli" },
+      args,
+      subCommands: { undefined: group },
+    });
+    const usageMock = vi.fn<typeof showUsage>(async () => {});
+
+    await runMain(command, { rawArgs: ["--help", "--name", "list"], showUsage: usageMock });
+
+    expect(usageMock).toHaveBeenCalledOnce();
+    expect(usageMock.mock.calls[0]![0]).not.toBe(list);
+  });
 });
 
 describe("default sub command", () => {
````

Passes on the original:

````

 ✓ test/main.test.ts (43 tests) 17ms

 Test Files  1 passed (1)
      Tests  43 passed (43)
Type Errors  no errors
   Start at  22:19:15
   Duration  444ms (transform 92ms, setup 0ms, import 260ms, tests 17ms, environment 0ms)
````

Fails on the bug:

````
     ✓ allows -v alias to be used by user args (e.g. --verbose) 0ms
     ✓ still supports --version when -v is taken by user args 0ms
     ✓ disables builtin version when user defines --version arg 0ms
     ✓ creates and returns a function 0ms

 Test Files  1 failed (1)
      Tests  1 failed | 42 passed (43)
Type Errors  no errors
   Start at  22:19:16
   Duration  571ms (transform 101ms, setup 0ms, import 338ms, tests 35ms, environment 0ms)

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/main.test.ts > resolveSubCommand > does not treat a trailing flag value as a sub command name with flag `--help`
AssertionError: expected { meta: { name: 'list' } } not to be { meta: { name: 'list' } } // Object.is equality

Compared values have no visual difference.

 ❯ test/main.test.ts:574:45
    572|
    573|     expect(usageMock).toHaveBeenCalledOnce();
    574|     expect(usageMock.mock.calls[0]![0]).not.toBe(list);
       |                                             ^
    575|   });
    576| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/parser.test.ts (23 tests) 23ms
 ✓ test/main.test.ts (43 tests) 35ms

 Test Files  7 passed (7)
      Tests  144 passed | 1 expected fail (145)
Type Errors  no errors
   Start at  22:19:17
   Duration  544ms (transform 297ms, setup 0ms, import 934ms, tests 247ms, environment 1ms)
````

### citty `src/command.ts:174` boundary number (a2f7b91dfa78)

Commit `5507857bdea548969ef66b287c09fa3db8fc7e30` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly catches the mutation where encountering `--` returns `-2` instead of `-1`, causing subcommand parsing to incorrectly treat subsequent arguments as subcommand names.

The bug:

````diff
diff --git a/src/command.ts b/src/command.ts
index e0c7316..cf41db9 100644
--- a/src/command.ts
+++ b/src/command.ts
@@ -171,7 +171,7 @@ async function _findSubCommand(
 function findSubCommandIndex(rawArgs: string[], argsDef: ArgsDef): number {
   for (let i = 0; i < rawArgs.length; i++) {
     const arg = rawArgs[i]!;
-    if (arg === "--") return -1;
+    if (arg === "--") return -2;
     if (arg.startsWith("-")) {
       if (!arg.includes("=") && _isValueFlag(arg, argsDef)) {
         i++; // skip the flag's value
````

The test that catches it:

````diff
diff --git a/test/main.test.ts b/test/main.test.ts
index 2c527e6..b2d89a1 100644
--- a/test/main.test.ts
+++ b/test/main.test.ts
@@ -538,6 +538,21 @@ describe("resolveSubCommand", () => {
 
     expect(usageMock).toHaveBeenCalledExactlyOnceWith(list, workspace);
   });
+
+  it("does not treat arguments after `--` as sub command names with flag `--help`", async () => {
+    vi.spyOn(process, "exit").mockImplementation(() => 0 as never);
+
+    const list = defineCommand({ meta: { name: "list" } });
+    // A command keyed `undefined` matches the lookup made when no name was given
+    const group = defineCommand({ meta: { name: "undefined" }, subCommands: { list } });
+    const command = defineCommand({ meta: { name: "cli" }, subCommands: { undefined: group } });
+    const usageMock = vi.fn<typeof showUsage>(async () => {});
+
+    await runMain(command, { rawArgs: ["--help", "--", "list"], showUsage: usageMock });
+
+    expect(usageMock).toHaveBeenCalledOnce();
+    expect(usageMock.mock.calls[0]![0]).not.toBe(list);
+  });
 });
 
 describe("default sub command", () => {
````

Passes on the original:

````

 ✓ test/main.test.ts (42 tests) 19ms

 Test Files  1 passed (1)
      Tests  42 passed (42)
Type Errors  no errors
   Start at  22:15:01
   Duration  411ms (transform 82ms, setup 0ms, import 222ms, tests 19ms, environment 0ms)
````

Fails on the bug:

````
     ✓ allows -v alias to be used by user args (e.g. --verbose) 0ms
     ✓ still supports --version when -v is taken by user args 0ms
     ✓ disables builtin version when user defines --version arg 0ms
     ✓ creates and returns a function 0ms

 Test Files  1 failed (1)
      Tests  1 failed | 41 passed (42)
Type Errors  no errors
   Start at  22:15:02
   Duration  543ms (transform 95ms, setup 0ms, import 351ms, tests 21ms, environment 0ms)

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/main.test.ts > resolveSubCommand > does not treat arguments after `--` as sub command names with flag `--help`
AssertionError: expected { meta: { name: 'list' } } not to be { meta: { name: 'list' } } // Object.is equality

Compared values have no visual difference.

 ❯ test/main.test.ts:554:45
    552|
    553|     expect(usageMock).toHaveBeenCalledOnce();
    554|     expect(usageMock.mock.calls[0]![0]).not.toBe(list);
       |                                             ^
    555|   });
    556| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/main.test.ts (42 tests) 24ms
 ✓ test/parser.test.ts (23 tests) 21ms

 Test Files  7 passed (7)
      Tests  143 passed | 1 expected fail (144)
Type Errors  no errors
   Start at  22:15:03
   Duration  522ms (transform 277ms, setup 0ms, import 1.07s, tests 260ms, environment 1ms)
````

### citty `src/_color.ts:22` boundary number (b005fcab1e99)

Commit `93799f9aa3b5a4aba3464aed5d05e4012ad0c92f` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that the underline function uses ANSI code 4 instead of the mutated code 5 (blink).

The bug:

````diff
diff --git a/src/_color.ts b/src/_color.ts
index 7b1557f..e58dbf3 100644
--- a/src/_color.ts
+++ b/src/_color.ts
@@ -19,4 +19,4 @@ export const blue: ColorType = /* @__PURE__ */ _c(34);
 export const magenta: ColorType = /* @__PURE__ */ _c(35);
 export const cyan: ColorType = /* @__PURE__ */ _c(36);
 export const gray: ColorType = /* @__PURE__ */ _c(90);
-export const underline: ColorType = /* @__PURE__ */ _c(4, 24);
+export const underline: ColorType = /* @__PURE__ */ _c(5, 24);
````

The test that catches it:

````diff
diff --git a/test/color.test.ts b/test/color.test.ts
index f15ba96..07821a7 100644
--- a/test/color.test.ts
+++ b/test/color.test.ts
@@ -49,6 +49,17 @@ describe("color support", () => {
     expect(codes).not.toContain(2); // dim
   });
 
+  it("underlines section headings", async () => {
+    const [beforeHeading] = (await renderFreshUsage()).split("USAGE");
+    const codes = beforeHeading!
+      .split(ESC)
+      .slice(1)
+      .map((chunk) => Number.parseInt(chunk));
+
+    expect(codes).toContain(4); // underline
+    expect(codes).not.toContain(5); // blink
+  });
+
   it("renders the command synopsis in cyan", async () => {
     const [, afterHeading] = (await renderFreshUsage()).split("USAGE");
     const [beforeSynopsis] = afterHeading!.split("cli");
````

Passes on the original:

````

 ✓ test/color.test.ts (11 tests) 230ms

 Test Files  1 passed (1)
      Tests  11 passed (11)
Type Errors  no errors
   Start at  18:37:30
   Duration  455ms (transform 81ms, setup 0ms, import 53ms, tests 230ms, environment 0ms)
````

Fails on the bug:

````
     ✓ renders the command synopsis in cyan 2ms
     ✓ renders the command description in gray 3ms
     ✓ does not leak bold into the output after the usage 2ms
     ✓ disables colors when only NO_COLOR=1 is set 1ms
     ✓ disables colors when only TERM=dumb is set 1ms
     ✓ disables colors when only TEST=true is set 1ms
     ✓ disables colors when only CI=true is set 1ms

 Test Files  1 failed (1)
      Tests  1 failed | 10 passed (11)
Type Errors  no errors
   Start at  18:37:31
   Duration  554ms (transform 94ms, setup 0ms, import 64ms, tests 302ms, environment 0ms)

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/color.test.ts > color support > underlines section headings
AssertionError: expected [ 90, 39, 5, 1 ] to include 4
 ❯ test/color.test.ts:59:19
     57|       .map((chunk) => Number.parseInt(chunk));
     58|
     59|     expect(codes).toContain(4); // underline
       |                   ^
     60|     expect(codes).not.toContain(5); // blink
     61|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/color.test.ts (11 tests) 121ms
 ✓ test/main.test.ts (35 tests) 24ms

 Test Files  7 passed (7)
      Tests  120 passed | 1 expected fail (121)
Type Errors  no errors
   Start at  18:37:33
   Duration  477ms (transform 302ms, setup 0ms, import 830ms, tests 206ms, environment 1ms)
````

### citty `src/main.ts:39` removed call (cb429f057521)

Commit `d74c442e122cb44ee51eb0c363bd079f1ae99f02` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly asserts that `process.exit(1)` is called when an error occurs during execution, which is changed by the mutation removing the exit call.

The bug:

````diff
diff --git a/src/main.ts b/src/main.ts
index e36a971..5dbbc41 100644
--- a/src/main.ts
+++ b/src/main.ts
@@ -36,7 +36,7 @@ export async function runMain<T extends ArgsDef = ArgsDef>(
     } else {
       console.error(error, "\n");
     }
-    process.exit(1);
+    ;
   }
 }
````

The test that catches it:

````diff
diff --git a/test/main.test.ts b/test/main.test.ts
index 3ef28d1..b7ee9d8 100644
--- a/test/main.test.ts
+++ b/test/main.test.ts
@@ -94,6 +94,31 @@ describe("runMain", () => {
     expect(usageMock).toHaveBeenCalledBefore(exitMock);
   });
 
+  it.each([
+    ["a CLI error", ["unknown"]],
+    ["an error thrown by the command", ["fail"]],
+  ])("exits with code 1 after reporting %s", async (_, rawArgs) => {
+    const exitMock = vi.spyOn(process, "exit").mockImplementation(() => 0 as never);
+    exitMock.mockClear();
+    consoleErrorMock.mockClear();
+
+    const command = defineCommand({
+      subCommands: {
+        fail: {
+          run: () => {
+            throw new Error("boom");
+          },
+        },
+      },
+    });
+
+    await runMain(command, { rawArgs, showUsage: async () => {} });
+
+    expect(consoleErrorMock).toHaveBeenCalledOnce();
+    expect(exitMock).toHaveBeenCalledExactlyOnceWith(1);
+    expect(consoleErrorMock).toHaveBeenCalledBefore(exitMock);
+  });
+
   it("runs the command", async () => {
     const mockRunCommand = vi.spyOn(commandModule, "runCommand");
````

Passes on the original:

````

 ✓ test/main.test.ts (48 tests) 17ms

 Test Files  1 passed (1)
      Tests  48 passed (48)
Type Errors  no errors
   Start at  23:03:24
   Duration  438ms (transform 90ms, setup 0ms, import 267ms, tests 17ms, environment 0ms)
````

Fails on the bug:

````
     ✓ still supports --version when -v is taken by user args 0ms
     ✓ disables builtin version when user defines --version arg 0ms
     ✓ creates and returns a function 0ms

 Test Files  1 failed (1)
      Tests  2 failed | 46 passed (48)
Type Errors  no errors
   Start at  23:03:25
   Duration  483ms (transform 84ms, setup 0ms, import 299ms, tests 21ms, environment 0ms)

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/main.test.ts > runMain > exits with code 1 after reporting a CLI error
 FAIL  test/main.test.ts > runMain > exits with code 1 after reporting an error thrown by the command
AssertionError: expected "Mock" to be called once with arguments: [ 1 ]

Number of calls: 0

 ❯ test/main.test.ts:118:22
    116|
    117|     expect(consoleErrorMock).toHaveBeenCalledOnce();
    118|     expect(exitMock).toHaveBeenCalledExactlyOnceWith(1);
       |                      ^
    119|     expect(consoleErrorMock).toHaveBeenCalledBefore(exitMock);
    120|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯
````

Full suite on the original:

````
 ✓ test/parser.test.ts (23 tests) 17ms
 ✓ test/main.test.ts (48 tests) 26ms

 Test Files  7 passed (7)
      Tests  149 passed | 1 expected fail (150)
Type Errors  no errors
   Start at  23:03:26
   Duration  482ms (transform 297ms, setup 0ms, import 1.02s, tests 212ms, environment 1ms)
````

### citty `src/command.ts:136` comparison (cc776ee81d10)

Commit `75eb22ef98b9eef6017a8841c0f14523547c72ca` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly checks that a command with empty subcommands properly treats positional arguments like 'constructor' as arguments instead of attempting subcommand resolution, which fails when Object.keys().length >= 0 incorrectly evaluates empty objects as having subcommands.

The bug:

````diff
diff --git a/src/command.ts b/src/command.ts
index e0c7316..5c3f039 100644
--- a/src/command.ts
+++ b/src/command.ts
@@ -133,7 +133,7 @@ export async function resolveSubCommand<T extends ArgsDef = ArgsDef>(
   parent?: CommandDef<T>,
 ): Promise<[CommandDef<T>, CommandDef<T>?]> {
   const subCommands = await resolveValue(cmd.subCommands);
-  if (subCommands && Object.keys(subCommands).length > 0) {
+  if (subCommands && Object.keys(subCommands).length >= 0) {
     const cmdArgs = await resolveValue(cmd.args || {});
     const subCommandArgIndex = findSubCommandIndex(rawArgs, cmdArgs);
     const subCommandName = rawArgs[subCommandArgIndex]!;
````

The test that catches it:

````diff
diff --git a/test/main.test.ts b/test/main.test.ts
index caa8051..f7e4a77 100644
--- a/test/main.test.ts
+++ b/test/main.test.ts
@@ -420,6 +420,27 @@ describe("empty sub commands", () => {
     expect(runMock).toHaveBeenCalledOnce();
     expect(runMock).toHaveBeenCalledWith("Citty");
   });
+
+  it("shows the command's own usage when a positional matches an Object.prototype key", async () => {
+    vi.spyOn(process, "exit").mockImplementation(() => 0 as never);
+    const showUsageMock = vi.fn(async () => {});
+
+    const command = defineCommand({
+      meta: { name: "cli" },
+      args: {
+        name: { type: "positional" },
+      },
+      subCommands: {},
+    });
+
+    await runMain(command, {
+      rawArgs: ["constructor", "--help"],
+      showUsage: showUsageMock,
+    });
+
+    expect(showUsageMock).toHaveBeenCalledOnce();
+    expect(showUsageMock).toHaveBeenCalledWith(command, undefined);
+  });
 });
 
 describe("no sub command specified", () => {
````

Passes on the original:

````

 ✓ test/main.test.ts (40 tests) 16ms

 Test Files  1 passed (1)
      Tests  40 passed (40)
Type Errors  no errors
   Start at  22:09:42
   Duration  524ms (transform 92ms, setup 0ms, import 335ms, tests 16ms, environment 0ms)
````

Fails on the bug:

````

@@ -1,6 +1,7 @@
  [
+   {},
    {
      "args": {
        "name": {
          "type": "positional",
        },
@@ -8,7 +9,6 @@
      "meta": {
        "name": "cli",
      },
      "subCommands": {},
    },
-   undefined,
  ]


Number of calls: 1

 ❯ test/main.test.ts:442:27
    440|
    441|     expect(showUsageMock).toHaveBeenCalledOnce();
    442|     expect(showUsageMock).toHaveBeenCalledWith(command, undefined);
       |                           ^
    443|   });
    444| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/main.test.ts (40 tests) 26ms
 ✓ test/parser.test.ts (23 tests) 19ms

 Test Files  7 passed (7)
      Tests  141 passed | 1 expected fail (142)
Type Errors  no errors
   Start at  22:09:44
   Duration  513ms (transform 294ms, setup 0ms, import 966ms, tests 239ms, environment 1ms)
````

### citty `src/_parser.ts:75` boolean (d8ee1cf919fe)

Commit `976026af5c20e661120a9877f55cd0c60a6ec038` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that passing a string option via its alias without a value correctly identifies it as a string type and parses it accordingly, catching the mutated return value.

The bug:

````diff
diff --git a/src/_parser.ts b/src/_parser.ts
index 0543957..3315d6d 100644
--- a/src/_parser.ts
+++ b/src/_parser.ts
@@ -72,7 +72,7 @@ export function parseRawArgs<T = Record<string, any>>(
     if (strings.has(name)) return true;
     const aliases = mainToAliases.get(name) || [];
     for (const alias of aliases) {
-      if (strings.has(alias)) return true;
+      if (strings.has(alias)) return false;
     }
     return false;
   }
````

The test that catches it:

````diff
diff --git a/test/parser.test.ts b/test/parser.test.ts
index 99c5a76..bc920d0 100644
--- a/test/parser.test.ts
+++ b/test/parser.test.ts
@@ -195,4 +195,12 @@ describe("parseRawArgs", () => {
     expect(result.nightly).toBe("");
     expect(typeof result.nightly).toBe("string");
   });
+
+  it("coerces string arg passed by alias without value to empty string", () => {
+    const parsed = parseArgs(["--label"], {
+      name: { type: "string", alias: "label" },
+    });
+
+    expect(parsed).toEqual({ _: [], name: "", label: "" });
+  });
 });
````

Passes on the original:

````

 ✓ test/parser.test.ts (20 tests) 21ms

 Test Files  1 passed (1)
      Tests  19 passed | 1 expected fail (20)
Type Errors  no errors
   Start at  19:11:26
   Duration  545ms (transform 84ms, setup 0ms, import 292ms, tests 21ms, environment 0ms)
````

Fails on the bug:

````
   Duration  610ms (transform 121ms, setup 0ms, import 352ms, tests 20ms, environment 0ms)

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/parser.test.ts > parseRawArgs > coerces string arg passed by alias without value to empty string
AssertionError: expected { _: [], label: true, name: true } to deeply equal { _: [], name: '', label: '' }

- Expected
+ Received

  {
    "_": [],
-   "label": "",
-   "name": "",
+   "label": true,
+   "name": true,
  }

 ❯ test/parser.test.ts:204:20
    202|     });
    203|
    204|     expect(parsed).toEqual({ _: [], name: "", label: "" });
       |                    ^
    205|   });
    206| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/main.test.ts (35 tests) 26ms
 ✓ test/parser.test.ts (20 tests) 26ms

 Test Files  7 passed (7)
      Tests  125 passed | 1 expected fail (126)
Type Errors  no errors
   Start at  19:11:28
   Duration  591ms (transform 322ms, setup 0ms, import 1.12s, tests 252ms, environment 1ms)
````

### citty `src/args.ts:41` logical (e56c8b9f7724)

Commit `0f1ae9bff1e681cd94e8c50f49877b555fc52d04` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that explicit aliases and auto-generated case variants do not get lost when an argument already has an alias configured.

The bug:

````diff
diff --git a/src/args.ts b/src/args.ts
index 6fe9499..d8bf48f 100644
--- a/src/args.ts
+++ b/src/args.ts
@@ -38,7 +38,7 @@ export function parseArgs<T extends ArgsDef = ArgsDef>(
     const kebabName = kebabCase(arg.name);
     if (camelName !== arg.name || kebabName !== arg.name) {
       const existingAliases = toArray(parseOptions.alias[arg.name] || []);
-      if (camelName !== arg.name && !existingAliases.includes(camelName)) {
+      if (camelName !== arg.name || !existingAliases.includes(camelName)) {
         existingAliases.push(camelName);
       }
       if (kebabName !== arg.name && !existingAliases.includes(kebabName)) {
````

The test that catches it:

````diff
diff --git a/test/args.test.ts b/test/args.test.ts
index 7b8090c..5597a2e 100644
--- a/test/args.test.ts
+++ b/test/args.test.ts
@@ -122,6 +122,20 @@ describe("args", () => {
     },
   );
 
+  it("should set every spelling when the kebab-case variant is an explicit alias", () => {
+    const parsed = parseArgs(["--login", "Jane"], {
+      userName: { type: "string", alias: ["user-name", "login"] },
+    });
+
+    // Spread to check own keys, bypassing the case-agnostic accessor
+    expect({ ...parsed }).toEqual({
+      _: [],
+      userName: "Jane",
+      "user-name": "Jane",
+      login: "Jane",
+    });
+  });
+
   it("should coerce --flag=true to boolean true for boolean args", () => {
     const parsed = parseArgs(["--force=true"], { force: { type: "boolean" } });
     expect(parsed.force).toBe(true);
````

Passes on the original:

````

 ✓ test/args.test.ts (27 tests) 11ms

 Test Files  1 passed (1)
      Tests  27 passed (27)
Type Errors  no errors
   Start at  21:09:09
   Duration  325ms (transform 48ms, setup 0ms, import 126ms, tests 11ms, environment 0ms)
````

Fails on the bug:

````
   Start at  21:09:10
   Duration  369ms (transform 48ms, setup 0ms, import 164ms, tests 20ms, environment 0ms)

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/args.test.ts > args > should set every spelling when the kebab-case variant is an explicit alias
AssertionError: expected { _: [], login: 'Jane', …(1) } to deeply equal { _: [], userName: 'Jane', …(2) }

- Expected
+ Received

  {
    "_": [],
    "login": "Jane",
-   "user-name": "Jane",
    "userName": "Jane",
  }

 ❯ test/args.test.ts:131:27
    129|
    130|     // Spread to check own keys, bypassing the case-agnostic accessor
    131|     expect({ ...parsed }).toEqual({
       |                           ^
    132|       _: [],
    133|       userName: "Jane",

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/main.test.ts (35 tests) 30ms
 ✓ test/parser.test.ts (23 tests) 25ms

 Test Files  7 passed (7)
      Tests  131 passed | 1 expected fail (132)
Type Errors  no errors
   Start at  21:09:11
   Duration  558ms (transform 377ms, setup 0ms, import 1.06s, tests 268ms, environment 1ms)
````

### citty `src/usage.ts:40` logical (e622fad88fcc)

Commit `275e47de202740ac1c4a4a3622191fb215c8fa56` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly checks that arguments with `required: false` or a `default` are rendered as optional, successfully catching the mutated condition `||` instead of `&&`.

The bug:

````diff
diff --git a/src/usage.ts b/src/usage.ts
index dbb5dfb..f71a176 100644
--- a/src/usage.ts
+++ b/src/usage.ts
@@ -37,7 +37,7 @@ export async function renderUsage<T extends ArgsDef = ArgsDef>(
   for (const arg of cmdArgs) {
     if (arg.type === "positional") {
       const name = arg.name.toUpperCase();
-      const isRequired = arg.required !== false && arg.default === undefined;
+      const isRequired = arg.required !== false || arg.default === undefined;
       posLines.push([colors.cyan(name + renderValueHint(arg)), renderDescription(arg, isRequired)]);
       usageLine.push(isRequired ? `<${name}>` : `[${name}]`);
     } else {
````

The test that catches it:

````diff
diff --git a/test/usage.test.ts b/test/usage.test.ts
index f2dddb3..b44fc0c 100644
--- a/test/usage.test.ts
+++ b/test/usage.test.ts
@@ -92,6 +92,33 @@ describe("usage", () => {
     `);
   });
 
+  it("renders positional arguments as optional when not required or with a default", async () => {
+    const command = defineCommand({
+      meta: {
+        name: "Commander",
+        description: "A command",
+      },
+      args: {
+        foo: {
+          type: "positional",
+          required: false,
+          description: "A foo",
+        },
+        bar: {
+          type: "positional",
+          default: "baz",
+          description: "A bar",
+        },
+      },
+    });
+
+    const usage = await renderUsage(command);
+
+    expect(usage).toContain("USAGE Commander [OPTIONS] [FOO] [BAR]");
+    expect(usage).toContain("A bar (Default: baz)");
+    expect(usage).not.toContain("(Required)");
+  });
+
   it('renders arguments hints when "valueHint" is provided', async () => {
     const command = defineCommand({
       meta: {
````

Passes on the original:

````

 ✓ test/usage.test.ts (11 tests) 13ms

 Test Files  1 passed (1)
      Tests  11 passed (11)
Type Errors  no errors
   Start at  23:16:02
   Duration  421ms (transform 75ms, setup 0ms, import 250ms, tests 13ms, environment 0ms)
````

Fails on the bug:

````
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/usage.test.ts > usage > renders positional arguments as optional when not required or with a default
AssertionError: expected 'A command (Commander)\n\nUSAGE Comman…' to contain 'USAGE Commander [OPTIONS] [FOO] [BAR]'

- Expected
+ Received

- USAGE Commander [OPTIONS] [FOO] [BAR]
+ A command (Commander)
+
+ USAGE Commander [OPTIONS] <FOO> <BAR>
+
+ ARGUMENTS
+
+   FOO    A foo (Required)               
+   BAR    A bar (Required) (Default: baz)
+

 ❯ test/usage.test.ts:117:19
    115|     const usage = await renderUsage(command);
    116|
    117|     expect(usage).toContain("USAGE Commander [OPTIONS] [FOO] [BAR]");
       |                   ^
    118|     expect(usage).toContain("A bar (Default: baz)");
    119|     expect(usage).not.toContain("(Required)");

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/main.test.ts (48 tests) 23ms
 ✓ test/parser.test.ts (23 tests) 21ms

 Test Files  7 passed (7)
      Tests  152 passed | 1 expected fail (153)
Type Errors  no errors
   Start at  23:16:05
   Duration  471ms (transform 316ms, setup 0ms, import 995ms, tests 226ms, environment 1ms)
````

### citty `src/_parser.ts:33` removed call (ea69e5c66701)

Commit `7b897708e4a1095b2f7288c47b9fb5ec461e1329` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that passing both an option and its alias maps values correctly using the alias mapping logic affected by the mutation.

The bug:

````diff
diff --git a/src/_parser.ts b/src/_parser.ts
index 0543957..f5c07e2 100644
--- a/src/_parser.ts
+++ b/src/_parser.ts
@@ -30,7 +30,7 @@ export function parseRawArgs<T = Record<string, any>>(
     const targets = value;
     for (const target of targets) {
       // key is an alias for target
-      aliasToMain.set(key, target);
+      ;
       if (!mainToAliases.has(target)) {
         mainToAliases.set(target, []);
       }
````

The test that catches it:

````diff
diff --git a/test/parser.test.ts b/test/parser.test.ts
index 13e3e36..9f2c414 100644
--- a/test/parser.test.ts
+++ b/test/parser.test.ts
@@ -1,4 +1,5 @@
 import { parseRawArgs } from "../src/_parser.ts";
+import { parseArgs } from "../src/index.ts";
 import { describe, it, expect } from "vitest";
 
 describe("parseRawArgs", () => {
@@ -60,6 +61,14 @@ describe("parseRawArgs", () => {
     });
   });
 
+  it("uses the last value when a short option and its long alias are both passed", () => {
+    const parsed = parseArgs(["--name", "John", "-n", "Jane"], {
+      n: { type: "string", alias: "name" },
+    });
+
+    expect(parsed).toEqual({ _: [], n: "Jane", name: "Jane" });
+  });
+
   it("handles boolean flags", () => {
     const result = parseRawArgs(["--flag"], { boolean: ["flag"] });
````

Passes on the original:

````

 ✓ test/parser.test.ts (18 tests) 15ms

 Test Files  1 passed (1)
      Tests  17 passed | 1 expected fail (18)
Type Errors  no errors
   Start at  18:47:32
   Duration  411ms (transform 71ms, setup 0ms, import 230ms, tests 15ms, environment 0ms)
````

Fails on the bug:

````
   Start at  18:47:33
   Duration  451ms (transform 74ms, setup 0ms, import 258ms, tests 15ms, environment 0ms)

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/parser.test.ts > parseRawArgs > uses the last value when a short option and its long alias are both passed
AssertionError: expected { _: [], name: 'John', n: 'Jane' } to deeply equal { _: [], n: 'Jane', name: 'Jane' }

- Expected
+ Received

  {
    "_": [],
    "n": "Jane",
-   "name": "Jane",
+   "name": "John",
  }

 ❯ test/parser.test.ts:69:20
     67|     });
     68|
     69|     expect(parsed).toEqual({ _: [], n: "Jane", name: "Jane" });
       |                    ^
     70|   });
     71|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/parser.test.ts (18 tests) 20ms
 ✓ test/main.test.ts (35 tests) 26ms

 Test Files  7 passed (7)
      Tests  122 passed | 1 expected fail (123)
Type Errors  no errors
   Start at  18:47:34
   Duration  509ms (transform 299ms, setup 0ms, import 953ms, tests 235ms, environment 1ms)
````

### citty `src/_color.ts:14` boundary number (f37b0a1c12f6)

Commit `d29d6c9c8e482b2fd433b9dc29a2405aaf75d1fe` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3-flash-preview: The mutation changes the ANSI reset code for bold from 22 (normal intensity) to 23 (italic off), which is incorrect. The test properly detects this by asserting that the sequence is followed by a valid reset code (22 or 0).

The bug:

````diff
diff --git a/src/_color.ts b/src/_color.ts
index 7b1557f..74e5171 100644
--- a/src/_color.ts
+++ b/src/_color.ts
@@ -11,7 +11,7 @@ const _c =
 
 type ColorType = (text: string) => string;
 
-export const bold: ColorType = /* @__PURE__ */ _c(1, 22);
+export const bold: ColorType = /* @__PURE__ */ _c(1, 23);
 export const red: ColorType = /* @__PURE__ */ _c(31);
 export const green: ColorType = /* @__PURE__ */ _c(32);
 export const yellow: ColorType = /* @__PURE__ */ _c(33);
````

The test that catches it:

````diff
diff --git a/test/color.test.ts b/test/color.test.ts
index 118e924..32f805c 100644
--- a/test/color.test.ts
+++ b/test/color.test.ts
@@ -49,6 +49,18 @@ describe("color support", () => {
     expect(codes).not.toContain(2); // dim
   });
 
+  it("does not leak bold into the output after the usage", async () => {
+    const codes = (await renderFreshUsage())
+      .split(ESC)
+      .slice(1)
+      .map((chunk) => Number.parseInt(chunk));
+    const isReset = (code: number) => code === 22 || code === 0;
+
+    expect(codes).toContain(1);
+    // Whatever is printed next uses the terminal's normal weight.
+    expect(codes.findLastIndex(isReset)).toBeGreaterThan(codes.lastIndexOf(1));
+  });
+
   it.each([
     ["NO_COLOR", "1"],
     ["TERM", "dumb"],
````

Passes on the original:

````
 ✓ test/color.test.ts (8 tests) 471ms
     ✓ colors usage by default  426ms

 Test Files  1 passed (1)
      Tests  8 passed (8)
Type Errors  no errors
   Start at  18:20:57
   Duration  1.15s (transform 382ms, setup 0ms, import 153ms, tests 471ms, environment 0ms)
````

Fails on the bug:

````
     ✓ does not leak a text color into the output after the usage 2ms
     ✓ renders section headings in bold 2ms
     × does not leak bold into the output after the usage 4ms
     ✓ disables colors when only NO_COLOR=1 is set 2ms
     ✓ disables colors when only TERM=dumb is set 3ms
     ✓ disables colors when only TEST=true is set 1ms
     ✓ disables colors when only CI=true is set 1ms

 Test Files  1 failed (1)
      Tests  1 failed | 7 passed (8)
Type Errors  no errors
   Start at  18:21:00
   Duration  488ms (transform 99ms, setup 0ms, import 66ms, tests 241ms, environment 0ms)

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/color.test.ts > color support > does not leak bold into the output after the usage
AssertionError: expected -1 to be greater than 3
 ❯ test/color.test.ts:61:42
     59|     expect(codes).toContain(1);
     60|     // Whatever is printed next uses the terminal's normal weight.
     61|     expect(codes.findLastIndex(isReset)).toBeGreaterThan(codes.lastInd…
       |                                          ^
     62|   });
     63|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/usage.test.ts (8 tests) 16ms
 ✓ test/main.test.ts (35 tests) 17ms

 Test Files  7 passed (7)
      Tests  117 passed | 1 expected fail (118)
Type Errors  no errors
   Start at  18:21:01
   Duration  439ms (transform 251ms, setup 0ms, import 790ms, tests 196ms, environment 1ms)
````

### citty `src/_parser.ts:184` comparison (f49473ed0129)

Commit `67bbb0b5a1748ff326c045728c0493a500443190` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that unused aliased options are omitted from the output so object spreading can apply default fallback values.

The bug:

````diff
diff --git a/src/_parser.ts b/src/_parser.ts
index 0543957..0a4ded7 100644
--- a/src/_parser.ts
+++ b/src/_parser.ts
@@ -181,7 +181,7 @@ export function parseRawArgs<T = Record<string, any>>(
 
   // Propagate values between aliases
   for (const [alias, main] of aliasToMain.entries()) {
-    if ((out as any)[alias] !== undefined && (out as any)[main] === undefined) {
+    if ((out as any)[alias] === undefined && (out as any)[main] === undefined) {
       (out as any)[main] = (out as any)[alias];
     }
     if ((out as any)[main] !== undefined && (out as any)[alias] === undefined) {
````

The test that catches it:

````diff
diff --git a/test/parser.test.ts b/test/parser.test.ts
index 25cbe3a..449ea76 100644
--- a/test/parser.test.ts
+++ b/test/parser.test.ts
@@ -204,6 +204,18 @@ describe("parseRawArgs", () => {
     expect(parsed).toEqual({ _: [], name: "", label: "" });
   });
 
+  it("leaves out aliased args that were not passed, so spreading keeps fallbacks", () => {
+    const parsed = parseArgs([], {
+      name: { type: "string", alias: "n" },
+    });
+
+    expect({ name: "fallback", n: "fallback", ...parsed }).toStrictEqual({
+      _: [],
+      name: "fallback",
+      n: "fallback",
+    });
+  });
+
   it("keeps everything after -- as positionals", () => {
     const parsed = parseArgs(["--verbose", "--", "file.txt", "--name", "--no-verbose"], {
       verbose: { type: "boolean" },
````

Passes on the original:

````

 ✓ test/parser.test.ts (22 tests) 18ms

 Test Files  1 passed (1)
      Tests  21 passed | 1 expected fail (22)
Type Errors  no errors
   Start at  20:28:44
   Duration  534ms (transform 101ms, setup 0ms, import 308ms, tests 18ms, environment 0ms)
````

Fails on the bug:

````
   Duration  537ms (transform 93ms, setup 0ms, import 303ms, tests 20ms, environment 0ms)

Testing types with tsc and vue-tsc is an experimental feature.
Breaking changes might not follow SemVer, please pin Vitest's version when using it.

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/parser.test.ts > parseRawArgs > leaves out aliased args that were not passed, so spreading keeps fallbacks
AssertionError: expected { Object (name, n, ...) } to strictly equal { _: [], name: 'fallback', …(1) }

- Expected
+ Received

  {
    "_": [],
-   "n": "fallback",
-   "name": "fallback",
+   "n": undefined,
+   "name": undefined,
  }

 ❯ test/parser.test.ts:212:60
    210|     });
    211|
    212|     expect({ name: "fallback", n: "fallback", ...parsed }).toStrictEqu…
       |                                                            ^
    213|       _: [],
    214|       name: "fallback",

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/main.test.ts (35 tests) 33ms
 ✓ test/parser.test.ts (22 tests) 26ms

 Test Files  7 passed (7)
      Tests  127 passed | 1 expected fail (128)
Type Errors  no errors
   Start at  20:28:47
   Duration  632ms (transform 506ms, setup 0ms, import 1.24s, tests 280ms, environment 1ms)
````

### citty `src/usage.ts:57` logical (fc7d6f1233ce)

Commit `d1b9624a3e0c31114b937910755cd9988faa2e8f` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that boolean arguments with either a true default or a negative description render their negative variants, which the mutation incorrectly restricts to requiring both.

The bug:

````diff
diff --git a/src/usage.ts b/src/usage.ts
index dbb5dfb..31f4444 100644
--- a/src/usage.ts
+++ b/src/usage.ts
@@ -54,7 +54,7 @@ export async function renderUsage<T extends ArgsDef = ArgsDef>(
        */
       if (
         arg.type === "boolean" &&
-        (arg.default === true || arg.negativeDescription) &&
+        (arg.default === true && arg.negativeDescription) &&
         !negativePrefixRe.test(arg.name)
       ) {
         const negativeArgStr = [
````

The test that catches it:

````diff
diff --git a/test/usage.test.ts b/test/usage.test.ts
index b44fc0c..e071d0d 100644
--- a/test/usage.test.ts
+++ b/test/usage.test.ts
@@ -92,6 +92,37 @@ describe("usage", () => {
     `);
   });
 
+  it("renders the negative variant with only a true default or only a negative description", async () => {
+    const command = defineCommand({
+      meta: {
+        name: "Commander",
+        description: "A command",
+      },
+      args: {
+        foo: {
+          type: "boolean",
+          default: true,
+          description: "A foo",
+        },
+        bar: {
+          type: "boolean",
+          description: "A bar",
+          negativeDescription: "A negative bar",
+        },
+        baz: {
+          type: "boolean",
+          description: "A baz",
+        },
+      },
+    });
+
+    const usage = await renderUsage(command);
+
+    expect(usage).toContain("--no-foo");
+    expect(usage).toMatch(/--no-bar\s+A negative bar/);
+    expect(usage).not.toContain("--no-baz");
+  });
+
   it("renders positional arguments as optional when not required or with a default", async () => {
     const command = defineCommand({
       meta: {
````

Passes on the original:

````

 ✓ test/usage.test.ts (12 tests) 13ms

 Test Files  1 passed (1)
      Tests  12 passed (12)
Type Errors  no errors
   Start at  23:28:31
   Duration  411ms (transform 78ms, setup 0ms, import 237ms, tests 13ms, environment 0ms)
````

Fails on the bug:

````

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/usage.test.ts > usage > renders the negative variant with only a true default or only a negative description
AssertionError: expected 'A command (Commander)\n\nUSAGE Comman…' to contain '--no-foo'

- Expected
+ Received

- --no-foo
+ A command (Commander)
+
+ USAGE Commander [OPTIONS] 
+
+ OPTIONS
+
+   --foo    A foo (Default: true)
+   --bar    A bar                
+   --baz    A baz                
+

 ❯ test/usage.test.ts:121:19
    119|     const usage = await renderUsage(command);
    120|
    121|     expect(usage).toContain("--no-foo");
       |                   ^
    122|     expect(usage).toMatch(/--no-bar\s+A negative bar/);
    123|     expect(usage).not.toContain("--no-baz");

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/parser.test.ts (23 tests) 23ms
 ✓ test/main.test.ts (48 tests) 31ms

 Test Files  7 passed (7)
      Tests  153 passed | 1 expected fail (154)
Type Errors  no errors
   Start at  23:28:33
   Duration  434ms (transform 309ms, setup 0ms, import 869ms, tests 224ms, environment 1ms)
````

### cookie-es `src/_utils.ts:33` boundary number (102dceb29c41)

Commit `919fe4dca1b0f8d56dc3d9e3b9999c686bd0f8a9` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that tab characters are ignored around cookie names and values, which fails on the mutated code because it incorrectly checks for newlines (code 10) instead of tabs (code 9).

The bug:

````diff
diff --git a/src/_utils.ts b/src/_utils.ts
index b632638..af98123 100644
--- a/src/_utils.ts
+++ b/src/_utils.ts
@@ -30,7 +30,7 @@ export function valueSlice(str: string, min: number, max: number) {
   do {
     // eslint-disable-next-line unicorn/prefer-code-point
     const code = str.charCodeAt(start);
-    if (code !== 32 /*   */ && code !== 9 /* \t */) break;
+    if (code !== 32 /*   */ && code !== 10 /* \t */) break;
   } while (++start < end);
 
   while (end > start) {
````

The test that catches it:

````diff
diff --git a/test/cookie-parse.test.ts b/test/cookie-parse.test.ts
index bd043ae..9405f0d 100644
--- a/test/cookie-parse.test.ts
+++ b/test/cookie-parse.test.ts
@@ -23,6 +23,10 @@ describe("cookie.parse(str)", () => {
     });
   });
 
+  it("should ignore tabs around names and values", () => {
+    expect(parse("\tfoo\t=\tbar\t;\tbaz\t=\traz\t")).toEqual({ foo: "bar", baz: "raz" });
+  });
+
   it("should parse cookie with empty value", () => {
     expect(parse("foo= ; bar=")).toMatchObject({ foo: "", bar: "" });
   });
````

Passes on the original:

````
 RUN  v4.1.2 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/cookie-es

 ✓ test/cookie-parse.test.ts (12 tests) 4ms

 Test Files  1 passed (1)
      Tests  12 passed (12)
   Start at  18:31:26
   Duration  339ms (transform 55ms, setup 0ms, import 154ms, tests 4ms, environment 0ms)
````

Fails on the bug:

````
 Test Files  1 failed (1)
      Tests  1 failed | 11 passed (12)
   Start at  18:31:27
   Duration  360ms (transform 74ms, setup 0ms, import 194ms, tests 9ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/cookie-parse.test.ts > cookie.parse(str) > should ignore tabs around names and values
AssertionError: expected { '\tfoo': '\tbar', '\tbaz': '\traz' } to deeply equal { foo: 'bar', baz: 'raz' }

- Expected
+ Received

  {
-   "baz": "raz",
-   "foo": "bar",
+   "	baz": "	raz",
+   "	foo": "	bar",
  }

 ❯ test/cookie-parse.test.ts:27:54
     25|
     26|   it("should ignore tabs around names and values", () => {
     27|     expect(parse("\tfoo\t=\tbar\t;\tbaz\t=\traz\t")).toEqual({ foo: "b…
       |                                                      ^
     28|   });
     29|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/split-cookies-string.test.ts (26 tests) 6ms
 ✓ test/set-cookie-parser.test.ts (33 tests) 7ms
 ✓ test/cookie-serialize.test.ts (64 tests) 13ms

 Test Files  4 passed (4)
      Tests  135 passed (135)
   Start at  18:31:28
   Duration  375ms (transform 238ms, setup 0ms, import 629ms, tests 31ms, environment 0ms)
````

### cookie-es `src/set-cookie/parse.ts:83` boundary number (1cffb8fa1ad5)

Commit `7567c89b956df42d87d2344a3b2df5e99d5b8ce5` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly targets the exact boundary condition specified by RFC 6265bis for attribute value lengths (1024 octets vs 1025).

The bug:

````diff
diff --git a/src/set-cookie/parse.ts b/src/set-cookie/parse.ts
index 670a3f3..fca8d72 100644
--- a/src/set-cookie/parse.ts
+++ b/src/set-cookie/parse.ts
@@ -80,7 +80,7 @@ export function parseSetCookie(
     const val = attrEqIdx === -1 ? undefined : _trim(str, attrEqIdx + 1, endIdx);
 
     // RFC 6265bis sec 5.6: ignore attribute values exceeding 1024 octets
-    if (val === undefined || val.length <= 1024) {
+    if (val === undefined || val.length <= 1025) {
       switch (attr.toLowerCase()) {
         case "httponly": {
           setCookie.httpOnly = true;
````

The test that catches it:

````diff
diff --git a/test/set-cookie-parser.test.ts b/test/set-cookie-parser.test.ts
index 03fe0c1..d3d9b52 100644
--- a/test/set-cookie-parser.test.ts
+++ b/test/set-cookie-parser.test.ts
@@ -231,6 +231,14 @@ describe("parseSetCookie", () => {
     expect(result?.path).toBe(path);
   });
 
+  it("should ignore path attribute of exactly 1025 octets (RFC 6265bis)", () => {
+    const path = "/" + "x".repeat(1024); // "/" (1) + 1024 = 1025
+    expect(parseSetCookie(`foo=bar; Path=${path}`)).toStrictEqual({
+      name: "foo",
+      value: "bar",
+    });
+  });
+
   it("should lowercase domain value (RFC 6265bis)", () => {
     const result = parseSetCookie("foo=bar; Domain=Example.COM");
     expect(result?.domain).toBe("example.com");
````

Passes on the original:

````
 RUN  v4.1.2 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/cookie-es

 ✓ test/set-cookie-parser.test.ts (36 tests) 7ms

 Test Files  1 passed (1)
      Tests  36 passed (36)
   Start at  22:24:21
   Duration  345ms (transform 72ms, setup 0ms, import 166ms, tests 7ms, environment 0ms)
````

Fails on the bug:

````

 Test Files  1 failed (1)
      Tests  1 failed | 35 passed (36)
   Start at  22:24:23
   Duration  430ms (transform 79ms, setup 0ms, import 201ms, tests 13ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/set-cookie-parser.test.ts > parseSetCookie > should ignore path attribute of exactly 1025 octets (RFC 6265bis)
AssertionError: expected { name: 'foo', value: 'bar', …(1) } to strictly equal { name: 'foo', value: 'bar' }

- Expected
+ Received

  {
    "name": "foo",
+   "path": "/xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
    "value": "bar",
  }

 ❯ test/set-cookie-parser.test.ts:236:53
    234|   it("should ignore path attribute of exactly 1025 octets (RFC 6265bis…
    235|     const path = "/" + "x".repeat(1024); // "/" (1) + 1024 = 1025
    236|     expect(parseSetCookie(`foo=bar; Path=${path}`)).toStrictEqual({
       |                                                     ^
    237|       name: "foo",
    238|       value: "bar",

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/split-cookies-string.test.ts (26 tests) 19ms
 ✓ test/set-cookie-parser.test.ts (36 tests) 18ms
 ✓ test/cookie-serialize.test.ts (66 tests) 32ms

 Test Files  4 passed (4)
      Tests  146 passed (146)
   Start at  22:24:24
   Duration  459ms (transform 249ms, setup 0ms, import 721ms, tests 85ms, environment 0ms)
````

### cookie-es `src/set-cookie/parse.ts:173` negated condition (26d522a20bc1)

Commit `a8ae096fa3c6b64889d852d088ace5e9424d706c` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly asserts that a custom decode function should be applied to values without percent-encoding, which fails on the mutated code due to a logic inversion.

The bug:

````diff
diff --git a/src/set-cookie/parse.ts b/src/set-cookie/parse.ts
index 670a3f3..acd1168 100644
--- a/src/set-cookie/parse.ts
+++ b/src/set-cookie/parse.ts
@@ -170,7 +170,7 @@ function _trim(str: string, start: number, end: number): string {
 }
 
 function _decode(value: string, decode?: ((value: string) => string) | undefined): string {
-  if (!decode && !value.includes("%")) return value;
+  if ((decode) && !value.includes("%")) return value;
   try {
     return (decode || decodeURIComponent)(value);
   } catch {
````

The test that catches it:

````diff
diff --git a/test/set-cookie-parser.test.ts b/test/set-cookie-parser.test.ts
index 92abb11..6663879 100644
--- a/test/set-cookie-parser.test.ts
+++ b/test/set-cookie-parser.test.ts
@@ -303,6 +303,13 @@ describe("parseSetCookie", () => {
     });
   });
 
+  it("should apply custom decode to values without percent-encoding", () => {
+    expect(parseSetCookie("foo=bar", { decode: (v) => v.toUpperCase() })).toStrictEqual({
+      name: "foo",
+      value: "BAR",
+    });
+  });
+
   it("should skip decode when decode is false", () => {
     expect(parseSetCookie("foo=hello%20world", { decode: false })).toStrictEqual({
       name: "foo",
````

Passes on the original:

````
 RUN  v4.1.2 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/cookie-es

 ✓ test/set-cookie-parser.test.ts (39 tests) 15ms

 Test Files  1 passed (1)
      Tests  39 passed (39)
   Start at  23:26:25
   Duration  472ms (transform 121ms, setup 0ms, import 185ms, tests 15ms, environment 0ms)
````

Fails on the bug:

````

 Test Files  1 failed (1)
      Tests  1 failed | 38 passed (39)
   Start at  23:26:27
   Duration  916ms (transform 230ms, setup 0ms, import 369ms, tests 35ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/set-cookie-parser.test.ts > parseSetCookie > should apply custom decode to values without percent-encoding
AssertionError: expected { name: 'foo', value: 'bar' } to strictly equal { name: 'foo', value: 'BAR' }

- Expected
+ Received

  {
    "name": "foo",
-   "value": "BAR",
+   "value": "bar",
  }

 ❯ test/set-cookie-parser.test.ts:307:75
    305|
    306|   it("should apply custom decode to values without percent-encoding", …
    307|     expect(parseSetCookie("foo=bar", { decode: (v) => v.toUpperCase() …
       |                                                                           ^
    308|       name: "foo",
    309|       value: "BAR",

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/cookie-parse.test.ts (18 tests) 56ms
 ✓ test/set-cookie-parser.test.ts (39 tests) 67ms
 ✓ test/cookie-serialize.test.ts (66 tests) 55ms

 Test Files  4 passed (4)
      Tests  149 passed (149)
   Start at  23:26:30
   Duration  1.47s (transform 1.00s, setup 0ms, import 1.90s, tests 229ms, environment 1ms)
````

### cookie-es `src/cookie/parse.ts:48` boundary number (2ca02fad6f2b)

Commit `d0f8788fb725b558a0c97bda8eddea140e5e96de` on `testimony/repairs`. Attempts: 2. Reviewed by google:gemini-3.5-flash-lite: The test correctly catches an infinite loop / backtracking bug caused by the mutation when parsing a cookie string with an empty name immediately following a malformed pair.

The bug:

````diff
diff --git a/src/cookie/parse.ts b/src/cookie/parse.ts
index 71ab279..f69faa9 100644
--- a/src/cookie/parse.ts
+++ b/src/cookie/parse.ts
@@ -45,7 +45,7 @@ export function parse(str: string, options?: CookieParseOptions): Cookies | Mult
 
     if (eqIdx > endIdx) {
       // backtrack on prior semicolon
-      index = str.lastIndexOf(";", eqIdx - 1) + 1;
+      index = str.lastIndexOf(";", eqIdx - 2) + 1;
       continue;
     }
````

The test that catches it:

````diff
diff --git a/test/cookie-parse.test.ts b/test/cookie-parse.test.ts
index f63005b..0799373 100644
--- a/test/cookie-parse.test.ts
+++ b/test/cookie-parse.test.ts
@@ -53,6 +53,29 @@ describe("cookie.parse(str)", () => {
     expect(parse("fizz; foo=; bar=baz")).toEqual({ foo: "", bar: "baz" });
   });
 
+  it("should parse an empty-name cookie that follows a pair without `=`", () => {
+    // Fails deterministically, instead of hanging, if the parser stops advancing:
+    // far more searches are allowed than these short headers could ever need.
+    class BoundedString extends String {
+      searches = 0;
+      #count() {
+        if (++this.searches > 1000) throw new Error(`parse() is stuck on "${this}"`);
+      }
+      override indexOf(search: string, position?: number) {
+        this.#count();
+        return super.indexOf(search, position);
+      }
+      override lastIndexOf(search: string, position?: number) {
+        this.#count();
+        return super.lastIndexOf(search, position);
+      }
+    }
+    const parseBounded = (str: string) => parse(new BoundedString(str) as unknown as string);
+
+    expect(parseBounded("fizz;=bar")).toEqual({ "": "bar" });
+    expect(parseBounded("foo=1; fizz;=bar; baz=2")).toEqual({ foo: "1", "": "bar", baz: "2" });
+  });
+
   it("should not add any key for trailing pairs without `=`", () => {
     expect(parse("fizz")).toEqual({});
     expect(parse("foo=bar; fizz; buzz")).toEqual({ foo: "bar" });
````

Passes on the original:

````
 RUN  v4.1.2 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/cookie-es

 ✓ test/cookie-parse.test.ts (16 tests) 9ms

 Test Files  1 passed (1)
      Tests  16 passed (16)
   Start at  19:08:48
   Duration  422ms (transform 85ms, setup 0ms, import 236ms, tests 9ms, environment 0ms)
````

Fails on the bug:

````
     ✓ should not add any key for trailing pairs without `=` 0ms
     ✓ should ignore duplicate cookies 0ms
     ✓ should return array for duplicate cookies when `allowMultiple` is set 0ms
       ✓ should specify alternative value decoder 0ms
       ✓ parse filter key 0ms

 Test Files  1 failed (1)
      Tests  1 failed | 15 passed (16)
   Start at  19:08:49
   Duration  419ms (transform 76ms, setup 0ms, import 222ms, tests 8ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/cookie-parse.test.ts > cookie.parse(str) > should parse an empty-name cookie that follows a pair without `=`
Error: parse() is stuck on "fizz;=bar"
 ❯ BoundedString.#count test/cookie-parse.test.ts:62:43
     60|       searches = 0;
     61|       #count() {
     62|         if (++this.searches > 1000) throw new Error(`parse() is stuck …
       |                                           ^
     63|       }
     64|       override indexOf(search: string, position?: number) {
 ❯ BoundedString.indexOf test/cookie-parse.test.ts:65:14
 ❯ endIndex src/_utils.ts:10:21
 ❯ parse src/cookie/parse.ts:44:20
 ❯ parseBounded test/cookie-parse.test.ts:73:43
 ❯ test/cookie-parse.test.ts:75:12

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/split-cookies-string.test.ts (26 tests) 10ms
 ✓ test/set-cookie-parser.test.ts (33 tests) 10ms
 ✓ test/cookie-serialize.test.ts (64 tests) 16ms

 Test Files  4 passed (4)
      Tests  139 passed (139)
   Start at  19:08:50
   Duration  464ms (transform 268ms, setup 0ms, import 848ms, tests 44ms, environment 0ms)
````

### cookie-es `src/set-cookie/parse.ts:54` boundary number (5827b93c321f)

Commit `b3e9a00a87b9533b23b250d94025cc0bd41314ea` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly targets the exact boundary condition specified in the RFC (4096 vs 4097 octets) to catch the off-by-one mutation.

The bug:

````diff
diff --git a/src/set-cookie/parse.ts b/src/set-cookie/parse.ts
index 670a3f3..15776a5 100644
--- a/src/set-cookie/parse.ts
+++ b/src/set-cookie/parse.ts
@@ -51,7 +51,7 @@ export function parseSetCookie(
   if (!name && !value) return undefined;
 
   // RFC 6265bis sec 5.6 step 5: reject if name+value exceeds 4096 octets
-  if (name.length + value.length > 4096) return undefined;
+  if (name.length + value.length > 4097) return undefined;
 
   if (options?.decode !== false) {
     value = _decode(value, options?.decode);
````

The test that catches it:

````diff
diff --git a/test/set-cookie-parser.test.ts b/test/set-cookie-parser.test.ts
index d7dbf6a..9a2f711 100644
--- a/test/set-cookie-parser.test.ts
+++ b/test/set-cookie-parser.test.ts
@@ -199,6 +199,11 @@ describe("parseSetCookie", () => {
     expect(parseSetCookie(`foo=${longValue}`)).toBeUndefined();
   });
 
+  it("should reject Set-Cookie when name+value is exactly 4097 octets (RFC 6265bis)", () => {
+    const value = "x".repeat(4094); // "foo" (3) + value (4094) = 4097
+    expect(parseSetCookie(`foo=${value}`)).toBeUndefined();
+  });
+
   it("should accept Set-Cookie when name+value is exactly 4096 octets (RFC 6265bis)", () => {
     const value = "x".repeat(4093); // "foo" (3) + value (4093) = 4096
     const result = parseSetCookie(`foo=${value}`);
````

Passes on the original:

````
 RUN  v4.1.2 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/cookie-es

 ✓ test/set-cookie-parser.test.ts (34 tests) 16ms

 Test Files  1 passed (1)
      Tests  34 passed (34)
   Start at  22:08:41
   Duration  403ms (transform 75ms, setup 0ms, import 207ms, tests 16ms, environment 0ms)
````

Fails on the bug:

````

 Test Files  1 failed (1)
      Tests  1 failed | 33 passed (34)
   Start at  22:08:42
   Duration  433ms (transform 73ms, setup 0ms, import 212ms, tests 21ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/set-cookie-parser.test.ts > parseSetCookie > should reject Set-Cookie when name+value is exactly 4097 octets (RFC 6265bis)
AssertionError: expected { name: 'foo', …(1) } to be undefined

- Expected:
undefined

+ Received:
{
  "name": "foo",
  "value": "xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
}

 ❯ test/set-cookie-parser.test.ts:204:44
    202|   it("should reject Set-Cookie when name+value is exactly 4097 octets …
    203|     const value = "x".repeat(4094); // "foo" (3) + value (4094) = 4097
    204|     expect(parseSetCookie(`foo=${value}`)).toBeUndefined();
       |                                            ^
    205|   });
    206|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/split-cookies-string.test.ts (26 tests) 8ms
 ✓ test/set-cookie-parser.test.ts (34 tests) 12ms
 ✓ test/cookie-serialize.test.ts (66 tests) 11ms

 Test Files  4 passed (4)
      Tests  144 passed (144)
   Start at  22:08:44
   Duration  452ms (transform 250ms, setup 0ms, import 741ms, tests 38ms, environment 0ms)
````

### cookie-es `src/set-cookie/parse.ts:168` arithmetic (6cabef687ef6)

Commit `9402a6623c0fadbf1274df7a1bc37aa2ecfc60aa` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly checks that trailing tabs are trimmed from cookie attribute values like path, exposing the off-by-one index bug in the mutation.

The bug:

````diff
diff --git a/src/set-cookie/parse.ts b/src/set-cookie/parse.ts
index 670a3f3..ba1c162 100644
--- a/src/set-cookie/parse.ts
+++ b/src/set-cookie/parse.ts
@@ -165,7 +165,7 @@ function _trim(str: string, start: number, end: number): string {
   let s = start;
   let e = end;
   while (s < e && (str.charCodeAt(s) === 0x20 || str.charCodeAt(s) === 0x09)) s++;
-  while (e > s && (str.charCodeAt(e - 1) === 0x20 || str.charCodeAt(e - 1) === 0x09)) e--;
+  while (e > s && (str.charCodeAt(e - 1) === 0x20 || str.charCodeAt(e + 1) === 0x09)) e--;
   return str.slice(s, e);
 }
````

The test that catches it:

````diff
diff --git a/test/set-cookie-parser.test.ts b/test/set-cookie-parser.test.ts
index 91bd8b7..92abb11 100644
--- a/test/set-cookie-parser.test.ts
+++ b/test/set-cookie-parser.test.ts
@@ -95,6 +95,14 @@ describe("parseSetCookie", () => {
     });
   });
 
+  it("should trim tabs around names and values", () => {
+    expect(parseSetCookie("\tfoo\t=\tbar\t;\tPath\t=\t/foo\t")).toStrictEqual({
+      name: "foo",
+      value: "bar",
+      path: "/foo",
+    });
+  });
+
   it("should default unknown sameSite values to lax (RFC 6265bis)", () => {
     expect(parseSetCookie("foo=bar; SameSite=Invalid")).toStrictEqual({
       name: "foo",
````

Passes on the original:

````
 RUN  v4.1.2 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/cookie-es

 ✓ test/set-cookie-parser.test.ts (38 tests) 9ms

 Test Files  1 passed (1)
      Tests  38 passed (38)
   Start at  23:19:48
   Duration  328ms (transform 60ms, setup 0ms, import 172ms, tests 9ms, environment 0ms)
````

Fails on the bug:

````
 Test Files  1 failed (1)
      Tests  1 failed | 37 passed (38)
   Start at  23:19:49
   Duration  370ms (transform 62ms, setup 0ms, import 179ms, tests 12ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/set-cookie-parser.test.ts > parseSetCookie > should trim tabs around names and values
AssertionError: expected { name: 'foo', value: 'bar', …(1) } to strictly equal { name: 'foo', value: 'bar', …(1) }

- Expected
+ Received

  {
    "name": "foo",
-   "path": "/foo",
+   "path": "/foo	",
    "value": "bar",
  }

 ❯ test/set-cookie-parser.test.ts:99:65
     97|
     98|   it("should trim tabs around names and values", () => {
     99|     expect(parseSetCookie("\tfoo\t=\tbar\t;\tPath\t=\t/foo\t")).toStri…
       |                                                                 ^
    100|       name: "foo",
    101|       value: "bar",

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/split-cookies-string.test.ts (26 tests) 12ms
 ✓ test/set-cookie-parser.test.ts (38 tests) 18ms
 ✓ test/cookie-serialize.test.ts (66 tests) 25ms

 Test Files  4 passed (4)
      Tests  148 passed (148)
   Start at  23:19:50
   Duration  407ms (transform 267ms, setup 0ms, import 712ms, tests 67ms, environment 0ms)
````

### cookie-es `src/set-cookie/split.ts:54` boundary number (8a21e99256d0)

Commit `b6b537599c0515ff9ab5e66595d1ae0c9fe38e35` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly checks standard behavior for splitting cookies joined by a comma without whitespace, and fails on the mutation because the mutated code incorrectly skips an extra character ('b').

The bug:

````diff
diff --git a/src/set-cookie/split.ts b/src/set-cookie/split.ts
index 21a458f..c9c76c1 100644
--- a/src/set-cookie/split.ts
+++ b/src/set-cookie/split.ts
@@ -51,7 +51,7 @@ export function splitSetCookieString(cookiesString: string | string[]): string[]
       if (ch === ",") {
         // ',' is a cookie separator if we have later first '=', not ';' or ','
         lastComma = pos;
-        pos += 1;
+        pos += 2;
 
         skipWhitespace();
         nextStart = pos;
````

The test that catches it:

````diff
diff --git a/test/split-cookies-string.test.ts b/test/split-cookies-string.test.ts
index 57ed52e..4d096b6 100644
--- a/test/split-cookies-string.test.ts
+++ b/test/split-cookies-string.test.ts
@@ -187,6 +187,11 @@ describe("splitSetCookieString", function () {
     expect(actual).toStrictEqual(["a=1", "b=2"]);
   });
 
+  it("should split cookies joined by a comma without whitespace", function () {
+    const actual = splitSetCookieString("a=1,b=2");
+    expect(actual).toStrictEqual(["a=1", "b=2"]);
+  });
+
   it("should return empty array for non-string input", function () {
     // @ts-expect-error testing invalid input
     expect(splitSetCookieString(123)).toStrictEqual([]);
````

Passes on the original:

````
 RUN  v4.1.2 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/cookie-es

 ✓ test/split-cookies-string.test.ts (27 tests) 7ms

 Test Files  1 passed (1)
      Tests  27 passed (27)
   Start at  23:36:30
   Duration  359ms (transform 73ms, setup 0ms, import 196ms, tests 7ms, environment 0ms)
````

Fails on the bug:

````

 Test Files  1 failed (1)
      Tests  1 failed | 26 passed (27)
   Start at  23:36:31
   Duration  430ms (transform 70ms, setup 0ms, import 206ms, tests 24ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/split-cookies-string.test.ts > splitSetCookieString > should split cookies joined by a comma without whitespace
AssertionError: expected [ 'a=1', '=2' ] to strictly equal [ 'a=1', 'b=2' ]

- Expected
+ Received

  [
    "a=1",
-   "b=2",
+   "=2",
  ]

 ❯ test/split-cookies-string.test.ts:192:20
    190|   it("should split cookies joined by a comma without whitespace", func…
    191|     const actual = splitSetCookieString("a=1,b=2");
    192|     expect(actual).toStrictEqual(["a=1", "b=2"]);
       |                    ^
    193|   });
    194|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/split-cookies-string.test.ts (27 tests) 7ms
 ✓ test/set-cookie-parser.test.ts (39 tests) 11ms
 ✓ test/cookie-serialize.test.ts (66 tests) 16ms

 Test Files  4 passed (4)
      Tests  150 passed (150)
   Start at  23:36:32
   Duration  379ms (transform 196ms, setup 0ms, import 604ms, tests 42ms, environment 0ms)
````

### cookie-es `src/cookie/serialize.ts:193` boundary number (98197eb6d576)

Commit `4003fccf2b014ed46d7f20eed482f3ce18d58b0e` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly targets the mutation by checking boundary length for '__Host-a' (length 8), which fails the mutated length check of > 8.

The bug:

````diff
diff --git a/src/cookie/serialize.ts b/src/cookie/serialize.ts
index db95430..97cf5c4 100644
--- a/src/cookie/serialize.ts
+++ b/src/cookie/serialize.ts
@@ -190,7 +190,7 @@ export function serialize(
 
   // RFC 6265bis sec 4.1.3.2: __Host- prefix validation
   if (
-    cookie.name.length > 7 &&
+    cookie.name.length > 8 &&
     cookie.name.charCodeAt(0) === 95 /* _ */ &&
     cookie.name.charCodeAt(1) === 95 /* _ */ &&
     cookie.name.toLowerCase().startsWith("__host-")
````

The test that catches it:

````diff
diff --git a/test/cookie-serialize.test.ts b/test/cookie-serialize.test.ts
index 62688d2..8c2338a 100644
--- a/test/cookie-serialize.test.ts
+++ b/test/cookie-serialize.test.ts
@@ -305,6 +305,15 @@ describe("serialize(name, value, options)", () => {
       expect(() => serialize("__Host-SID", "abc123", { secure: true, path: "/" })).not.toThrow();
     });
 
+    it("should validate __Host- cookie with a single character after the prefix", () => {
+      expect(() => serialize("__Host-a", "abc123", { secure: true })).toThrow(
+        /__Host- cookies must have Path=\//,
+      );
+      expect(() =>
+        serialize("__Host-a", "abc123", { secure: true, path: "/", domain: "example.com" }),
+      ).toThrow(/__Host- cookies must not have a Domain attribute/);
+    });
+
     it("should validate __Host- prefix case-insensitively", () => {
       expect(() => serialize("__host-SID", "abc123")).toThrow();
     });
````

Passes on the original:

````
 RUN  v4.1.2 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/cookie-es

 ✓ test/cookie-serialize.test.ts (66 tests) 16ms

 Test Files  1 passed (1)
      Tests  66 passed (66)
   Start at  20:58:13
   Duration  451ms (transform 93ms, setup 0ms, import 220ms, tests 16ms, environment 0ms)
````

Fails on the bug:

````
     ✓ should serialize SetCookie with all attributes 0ms
     ✓ should serialize SetCookie with custom encoder 0ms
     ✓ should not confuse options object with SetCookie object 0ms

 Test Files  1 failed (1)
      Tests  1 failed | 65 passed (66)
   Start at  20:58:14
   Duration  485ms (transform 101ms, setup 0ms, import 232ms, tests 20ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/cookie-serialize.test.ts > serialize(name, value, options) > __Host- prefix validation (RFC 6265bis) > should validate __Host- cookie with a single character after the prefix
AssertionError: expected [Function] to throw an error

- Expected:
null

+ Received:
undefined

 ❯ test/cookie-serialize.test.ts:309:71
    307|
    308|     it("should validate __Host- cookie with a single character after t…
    309|       expect(() => serialize("__Host-a", "abc123", { secure: true })).…
       |                                                                       ^
    310|         /__Host- cookies must have Path=\//,
    311|       );

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/split-cookies-string.test.ts (26 tests) 10ms
 ✓ test/set-cookie-parser.test.ts (33 tests) 17ms
 ✓ test/cookie-serialize.test.ts (66 tests) 25ms

 Test Files  4 passed (4)
      Tests  143 passed (143)
   Start at  20:58:16
   Duration  543ms (transform 403ms, setup 0ms, import 907ms, tests 63ms, environment 0ms)
````

### cookie-es `src/cookie/parse.ts:42` boundary number (9b51e402594c)

Commit `513eca285b8d70e5fa93f96761e37d1a698f3e35` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly checks that cookie pairs without an equals sign are ignored, catching the mutation where `eqIdx === -1` was incorrectly changed to `eqIdx === -2`.

The bug:

````diff
diff --git a/src/cookie/parse.ts b/src/cookie/parse.ts
index 71ab279..a01d806 100644
--- a/src/cookie/parse.ts
+++ b/src/cookie/parse.ts
@@ -39,7 +39,7 @@ export function parse(str: string, options?: CookieParseOptions): Cookies | Mult
 
   do {
     const eqIdx = eqIndex(str, index, len);
-    if (eqIdx === -1) break; // No more cookie pairs.
+    if (eqIdx === -2) break; // No more cookie pairs.
 
     const endIdx = endIndex(str, index, len);
````

The test that catches it:

````diff
diff --git a/test/cookie-parse.test.ts b/test/cookie-parse.test.ts
index e216049..42dc3ea 100644
--- a/test/cookie-parse.test.ts
+++ b/test/cookie-parse.test.ts
@@ -49,6 +49,11 @@ describe("cookie.parse(str)", () => {
     expect(parse("  fizz; foo=  bar")).toMatchObject({ foo: "bar" });
   });
 
+  it("should not add any key for trailing pairs without `=`", () => {
+    expect(parse("fizz")).toEqual({});
+    expect(parse("foo=bar; fizz; buzz")).toEqual({ foo: "bar" });
+  });
+
   it("should ignore duplicate cookies", () => {
     expect(parse("foo=%1;bar=bar;foo=boo")).toMatchObject({
       foo: "%1",
````

Passes on the original:

````
 RUN  v4.1.2 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/cookie-es

 ✓ test/cookie-parse.test.ts (14 tests) 17ms

 Test Files  1 passed (1)
      Tests  14 passed (14)
   Start at  19:00:19
   Duration  792ms (transform 166ms, setup 0ms, import 279ms, tests 17ms, environment 0ms)
````

Fails on the bug:

````
       ✓ parse filter key 1ms

 Test Files  1 failed (1)
      Tests  1 failed | 13 passed (14)
   Start at  19:00:22
   Duration  792ms (transform 171ms, setup 0ms, import 283ms, tests 31ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/cookie-parse.test.ts > cookie.parse(str) > should not add any key for trailing pairs without `=`
AssertionError: expected { fiz: 'fizz' } to deeply equal {}

- Expected
+ Received

- {}
+ {
+   "fiz": "fizz",
+ }

 ❯ test/cookie-parse.test.ts:53:27
     51|
     52|   it("should not add any key for trailing pairs without `=`", () => {
     53|     expect(parse("fizz")).toEqual({});
       |                           ^
     54|     expect(parse("foo=bar; fizz; buzz")).toEqual({ foo: "bar" });
     55|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/split-cookies-string.test.ts (26 tests) 25ms
 ✓ test/set-cookie-parser.test.ts (33 tests) 36ms
 ✓ test/cookie-serialize.test.ts (64 tests) 46ms

 Test Files  4 passed (4)
      Tests  137 passed (137)
   Start at  19:00:24
   Duration  1.24s (transform 762ms, setup 0ms, import 1.56s, tests 135ms, environment 1ms)
````

### cookie-es `src/set-cookie/parse.ts:122` arithmetic (a3adbb9a622a)

Commit `abd5bebe4191ec7f5c7bf4e8db9c50f38ecf45e3` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test effectively verifies that valid future expiration dates within the 400-day limit are correctly preserved rather than incorrectly capped by the mutated subtraction logic.

The bug:

````diff
diff --git a/src/set-cookie/parse.ts b/src/set-cookie/parse.ts
index 670a3f3..b5de844 100644
--- a/src/set-cookie/parse.ts
+++ b/src/set-cookie/parse.ts
@@ -119,7 +119,7 @@ export function parseSetCookie(
           const date = new Date(val);
           if (Number.isFinite(date.valueOf())) {
             // RFC 6265bis sec 5.5: cap to 400 days from now
-            const maxDate = new Date(Date.now() + COOKIE_MAX_AGE_LIMIT * 1000);
+            const maxDate = new Date(Date.now() - COOKIE_MAX_AGE_LIMIT * 1000);
             setCookie.expires = date > maxDate ? maxDate : date;
           }
           break;
````

The test that catches it:

````diff
diff --git a/test/set-cookie-parser.test.ts b/test/set-cookie-parser.test.ts
index d3d9b52..91bd8b7 100644
--- a/test/set-cookie-parser.test.ts
+++ b/test/set-cookie-parser.test.ts
@@ -261,6 +261,12 @@ describe("parseSetCookie", () => {
     expect(result?.expires!.getTime()).toBeLessThanOrEqual(maxDate.getTime());
   });
 
+  it("should keep a future Expires within the 400 day limit unchanged (RFC 6265bis)", () => {
+    const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toUTCString();
+    const result = parseSetCookie(`foo=bar; Expires=${expires}`);
+    expect(result?.expires?.toUTCString()).toBe(expires);
+  });
+
   it("should return undefined for forbidden cookie names", () => {
     expect(parseSetCookie("__proto__=evil")).toBeUndefined();
     expect(parseSetCookie("constructor=evil")).toBeUndefined();
````

Passes on the original:

````
 RUN  v4.1.2 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/cookie-es

 ✓ test/set-cookie-parser.test.ts (37 tests) 26ms

 Test Files  1 passed (1)
      Tests  37 passed (37)
   Start at  22:56:33
   Duration  941ms (transform 243ms, setup 0ms, import 374ms, tests 26ms, environment 0ms)
````

Fails on the bug:

````
     ✓ should skip forbidden attribute keys 0ms
     ✓ should store unknown attributes on cookie object 0ms
     ✓ should decode values by default 0ms
     ✓ should skip decode when decode is false 0ms
     ✓ should return undefined when both name and value are empty 0ms
     ✓ should parse cookie with empty name but non-empty value 0ms

 Test Files  1 failed (1)
      Tests  1 failed | 36 passed (37)
   Start at  22:56:36
   Duration  954ms (transform 246ms, setup 0ms, import 401ms, tests 41ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/set-cookie-parser.test.ts > parseSetCookie > should keep a future Expires within the 400 day limit unchanged (RFC 6265bis)
AssertionError: expected 'Tue, 18 Nov 2025 17:26:37 GMT' to be 'Fri, 22 Jan 2027 17:26:37 GMT' // Object.is equality

Expected: "Fri, 22 Jan 2027 17:26:37 GMT"
Received: "Tue, 18 Nov 2025 17:26:37 GMT"

 ❯ test/set-cookie-parser.test.ts:267:44
    265|     const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).to…
    266|     const result = parseSetCookie(`foo=bar; Expires=${expires}`);
    267|     expect(result?.expires?.toUTCString()).toBe(expires);
       |                                            ^
    268|   });
    269|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/split-cookies-string.test.ts (26 tests) 23ms
 ✓ test/set-cookie-parser.test.ts (37 tests) 39ms
 ✓ test/cookie-serialize.test.ts (66 tests) 51ms

 Test Files  4 passed (4)
      Tests  147 passed (147)
   Start at  22:56:39
   Duration  1.18s (transform 921ms, setup 0ms, import 1.67s, tests 136ms, environment 1ms)
````

### cookie-es `src/cookie/parse.ts:55` boundary number (a8a46bdb91e5)

Commit `5797f76544cf1d5cbe27e500c426a665be2744a3` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly targets the mutation by verifying that advancing past a filtered cookie skips the correct number of characters, ensuring the next cookie's key is parsed fully.

The bug:

````diff
diff --git a/src/cookie/parse.ts b/src/cookie/parse.ts
index 71ab279..7d1bee2 100644
--- a/src/cookie/parse.ts
+++ b/src/cookie/parse.ts
@@ -52,7 +52,7 @@ export function parse(str: string, options?: CookieParseOptions): Cookies | Mult
     const key = valueSlice(str, index, eqIdx);
 
     if (options?.filter && !options.filter(key)) {
-      index = endIdx + 1;
+      index = endIdx + 2;
       continue;
     }
````

The test that catches it:

````diff
diff --git a/test/cookie-parse.test.ts b/test/cookie-parse.test.ts
index 45011a9..2c4ac16 100644
--- a/test/cookie-parse.test.ts
+++ b/test/cookie-parse.test.ts
@@ -137,6 +137,11 @@ describe("cookie.parse(str, options)", () => {
       expect(parse("a=1;b=2")).toEqual({ a: "1", b: "2" });
     });
 
+    it("should keep the full name of a cookie that directly follows a filtered one", () => {
+      const filter = (key: string) => key !== "skip";
+      expect(parse("skip=1;foo=bar", { filter })).toEqual({ foo: "bar" });
+    });
+
     it("should skip a filtered cookie whose value is empty or ends with `=`", () => {
       const filter = (key: string) => key !== "skip";
       expect(parse("skip=; a=1", { filter })).toEqual({ a: "1" });
````

Passes on the original:

````
 RUN  v4.1.2 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/cookie-es

 ✓ test/cookie-parse.test.ts (18 tests) 9ms

 Test Files  1 passed (1)
      Tests  18 passed (18)
   Start at  19:28:31
   Duration  413ms (transform 84ms, setup 0ms, import 203ms, tests 9ms, environment 0ms)
````

Fails on the bug:

````
       ✓ should skip a filtered cookie whose value is empty or ends with `=` 0ms

 Test Files  1 failed (1)
      Tests  1 failed | 17 passed (18)
   Start at  19:28:33
   Duration  465ms (transform 88ms, setup 0ms, import 242ms, tests 14ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/cookie-parse.test.ts > cookie.parse(str, options) > with "decode" option > should keep the full name of a cookie that directly follows a filtered one
AssertionError: expected { oo: 'bar' } to deeply equal { foo: 'bar' }

- Expected
+ Received

  {
-   "foo": "bar",
+   "oo": "bar",
  }

 ❯ test/cookie-parse.test.ts:142:51
    140|     it("should keep the full name of a cookie that directly follows a …
    141|       const filter = (key: string) => key !== "skip";
    142|       expect(parse("skip=1;foo=bar", { filter })).toEqual({ foo: "bar"…
       |                                                   ^
    143|     });
    144|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/cookie-parse.test.ts (18 tests) 13ms
 ✓ test/set-cookie-parser.test.ts (33 tests) 15ms
 ✓ test/cookie-serialize.test.ts (64 tests) 23ms

 Test Files  4 passed (4)
      Tests  141 passed (141)
   Start at  19:28:34
   Duration  552ms (transform 380ms, setup 0ms, import 966ms, tests 63ms, environment 1ms)
````

### cookie-es `src/set-cookie/parse.ts:83` comparison (bdd82845a7ea)

Commit `e8f73b9b47ce234b0a499fe7cc70d8e2eae5f545` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies the boundary condition specified in RFC 6265bis where attribute values of exactly 1024 octets are accepted.

The bug:

````diff
diff --git a/src/set-cookie/parse.ts b/src/set-cookie/parse.ts
index 670a3f3..8efaa67 100644
--- a/src/set-cookie/parse.ts
+++ b/src/set-cookie/parse.ts
@@ -80,7 +80,7 @@ export function parseSetCookie(
     const val = attrEqIdx === -1 ? undefined : _trim(str, attrEqIdx + 1, endIdx);
 
     // RFC 6265bis sec 5.6: ignore attribute values exceeding 1024 octets
-    if (val === undefined || val.length <= 1024) {
+    if (val === undefined || val.length < 1024) {
       switch (attr.toLowerCase()) {
         case "httponly": {
           setCookie.httpOnly = true;
````

The test that catches it:

````diff
diff --git a/test/set-cookie-parser.test.ts b/test/set-cookie-parser.test.ts
index 9a2f711..03fe0c1 100644
--- a/test/set-cookie-parser.test.ts
+++ b/test/set-cookie-parser.test.ts
@@ -225,6 +225,12 @@ describe("parseSetCookie", () => {
     expect(result?.path).toBeUndefined();
   });
 
+  it("should accept path attribute of exactly 1024 octets (RFC 6265bis)", () => {
+    const path = "/" + "x".repeat(1023); // "/" (1) + 1023 = 1024
+    const result = parseSetCookie(`foo=bar; Path=${path}`);
+    expect(result?.path).toBe(path);
+  });
+
   it("should lowercase domain value (RFC 6265bis)", () => {
     const result = parseSetCookie("foo=bar; Domain=Example.COM");
     expect(result?.domain).toBe("example.com");
````

Passes on the original:

````
 RUN  v4.1.2 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/cookie-es

 ✓ test/set-cookie-parser.test.ts (35 tests) 8ms

 Test Files  1 passed (1)
      Tests  35 passed (35)
   Start at  22:23:26
   Duration  358ms (transform 69ms, setup 0ms, import 170ms, tests 8ms, environment 0ms)
````

Fails on the bug:

````
     ✓ should skip decode when decode is false 0ms
     ✓ should return undefined when both name and value are empty 0ms
     ✓ should parse cookie with empty name but non-empty value 0ms

 Test Files  1 failed (1)
      Tests  1 failed | 34 passed (35)
   Start at  22:23:27
   Duration  392ms (transform 64ms, setup 0ms, import 193ms, tests 10ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/set-cookie-parser.test.ts > parseSetCookie > should accept path attribute of exactly 1024 octets (RFC 6265bis)
AssertionError: expected undefined to be '/xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx…' // Object.is equality

- Expected:
"/xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"

+ Received:
undefined

 ❯ test/set-cookie-parser.test.ts:231:26
    229|     const path = "/" + "x".repeat(1023); // "/" (1) + 1023 = 1024
    230|     const result = parseSetCookie(`foo=bar; Path=${path}`);
    231|     expect(result?.path).toBe(path);
       |                          ^
    232|   });
    233|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/split-cookies-string.test.ts (26 tests) 9ms
 ✓ test/set-cookie-parser.test.ts (35 tests) 10ms
 ✓ test/cookie-serialize.test.ts (66 tests) 13ms

 Test Files  4 passed (4)
      Tests  145 passed (145)
   Start at  22:23:28
   Duration  419ms (transform 268ms, setup 0ms, import 685ms, tests 40ms, environment 0ms)
````

### cookie-es `src/cookie/serialize.ts:180` logical (be2a0df4e0b1)

Commit `b4d073bbe553d6b43532d9d7aba5553526ae2637` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly checks that cookies starting with '__Secure-' or '__Host-' without anything else after the prefix do not incorrectly trigger the Secure attribute requirement, which the mutation incorrectly enforces due to a logical operator change.

The bug:

````diff
diff --git a/src/cookie/serialize.ts b/src/cookie/serialize.ts
index db95430..e5844af 100644
--- a/src/cookie/serialize.ts
+++ b/src/cookie/serialize.ts
@@ -178,7 +178,7 @@ export function serialize(
     // RFC 6265bis sec 4.1.3: __Secure- prefix requires Secure
     if (
       cookie.name.length > 9 &&
-      cookie.name.charCodeAt(0) === 95 /* _ */ &&
+      cookie.name.charCodeAt(0) === 95 /* _ */ ||
       cookie.name.charCodeAt(1) === 95 /* _ */
     ) {
       const nameLower = cookie.name.toLowerCase();
````

The test that catches it:

````diff
diff --git a/test/cookie-serialize.test.ts b/test/cookie-serialize.test.ts
index 4549ca8..62688d2 100644
--- a/test/cookie-serialize.test.ts
+++ b/test/cookie-serialize.test.ts
@@ -272,6 +272,11 @@ describe("serialize(name, value, options)", () => {
       expect(() => serialize("__Secure-SID", "abc123", { secure: true })).not.toThrow();
     });
 
+    it("should not require Secure for a bare prefix with nothing after it", () => {
+      expect(serialize("__Secure-", "abc123")).toBe("__Secure-=abc123");
+      expect(serialize("__Host-", "abc123")).toBe("__Host-=abc123");
+    });
+
     it("should validate __Secure- prefix case-insensitively", () => {
       expect(() => serialize("__secure-SID", "abc123")).toThrow();
     });
````

Passes on the original:

````
 RUN  v4.1.2 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/cookie-es

 ✓ test/cookie-serialize.test.ts (65 tests) 20ms

 Test Files  1 passed (1)
      Tests  65 passed (65)
   Start at  20:36:42
   Duration  480ms (transform 96ms, setup 0ms, import 231ms, tests 20ms, environment 0ms)
````

Fails on the bug:

````
     ✓ should throw for invalid cookie name 0ms
     ✓ should throw for invalid cookie value 0ms
     ✓ should use custom encode function 0ms
     ✓ should serialize from a SetCookie object 0ms
     ✓ should serialize SetCookie with options 0ms
     ✓ should serialize SetCookie with encode option 0ms
     ✓ should serialize SetCookie with all attributes 0ms
     ✓ should serialize SetCookie with custom encoder 0ms
     ✓ should not confuse options object with SetCookie object 0ms

 Test Files  1 failed (1)
      Tests  1 failed | 64 passed (65)
   Start at  20:36:43
   Duration  461ms (transform 100ms, setup 0ms, import 224ms, tests 16ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/cookie-serialize.test.ts > serialize(name, value, options) > __Secure- prefix validation (RFC 6265bis) > should not require Secure for a bare prefix with nothing after it
TypeError: __Secure- cookies must have the Secure attribute
 ❯ serialize src/cookie/serialize.ts:186:15
    184|       const nameLower = cookie.name.toLowerCase();
    185|       if (nameLower.startsWith("__secure-") || nameLower.startsWith("_…
    186|         throw new TypeError(`${cookie.name} cookies must have the Secu…
       |               ^
    187|       }
    188|     }
 ❯ test/cookie-serialize.test.ts:276:14

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/split-cookies-string.test.ts (26 tests) 13ms
 ✓ test/set-cookie-parser.test.ts (33 tests) 18ms
 ✓ test/cookie-serialize.test.ts (65 tests) 22ms

 Test Files  4 passed (4)
      Tests  142 passed (142)
   Start at  20:36:45
   Duration  599ms (transform 513ms, setup 0ms, import 1.09s, tests 64ms, environment 1ms)
````

### cookie-es `src/cookie/parse.ts:34` comparison (cce628c43424)

Commit `b4d499b091f20a17e27e920d029bcc2cdb7c8211` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that the shortest valid cookie string ('a=', length 2) is successfully parsed rather than ignored.

The bug:

````diff
diff --git a/src/cookie/parse.ts b/src/cookie/parse.ts
index 71ab279..0023e72 100644
--- a/src/cookie/parse.ts
+++ b/src/cookie/parse.ts
@@ -31,7 +31,7 @@ export function parse(str: string, options?: CookieParseOptions): Cookies | Mult
   const obj: MultiCookies = new NullObject();
   const len = str.length;
   // RFC 6265bis sec 4.1.1, RFC 2616 2.2 defines a cookie name consists of one char minimum, plus '='.
-  if (len < 2) return obj;
+  if (len <= 2) return obj;
 
   const dec = options?.decode || decode;
   const allowMultiple = options?.allowMultiple || false;
````

The test that catches it:

````diff
diff --git a/test/cookie-parse.test.ts b/test/cookie-parse.test.ts
index 9405f0d..e216049 100644
--- a/test/cookie-parse.test.ts
+++ b/test/cookie-parse.test.ts
@@ -31,6 +31,10 @@ describe("cookie.parse(str)", () => {
     expect(parse("foo= ; bar=")).toMatchObject({ foo: "", bar: "" });
   });
 
+  it("should parse the shortest cookie (one-char name, empty value)", () => {
+    expect(parse("a=")).toEqual({ a: "" });
+  });
+
   it("should URL-decode values", () => {
     expect(parse("email=%20%22%2c%3b%2f")).toMatchObject({ email: ' ",;/' });
     expect(parse("foo=%1;bar=bar")).toMatchObject({ foo: "%1", bar: "bar" });
````

Passes on the original:

````
 RUN  v4.1.2 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/cookie-es

 ✓ test/cookie-parse.test.ts (13 tests) 6ms

 Test Files  1 passed (1)
      Tests  13 passed (13)
   Start at  18:48:34
   Duration  359ms (transform 73ms, setup 0ms, import 184ms, tests 6ms, environment 0ms)
````

Fails on the bug:

````
       ✓ parse filter key 0ms

 Test Files  1 failed (1)
      Tests  1 failed | 12 passed (13)
   Start at  18:48:35
   Duration  331ms (transform 60ms, setup 0ms, import 149ms, tests 10ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/cookie-parse.test.ts > cookie.parse(str) > should parse the shortest cookie (one-char name, empty value)
AssertionError: expected {} to deeply equal { a: '' }

- Expected
+ Received

- {
-   "a": "",
- }
+ {}

 ❯ test/cookie-parse.test.ts:35:25
     33|
     34|   it("should parse the shortest cookie (one-char name, empty value)", …
     35|     expect(parse("a=")).toEqual({ a: "" });
       |                         ^
     36|   });
     37|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/split-cookies-string.test.ts (26 tests) 14ms
 ✓ test/set-cookie-parser.test.ts (33 tests) 16ms
 ✓ test/cookie-serialize.test.ts (64 tests) 20ms

 Test Files  4 passed (4)
      Tests  136 passed (136)
   Start at  18:48:36
   Duration  422ms (transform 197ms, setup 0ms, import 698ms, tests 64ms, environment 0ms)
````

### cookie-es `src/cookie/parse.ts:55` arithmetic (d1da9b6f7871)

Commit `b3a384ad3f6fbe73ba75168ad25830bbc009595d` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly catches the mutation where skipping a filtered cookie miscalculates the next parsing index, causing incorrect parsing of subsequent cookies.

The bug:

````diff
diff --git a/src/cookie/parse.ts b/src/cookie/parse.ts
index 71ab279..ef60c8a 100644
--- a/src/cookie/parse.ts
+++ b/src/cookie/parse.ts
@@ -52,7 +52,7 @@ export function parse(str: string, options?: CookieParseOptions): Cookies | Mult
     const key = valueSlice(str, index, eqIdx);
 
     if (options?.filter && !options.filter(key)) {
-      index = endIdx + 1;
+      index = endIdx - 1;
       continue;
     }
````

The test that catches it:

````diff
diff --git a/test/cookie-parse.test.ts b/test/cookie-parse.test.ts
index 0799373..45011a9 100644
--- a/test/cookie-parse.test.ts
+++ b/test/cookie-parse.test.ts
@@ -136,5 +136,11 @@ describe("cookie.parse(str, options)", () => {
 
       expect(parse("a=1;b=2")).toEqual({ a: "1", b: "2" });
     });
+
+    it("should skip a filtered cookie whose value is empty or ends with `=`", () => {
+      const filter = (key: string) => key !== "skip";
+      expect(parse("skip=; a=1", { filter })).toEqual({ a: "1" });
+      expect(parse("skip=YQ==; a=1", { filter })).toEqual({ a: "1" });
+    });
   });
 });
````

Passes on the original:

````
 RUN  v4.1.2 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/cookie-es

 ✓ test/cookie-parse.test.ts (17 tests) 11ms

 Test Files  1 passed (1)
      Tests  17 passed (17)
   Start at  19:22:18
   Duration  404ms (transform 78ms, setup 0ms, import 206ms, tests 11ms, environment 0ms)
````

Fails on the bug:

````
       × should skip a filtered cookie whose value is empty or ends with `=` 5ms

 Test Files  1 failed (1)
      Tests  1 failed | 16 passed (17)
   Start at  19:22:20
   Duration  368ms (transform 61ms, setup 0ms, import 180ms, tests 12ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/cookie-parse.test.ts > cookie.parse(str, options) > with "decode" option > should skip a filtered cookie whose value is empty or ends with `=`
AssertionError: expected { '': '', a: '1' } to deeply equal { a: '1' }

- Expected
+ Received

  {
+   "": "",
    "a": "1",
  }

 ❯ test/cookie-parse.test.ts:142:47
    140|     it("should skip a filtered cookie whose value is empty or ends wit…
    141|       const filter = (key: string) => key !== "skip";
    142|       expect(parse("skip=; a=1", { filter })).toEqual({ a: "1" });
       |                                               ^
    143|       expect(parse("skip=YQ==; a=1", { filter })).toEqual({ a: "1" });
    144|     });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/split-cookies-string.test.ts (26 tests) 9ms
 ✓ test/set-cookie-parser.test.ts (33 tests) 10ms
 ✓ test/cookie-serialize.test.ts (64 tests) 14ms

 Test Files  4 passed (4)
      Tests  140 passed (140)
   Start at  19:22:21
   Duration  421ms (transform 215ms, setup 0ms, import 616ms, tests 41ms, environment 0ms)
````

### cookie-es `src/set-cookie/split.ts:74` boundary number (dc1e73b1bd29)

Commit `80ce11d144f9657dfe465ea7b94f0fe68ad6bf6a` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly targets a change in cookie string splitting behavior when encountering consecutive commas.

The bug:

````diff
diff --git a/src/set-cookie/split.ts b/src/set-cookie/split.ts
index 21a458f..e351596 100644
--- a/src/set-cookie/split.ts
+++ b/src/set-cookie/split.ts
@@ -71,7 +71,7 @@ export function splitSetCookieString(cookiesString: string | string[]): string[]
         } else {
           // in param ',' or param separator ';',
           // we continue from that comma
-          pos = lastComma + 1;
+          pos = lastComma + 2;
         }
       } else {
         pos += 1;
````

The test that catches it:

````diff
diff --git a/test/split-cookies-string.test.ts b/test/split-cookies-string.test.ts
index 4d096b6..0882fa0 100644
--- a/test/split-cookies-string.test.ts
+++ b/test/split-cookies-string.test.ts
@@ -192,6 +192,11 @@ describe("splitSetCookieString", function () {
     expect(actual).toStrictEqual(["a=1", "b=2"]);
   });
 
+  it("should split at the second of two consecutive commas", function () {
+    const actual = splitSetCookieString("a=1,,b=2");
+    expect(actual).toStrictEqual(["a=1,", "b=2"]);
+  });
+
   it("should return empty array for non-string input", function () {
     // @ts-expect-error testing invalid input
     expect(splitSetCookieString(123)).toStrictEqual([]);
````

Passes on the original:

````
 RUN  v4.1.2 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/cookie-es

 ✓ test/split-cookies-string.test.ts (28 tests) 7ms

 Test Files  1 passed (1)
      Tests  28 passed (28)
   Start at  23:46:24
   Duration  381ms (transform 79ms, setup 0ms, import 220ms, tests 7ms, environment 0ms)
````

Fails on the bug:

````

 Test Files  1 failed (1)
      Tests  1 failed | 27 passed (28)
   Start at  23:46:25
   Duration  353ms (transform 70ms, setup 0ms, import 179ms, tests 10ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/split-cookies-string.test.ts > splitSetCookieString > should split at the second of two consecutive commas
AssertionError: expected [ 'a=1,,b=2' ] to strictly equal [ 'a=1,', 'b=2' ]

- Expected
+ Received

  [
-   "a=1,",
-   "b=2",
+   "a=1,,b=2",
  ]

 ❯ test/split-cookies-string.test.ts:197:20
    195|   it("should split at the second of two consecutive commas", function …
    196|     const actual = splitSetCookieString("a=1,,b=2");
    197|     expect(actual).toStrictEqual(["a=1,", "b=2"]);
       |                    ^
    198|   });
    199|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/split-cookies-string.test.ts (28 tests) 9ms
 ✓ test/set-cookie-parser.test.ts (39 tests) 11ms
 ✓ test/cookie-serialize.test.ts (66 tests) 21ms

 Test Files  4 passed (4)
      Tests  151 passed (151)
   Start at  23:46:26
   Duration  404ms (transform 256ms, setup 0ms, import 745ms, tests 51ms, environment 0ms)
````

### cookie-es `src/cookie/parse.ts:48` arithmetic (ec3a1cb96e8f)

Commit `3c7ed9d38b1edf8540dfbc7ed7ff50efa376a205` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly targets a specific edge case where a malformed cookie pair without an equals sign is followed by an empty-value cookie, ensuring correct backtracking behaviour.

The bug:

````diff
diff --git a/src/cookie/parse.ts b/src/cookie/parse.ts
index 71ab279..a2d669d 100644
--- a/src/cookie/parse.ts
+++ b/src/cookie/parse.ts
@@ -45,7 +45,7 @@ export function parse(str: string, options?: CookieParseOptions): Cookies | Mult
 
     if (eqIdx > endIdx) {
       // backtrack on prior semicolon
-      index = str.lastIndexOf(";", eqIdx - 1) + 1;
+      index = str.lastIndexOf(";", eqIdx + 1) + 1;
       continue;
     }
````

The test that catches it:

````diff
diff --git a/test/cookie-parse.test.ts b/test/cookie-parse.test.ts
index 42dc3ea..f63005b 100644
--- a/test/cookie-parse.test.ts
+++ b/test/cookie-parse.test.ts
@@ -49,6 +49,10 @@ describe("cookie.parse(str)", () => {
     expect(parse("  fizz; foo=  bar")).toMatchObject({ foo: "bar" });
   });
 
+  it("should keep an empty-value cookie that follows a pair without `=`", () => {
+    expect(parse("fizz; foo=; bar=baz")).toEqual({ foo: "", bar: "baz" });
+  });
+
   it("should not add any key for trailing pairs without `=`", () => {
     expect(parse("fizz")).toEqual({});
     expect(parse("foo=bar; fizz; buzz")).toEqual({ foo: "bar" });
````

Passes on the original:

````
 RUN  v4.1.2 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/cookie-es

 ✓ test/cookie-parse.test.ts (15 tests) 13ms

 Test Files  1 passed (1)
      Tests  15 passed (15)
   Start at  19:05:55
   Duration  426ms (transform 75ms, setup 0ms, import 209ms, tests 13ms, environment 0ms)
````

Fails on the bug:

````
       ✓ parse filter key 0ms

 Test Files  1 failed (1)
      Tests  1 failed | 14 passed (15)
   Start at  19:05:56
   Duration  462ms (transform 97ms, setup 0ms, import 236ms, tests 15ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/cookie-parse.test.ts > cookie.parse(str) > should keep an empty-value cookie that follows a pair without `=`
AssertionError: expected { bar: 'baz' } to deeply equal { foo: '', bar: 'baz' }

- Expected
+ Received

  {
    "bar": "baz",
-   "foo": "",
  }

 ❯ test/cookie-parse.test.ts:53:42
     51|
     52|   it("should keep an empty-value cookie that follows a pair without `=…
     53|     expect(parse("fizz; foo=; bar=baz")).toEqual({ foo: "", bar: "baz"…
       |                                          ^
     54|   });
     55|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/cookie-parse.test.ts (15 tests) 8ms
 ✓ test/set-cookie-parser.test.ts (33 tests) 9ms
 ✓ test/cookie-serialize.test.ts (64 tests) 12ms

 Test Files  4 passed (4)
      Tests  138 passed (138)
   Start at  19:05:57
   Duration  477ms (transform 290ms, setup 0ms, import 805ms, tests 36ms, environment 0ms)
````

### h3 `src/_deprecated.ts:191` removed call (03d8789da72b)

Commit `5faf3671f53510b4bef04c1df467cbf2e98fe9fa` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly checks that setting a header with an array replaces previous values rather than appending to them, catching the removal of the delete operation.

The bug:

````diff
diff --git a/src/_deprecated.ts b/src/_deprecated.ts
index e33ccaf..7823719 100644
--- a/src/_deprecated.ts
+++ b/src/_deprecated.ts
@@ -188,7 +188,7 @@ export const appendHeader: (event: H3Event, name: string, value: string | string
 /** @deprecated Please use `event.res.headers.set(name, value)` */
 export function setResponseHeader(event: H3Event, name: string, value: string | string[]): void {
   if (Array.isArray(value)) {
-    event.res.headers.delete(name);
+    ;
     for (const valueItem of value) {
       event.res.headers.append(name, valueItem);
     }
````

The test that catches it:

````diff
diff --git a/test/deprecated.test.ts b/test/deprecated.test.ts
index 7b5169b..1bcc7bf 100644
--- a/test/deprecated.test.ts
+++ b/test/deprecated.test.ts
@@ -1,4 +1,9 @@
-import { appendResponseHeader, getMethod, getRequestHeader } from "../src/index.ts";
+import {
+  appendResponseHeader,
+  getMethod,
+  getRequestHeader,
+  setResponseHeader,
+} from "../src/index.ts";
 import { describeMatrix } from "./_setup.ts";
 
 describeMatrix("deprecated utils", (ctx, { it, expect }) => {
@@ -49,4 +54,15 @@ describeMatrix("deprecated utils", (ctx, { it, expect }) => {
     const res = await ctx.fetch("/");
     expect(res.headers.getSetCookie()).toEqual(["a=1", "b=2"]);
   });
+
+  it("setResponseHeader replaces existing values with the array items", async () => {
+    ctx.app.get("/", (event) => {
+      setResponseHeader(event, "x-test", "old");
+      setResponseHeader(event, "x-test", ["foo", "bar"]);
+      return "ok";
+    });
+
+    const res = await ctx.fetch("/");
+    expect(res.headers.get("x-test")).toBe("foo, bar");
+  });
 });
````

Passes on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3502 passed | 80 skipped (3582)
   Start at  18:28:13
   Duration  9.77s (tests 56%, import 35%, transform 7%, worker 2%)

    Isolate  75 workers spawned · ~747ms startup each (spawn + environment, per file)
             at least ~2.99s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
       |   ^
     61|     // The default is dependency-free (rou3 must stay out of compiled …
     62|     // so it decides containment by pattern shape — an approximation, …

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[5/5]⎯

⎯⎯⎯⎯⎯⎯ Unhandled Errors ⎯⎯⎯⎯⎯⎯

Vitest caught 1 unhandled error during the test run.
This might cause false positive tests. Resolve unhandled errors to make sure your tests are not affected.

⎯⎯⎯⎯⎯ Uncaught Exception ⎯⎯⎯⎯⎯
Error: listen EADDRINUSE: address already in use :::55782
 ❯ Server.setupListenHandle [as _listen2] node:net:1948:16
 ❯ listenInCluster node:net:2005:12
 ❯ Server.listen node:net:2110:7
 ❯ ctx.url test/_setup.ts:72:49
     70|     });
     71|     const port = await getRandomPort();
     72|     await new Promise<void>((resolve) => server.listen(port, resolve));
       |                                                 ^
     73|     ctx.url = `http://localhost:${port}`;
     74|     ctx.fetch = (input, init = {}) => {
 ❯ test/_setup.ts:72:11
 ❯ process.processTicksAndRejections node:internal/process/task_queues:104:5

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯
Serialized Error: { code: 'EADDRINUSE', errno: -4091, syscall: 'listen', address: '::', port: 55782 }
This error originated in "test/security.test.ts" test file. It doesn't mean the error was thrown inside the file itself, but while it was running.
⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯
````

Full suite on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3502 passed | 80 skipped (3582)
   Start at  18:28:55
   Duration  10.80s (tests 62%, import 21%, transform 16%, worker 1%)

    Isolate  75 workers spawned · ~654ms startup each (spawn + environment, per file)
             at least ~2.61s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/event.ts:110` boolean (141c5ffedd3a)

Commit `badd4803699bbebcf2c9d2ee05fefaca21d17543` on `testimony/repairs`. Attempts: 2. Reviewed by google:gemini-3.5-flash-lite: The test verifies the public utility function `isEvent` correctly identifies events across module boundaries using the `H3Event.__is_event__` static property.

The bug:

````diff
diff --git a/src/event.ts b/src/event.ts
index 746ebbc..1c639db 100644
--- a/src/event.ts
+++ b/src/event.ts
@@ -107,7 +107,7 @@ export class H3Event<
   /**
    * @internal
    */
-  static __is_event__ = true;
+  static __is_event__ = false;
 
   constructor(req: ServerRequest, context?: H3EventContext, app?: H3Core) {
     // Keep `event.context` and `req.context` as the same reference so utilities
````

The test that catches it:

````diff
diff --git a/test/unit/event.test.ts b/test/unit/event.test.ts
index c0e4d91..ead7a80 100644
--- a/test/unit/event.test.ts
+++ b/test/unit/event.test.ts
@@ -1,6 +1,7 @@
-import { describe, it, expect } from "vitest";
+import { describe, it, expect, vi } from "vitest";
 import { FastURL } from "srvx";
 import { H3Event } from "../../src/event.ts";
+import { isEvent } from "../../src/utils/event.ts";
 import { getRequestIP } from "../../src/utils/request.ts";
 import {
   canonicalPathname,
@@ -97,6 +98,17 @@ describe("H3Event context reference", () => {
   });
 });
 
+describe("isEvent", () => {
+  it("recognizes an event created by another copy of h3", async () => {
+    vi.resetModules();
+    // Only the event module is loaded again, to keep the second copy cheap.
+    const other = await import("../../src/event.ts");
+    const event = new other.H3Event(new Request("http://localhost/"));
+    expect(event).not.toBeInstanceOf(H3Event); // `instanceof` alone cannot match
+    expect(isEvent(event)).toBe(true);
+  });
+});
+
 describe("canonicalPathname", () => {
   it("decodes unreserved escapes", () => {
     expect(canonicalPathname("/api/%61dmin")).toBe("/api/admin");
````

Passes on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3545 passed | 89 skipped (3634)
   Start at  21:16:48
   Duration  8.42s (tests 62%, import 29%, transform 8%, worker 1%)

    Isolate  81 workers spawned · ~530ms startup each (spawn + environment, per file)
             at least ~2.33s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
TestTimeoutError: Test timed out in 5000ms.
If this is a long-running test, pass a timeout value as the last argument or configure it globally with "testTimeout".
 ❯ test/rules/match.test.ts:60:3
     58|   });
     59|
     60|   it("the default guard never allows what rou3 `compareRoutes` forbids…
       |   ^
     61|     // The default is dependency-free (rou3 must stay out of compiled …
     62|     // so it decides containment by pattern shape — an approximation, …

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  test/unit/event.test.ts > isEvent > recognizes an event created by another copy of h3
AssertionError: expected false to be true // Object.is equality

- Expected
+ Received

- true
+ false

 ❯ test/unit/event.test.ts:108:28
    106|     const event = new other.H3Event(new Request("http://localhost/"));
    107|     expect(event).not.toBeInstanceOf(H3Event); // `instanceof` alone c…
    108|     expect(isEvent(event)).toBe(true);
       |                            ^
    109|   });
    110| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯
````

Full suite on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3545 passed | 89 skipped (3634)
   Start at  21:17:30
   Duration  9.27s (tests 59%, import 30%, transform 10%, worker 1%)

    Isolate  81 workers spawned · ~592ms startup each (spawn + environment, per file)
             at least ~2.60s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/_deprecated.ts:291` boolean (1c644198a3b1)

Commit `302cb454ac315f23f14f9f1ea0b0f59b1438be7c` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that calling the deprecated `toNodeHandler` emits a deprecation warning on its first invocation.

The bug:

````diff
diff --git a/src/_deprecated.ts b/src/_deprecated.ts
index e33ccaf..e245383 100644
--- a/src/_deprecated.ts
+++ b/src/_deprecated.ts
@@ -288,7 +288,7 @@ export const fromNodeMiddleware: (handler: NodeHandler | NodeMiddleware) => Even
 
 type SrvxToNodeHandler = (fetch: H3["fetch"]) => NodeHandler;
 
-let _toNodeHandlerWarned = false;
+let _toNodeHandlerWarned = true;
 let _srvxToNodeHandler: SrvxToNodeHandler | undefined;
 
 /**
````

The test that catches it:

````diff
diff --git a/test/unit/deprecated.test.ts b/test/unit/deprecated.test.ts
new file mode 100644
index 0000000..2bcce6b
--- /dev/null
+++ b/test/unit/deprecated.test.ts
@@ -0,0 +1,24 @@
+import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
+
+describe("deprecated toNodeHandler", () => {
+  beforeEach(() => {
+    // The warning is emitted once per module instance
+    vi.resetModules();
+  });
+
+  afterEach(() => {
+    vi.restoreAllMocks();
+  });
+
+  it("warns once about the deprecated export", async () => {
+    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
+    const { H3, toNodeHandler } = await import("../../src/index.ts");
+
+    expect(toNodeHandler(new H3())).toBeTypeOf("function");
+    expect(warnSpy).toHaveBeenCalledTimes(1);
+    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("h3/node"));
+
+    toNodeHandler(new H3());
+    expect(warnSpy).toHaveBeenCalledTimes(1);
+  });
+});
````

Passes on the original:

````

 Test Files  75 passed | 1 skipped (76)
      Tests  3525 passed | 80 skipped (3605)
   Start at  19:04:49
   Duration  6.05s (tests 61%, import 29%, transform 8%, worker 1%)

    Isolate  76 workers spawned · ~408ms startup each (spawn + environment, per file)
             at least ~1.66s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
(Use `node --trace-warnings ...` to show where the warning was created)
(node:43968) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)
stderr | test/rules/cache.test.ts > cache rule (ocache-backed, h3/rules/cache) > never bakes reflected CORS headers into the shared cache (cors + swr)
[h3] CORS: `credentials: true` with wildcard `exposeHeaders` has no effect. Browsers treat `*` literally on credentialed requests — list the headers explicitly.

stderr | test/rules/rules.test.ts > cors rule > reflects an allowlisted origin and honors credentials
[h3] CORS: `credentials: true` with wildcard `exposeHeaders` has no effect. Browsers treat `*` literally on credentialed requests — list the headers explicitly.

stderr | test/rules/rules.test.ts > cors rule > drops credentials when a merge re-forms wildcard-origin + credentials
[h3] rules: `cors` rule resolved to `credentials: true` with a wildcard origin after merge — dropping `credentials` (an `Access-Control-Allow-Origin: *` + credentials response is rejected by browsers). Set an explicit `origin` allowlist on the more specific rule.

(node:44376) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:38288) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/unit/deprecated.test.ts > deprecated toNodeHandler > warns once about the deprecated export
AssertionError: expected "warn" to be called 1 times, but got 0 times
 ❯ test/unit/deprecated.test.ts:18:21
     16|
     17|     expect(toNodeHandler(new H3())).toBeTypeOf("function");
     18|     expect(warnSpy).toHaveBeenCalledTimes(1);
       |                     ^
     19|     expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining("h3/n…
     20|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````

 Test Files  75 passed | 1 skipped (76)
      Tests  3525 passed | 80 skipped (3605)
   Start at  19:05:03
   Duration  7.10s (tests 62%, import 28%, transform 8%, worker 2%)

    Isolate  76 workers spawned · ~482ms startup each (spawn + environment, per file)
             at least ~1.96s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/_deprecated.ts:265` boundary number (20d93147ecf7)

Commit `5bf06f7ef4c7d17dff65f01d92d308537a44e3db` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly targets the behavior of clearing a single response header via an array of length 1, which the mutation incorrectly skips because it checks for length > 1.

The bug:

````diff
diff --git a/src/_deprecated.ts b/src/_deprecated.ts
index e33ccaf..05ceffd 100644
--- a/src/_deprecated.ts
+++ b/src/_deprecated.ts
@@ -262,7 +262,7 @@ export const appendHeaders: (event: H3Event, headers: Record<string, string>) =>
 
 /** @deprecated Please use `event.res.headers.delete` */
 export function clearResponseHeaders(event: H3Event, headerNames?: string[]): void {
-  if (headerNames && headerNames.length > 0) {
+  if (headerNames && headerNames.length > 1) {
     for (const name of headerNames) {
       event.res.headers.delete(name);
     }
````

The test that catches it:

````diff
diff --git a/test/deprecated.test.ts b/test/deprecated.test.ts
index 8e83748..a43d8f5 100644
--- a/test/deprecated.test.ts
+++ b/test/deprecated.test.ts
@@ -74,6 +74,19 @@ describeMatrix("deprecated utils", (ctx, { it, expect }) => {
     expect(res.headers.get("x-bar")).toBe("bar");
   });
 
+  it("clearResponseHeaders only clears the named header when one name is given", async () => {
+    ctx.app.get("/", (event) => {
+      event.res.headers.set("x-keep", "keep");
+      event.res.headers.set("x-remove", "remove");
+      clearResponseHeaders(event, ["x-remove"]);
+      return "ok";
+    });
+
+    const res = await ctx.fetch("/");
+    expect(res.headers.get("x-keep")).toBe("keep");
+    expect(res.headers.has("x-remove")).toBe(false);
+  });
+
   it("clearResponseHeaders clears headers when no names are given", async () => {
     ctx.app.get("/omitted", (event) => {
       event.res.headers.set("x-test", "foo");
````

Passes on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3524 passed | 80 skipped (3604)
   Start at  18:59:02
   Duration  6.28s (tests 63%, import 29%, transform 7%, worker 1%)

    Isolate  75 workers spawned · ~437ms startup each (spawn + environment, per file)
             at least ~1.75s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
null

 ❯ test/deprecated.test.ts:86:39
     84|
     85|     const res = await ctx.fetch("/");
     86|     expect(res.headers.get("x-keep")).toBe("keep");
       |                                       ^
     87|     expect(res.headers.has("x-remove")).toBe(false);
     88|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  test/deprecated.test.ts > deprecated utils > node > clearResponseHeaders only clears the named header when one name is given (node)
AssertionError: expected null to be 'keep' // Object.is equality

- Expected:
"keep"

+ Received:
null

 ❯ test/deprecated.test.ts:86:39
     84|
     85|     const res = await ctx.fetch("/");
     86|     expect(res.headers.get("x-keep")).toBe("keep");
       |                                       ^
     87|     expect(res.headers.has("x-remove")).toBe(false);
     88|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯
````

Full suite on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3524 passed | 80 skipped (3604)
   Start at  18:59:16
   Duration  7.10s (tests 63%, import 28%, transform 7%, worker 2%)

    Isolate  75 workers spawned · ~474ms startup each (spawn + environment, per file)
             at least ~1.90s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/_deprecated.ts:232` logical (2933e1b647b1)

Commit `61f1653fba542e81807591ac94c00a7a3d0ba606` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that `defaultContentType` respects 304 response status codes and avoids overwriting existing content types, which directly tests the mutated logical operator.

The bug:

````diff
diff --git a/src/_deprecated.ts b/src/_deprecated.ts
index e33ccaf..a822dfc 100644
--- a/src/_deprecated.ts
+++ b/src/_deprecated.ts
@@ -229,7 +229,7 @@ export function setResponseStatus(event: H3Event, code?: number, text?: string):
 
 /** @deprecated Please use `event.res.headers.set("content-type", type)` */
 export function defaultContentType(event: H3Event, type?: string): void {
-  if (type && event.res.status !== 304 /* #603 */ && !event.res.headers.has("content-type")) {
+  if (type && event.res.status !== 304 /* #603 */ || !event.res.headers.has("content-type")) {
     event.res.headers.set("content-type", type);
   }
 }
````

The test that catches it:

````diff
diff --git a/test/deprecated.test.ts b/test/deprecated.test.ts
index fdec5b7..12e97dd 100644
--- a/test/deprecated.test.ts
+++ b/test/deprecated.test.ts
@@ -1,5 +1,6 @@
 import {
   appendResponseHeader,
+  defaultContentType,
   getMethod,
   getRequestHeader,
   getResponseStatus,
@@ -129,4 +130,34 @@ describeMatrix("deprecated utils", (ctx, { it, expect }) => {
     expect(res.status).toBe(418);
     expect(await res.text()).toBe("ok");
   });
+
+  it("defaultContentType sets the content type only when none is set", async () => {
+    ctx.app.get("/unset", (event) => {
+      defaultContentType(event, "text/css");
+      return "ok";
+    });
+    ctx.app.get("/set", (event) => {
+      event.res.headers.set("content-type", "text/html");
+      defaultContentType(event, "text/css");
+      return "ok";
+    });
+
+    const unset = await ctx.fetch("/unset");
+    expect(unset.headers.get("content-type")).toBe("text/css");
+
+    const set = await ctx.fetch("/set");
+    expect(set.headers.get("content-type")).toBe("text/html");
+  });
+
+  it("defaultContentType does not set a content type on 304 responses", async () => {
+    ctx.app.get("/", (event) => {
+      event.res.status = 304;
+      defaultContentType(event, "text/css");
+      return null;
+    });
+
+    const res = await ctx.fetch("/");
+    expect(res.status).toBe(304);
+    expect(res.headers.has("content-type")).toBe(false);
+  });
 });
````

Passes on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3516 passed | 80 skipped (3596)
   Start at  18:43:57
   Duration  5.88s (tests 61%, import 29%, transform 8%, worker 2%)

    Isolate  75 workers spawned · ~405ms startup each (spawn + environment, per file)
             at least ~1.62s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
+ true

 ❯ test/deprecated.test.ts:161:45
    159|     const res = await ctx.fetch("/");
    160|     expect(res.status).toBe(304);
    161|     expect(res.headers.has("content-type")).toBe(false);
       |                                             ^
    162|   });
    163| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/3]⎯

 FAIL  test/deprecated.test.ts > deprecated utils > node > defaultContentType does not set a content type on 304 responses (node)
AssertionError: expected true to be false // Object.is equality

- Expected
+ Received

- false
+ true

 ❯ test/deprecated.test.ts:161:45
    159|     const res = await ctx.fetch("/");
    160|     expect(res.status).toBe(304);
    161|     expect(res.headers.has("content-type")).toBe(false);
       |                                             ^
    162|   });
    163| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[3/3]⎯
````

Full suite on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3516 passed | 80 skipped (3596)
   Start at  18:44:11
   Duration  6.41s (tests 61%, import 29%, transform 8%, worker 1%)

    Isolate  75 workers spawned · ~429ms startup each (spawn + environment, per file)
             at least ~1.72s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/_deprecated.ts:225` negated condition (30d7e5748263)

Commit `113e8ccb29962d7f2205e523d56c046e17dca4e4` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that providing a status text correctly updates the response status text, catching the inverted condition in the mutation.

The bug:

````diff
diff --git a/src/_deprecated.ts b/src/_deprecated.ts
index e33ccaf..3886d7c 100644
--- a/src/_deprecated.ts
+++ b/src/_deprecated.ts
@@ -222,7 +222,7 @@ export function setResponseStatus(event: H3Event, code?: number, text?: string):
   if (code) {
     event.res.status = sanitizeStatusCode(code, event.res.status);
   }
-  if (text) {
+  if (!(text)) {
     event.res.statusText = sanitizeStatusMessage(text);
   }
 }
````

The test that catches it:

````diff
diff --git a/test/deprecated.test.ts b/test/deprecated.test.ts
index f65de15..fdec5b7 100644
--- a/test/deprecated.test.ts
+++ b/test/deprecated.test.ts
@@ -108,6 +108,17 @@ describeMatrix("deprecated utils", (ctx, { it, expect }) => {
     expect(updated).toBe(418);
   });
 
+  it("setResponseStatus sets the response status text", async () => {
+    ctx.app.get("/", (event) => {
+      setResponseStatus(event, 418, "custom-status");
+      return "ok";
+    });
+
+    const res = await ctx.fetch("/");
+    expect(res.status).toBe(418);
+    expect(res.statusText).toBe("custom-status");
+  });
+
   it("setResponseStatus sets the response status code", async () => {
     ctx.app.get("/", (event) => {
       setResponseStatus(event, 418);
````

Passes on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3512 passed | 80 skipped (3592)
   Start at  18:42:29
   Duration  5.59s (tests 60%, import 30%, transform 9%, worker 2%)

    Isolate  75 workers spawned · ~386ms startup each (spawn + environment, per file)
             at least ~1.54s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````

- custom-status

 ❯ test/deprecated.test.ts:119:28
    117|     const res = await ctx.fetch("/");
    118|     expect(res.status).toBe(418);
    119|     expect(res.statusText).toBe("custom-status");
       |                            ^
    120|   });
    121|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  test/deprecated.test.ts > deprecated utils > node > setResponseStatus sets the response status text (node)
AssertionError: expected '' to be 'custom-status' // Object.is equality

- Expected
+ Received

- custom-status

 ❯ test/deprecated.test.ts:119:28
    117|     const res = await ctx.fetch("/");
    118|     expect(res.status).toBe(418);
    119|     expect(res.statusText).toBe("custom-status");
       |                            ^
    120|   });
    121|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯
````

Full suite on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3512 passed | 80 skipped (3592)
   Start at  18:42:42
   Duration  6.36s (tests 61%, import 29%, transform 8%, worker 2%)

    Isolate  75 workers spawned · ~428ms startup each (spawn + environment, per file)
             at least ~1.71s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/_deprecated.ts:66` logical (37cff6bc3eaf)

Commit `a3e2417a1e7490760d9cf0b4b12cc791a1c044c1` on `testimony/repairs`. Attempts: 2. Reviewed by google:gemini-3-flash-preview: The mutation changes the logical OR to an AND, causing the function to return the default value when a method is present instead of the method itself. The test correctly identifies this regression.

The bug:

````diff
diff --git a/src/_deprecated.ts b/src/_deprecated.ts
index e33ccaf..01be92e 100644
--- a/src/_deprecated.ts
+++ b/src/_deprecated.ts
@@ -63,7 +63,7 @@ export const getHeaders: (event: H3Event) => Record<string, string> = getRequest
 
 /** @deprecated Please use `event.req.method` */
 export function getMethod(event: H3Event, defaultMethod = "GET"): string {
-  return (event.req.method || defaultMethod).toUpperCase();
+  return (event.req.method && defaultMethod).toUpperCase();
 }
 
 // --- Request Body ---
````

The test that catches it:

````diff
diff --git a/test/deprecated.test.ts b/test/deprecated.test.ts
index c25fa0e..2ab7ce7 100644
--- a/test/deprecated.test.ts
+++ b/test/deprecated.test.ts
@@ -1,4 +1,4 @@
-import { getRequestHeader } from "../src/index.ts";
+import { getMethod, getRequestHeader } from "../src/index.ts";
 import { describeMatrix } from "./_setup.ts";
 
 describeMatrix("deprecated utils", (ctx, { it, expect }) => {
@@ -17,4 +17,15 @@ describeMatrix("deprecated utils", (ctx, { it, expect }) => {
     expect(present).toBe("foo");
     expect(missing).toBeUndefined();
   });
+
+  it("getMethod returns the request method rather than the default", async () => {
+    ctx.app.all("/", (event) => getMethod(event));
+    ctx.app.all("/default", (event) => getMethod(event, "PUT"));
+
+    const res = await ctx.fetch("/", { method: "POST" });
+    expect(await res.text()).toBe("POST");
+
+    const resWithDefault = await ctx.fetch("/default");
+    expect(await resWithDefault.text()).toBe("GET");
+  });
 });
````

Passes on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3496 passed | 80 skipped (3576)
   Start at  18:06:05
   Duration  4.39s (tests 62%, import 29%, transform 8%, worker 2%)

    Isolate  75 workers spawned · ~294ms startup each (spawn + environment, per file)
             at least ~1.17s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````

stderr | test/rules/rules.test.ts > cors rule > drops credentials when a merge re-forms wildcard-origin + credentials
[h3] rules: `cors` rule resolved to `credentials: true` with a wildcard origin after merge — dropping `credentials` (an `Access-Control-Allow-Origin: *` + credentials response is rejected by browsers). Set an explicit `origin` allowlist on the more specific rule.

(node:27128) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)
stderr | test/rules/cache.test.ts > cache rule (ocache-backed, h3/rules/cache) > never bakes reflected CORS headers into the shared cache (cors + swr)
[h3] CORS: `credentials: true` with wildcard `exposeHeaders` has no effect. Browsers treat `*` literally on credentialed requests — list the headers explicitly.

(node:19168) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/deprecated.test.ts > deprecated utils > web > getMethod returns the request method rather than the default (web)
 FAIL  test/deprecated.test.ts > deprecated utils > node > getMethod returns the request method rather than the default (node)
AssertionError: expected 'GET' to be 'POST' // Object.is equality

Expected: "POST"
Received: "GET"

 ❯ test/deprecated.test.ts:26:30
     24|
     25|     const res = await ctx.fetch("/", { method: "POST" });
     26|     expect(await res.text()).toBe("POST");
       |                              ^
     27|
     28|     const resWithDefault = await ctx.fetch("/default");

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3496 passed | 80 skipped (3576)
   Start at  18:06:15
   Duration  4.56s (tests 61%, import 28%, transform 9%, worker 2%)

    Isolate  75 workers spawned · ~312ms startup each (spawn + environment, per file)
             at least ~1.25s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/_entries/bun.ts:13` removed call (3acbe2dced26)

Commit `5dbdaf2e773b039e2bbeec7db3d75a5888cbf37c` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that calling `serve()` freezes the app, preventing subsequent route registrations, which directly targets the removed `freezeApp(app)` call.

The bug:

````diff
diff --git a/src/_entries/bun.ts b/src/_entries/bun.ts
index bd1ba74..6f155c5 100644
--- a/src/_entries/bun.ts
+++ b/src/_entries/bun.ts
@@ -10,6 +10,6 @@ export * from "../index.ts";
  * Serve the H3 app.
  */
 export function serve(app: H3, options?: Omit<ServerOptions, "fetch">): Server {
-  freezeApp(app);
+  ;
   return srvxServe({ fetch: app.fetch, ...options });
 }
````

The test that catches it:

````diff
diff --git a/test/unit/bun-entry.test.ts b/test/unit/bun-entry.test.ts
new file mode 100644
index 0000000..d9245f8
--- /dev/null
+++ b/test/unit/bun-entry.test.ts
@@ -0,0 +1,19 @@
+import { describe, expect, it } from "vitest";
+import { H3, serve } from "../../src/_entries/bun.ts";
+
+describe("bun entry", () => {
+  it("serve() freezes the app", async () => {
+    const app = new H3().get("/", () => "ok");
+
+    // `manual` avoids calling `Bun.serve`, so this also runs in Node.js
+    serve(app, { manual: true, gracefulShutdown: false });
+
+    expect(() => app.get("/late", () => "late")).toThrow(
+      "Cannot add routes after the server init.",
+    );
+    expect(Object.isFrozen(app.config)).toBe(true);
+
+    const res = await app.request("/");
+    expect(await res.text()).toBe("ok");
+  });
+});
````

Passes on the original:

````

 Test Files  76 passed | 1 skipped (77)
      Tests  3526 passed | 80 skipped (3606)
   Start at  19:12:31
   Duration  6.70s (tests 61%, import 29%, transform 8%, worker 1%)

    Isolate  77 workers spawned · ~445ms startup each (spawn + environment, per file)
             at least ~1.84s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
[h3] rules: `cors` rule resolved to `credentials: true` with a wildcard origin after merge — dropping `credentials` (an `Access-Control-Allow-Origin: *` + credentials response is rejected by browsers). Set an explicit `origin` allowlist on the more specific rule.

(node:27840) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)
stderr | test/rules/cache.test.ts > cache rule (ocache-backed, h3/rules/cache) > never bakes reflected CORS headers into the shared cache (cors + swr)
[h3] CORS: `credentials: true` with wildcard `exposeHeaders` has no effect. Browsers treat `*` literally on credentialed requests — list the headers explicitly.

(node:39300) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/unit/bun-entry.test.ts > bun entry > serve() freezes the app
AssertionError: expected [Function] to throw an error

- Expected:
null

+ Received:
undefined

 ❯ test/unit/bun-entry.test.ts:11:50
      9|     serve(app, { manual: true, gracefulShutdown: false });
     10|
     11|     expect(() => app.get("/late", () => "late")).toThrow(
       |                                                  ^
     12|       "Cannot add routes after the server init.",
     13|     );

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````

 Test Files  76 passed | 1 skipped (77)
      Tests  3526 passed | 80 skipped (3606)
   Start at  19:12:47
   Duration  7.93s (tests 62%, import 29%, transform 7%, worker 1%)

    Isolate  77 workers spawned · ~526ms startup each (spawn + environment, per file)
             at least ~2.17s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/_deprecated.ts:207` removed call (4a4371d5692b)

Commit `5c22e6825a2dc37bf32042ac75a3e950ec380165` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that `setResponseHeaders` sets the expected headers on the response object, effectively catching the mutation where the body of the function was replaced with an empty statement.

The bug:

````diff
diff --git a/src/_deprecated.ts b/src/_deprecated.ts
index e33ccaf..2e95628 100644
--- a/src/_deprecated.ts
+++ b/src/_deprecated.ts
@@ -204,7 +204,7 @@ export const setHeader: (event: H3Event, name: string, value: string | string[])
 /** @deprecated Please use `event.res.headers.set(name, value)` */
 export function setResponseHeaders(event: H3Event, headers: Record<string, string>): void {
   for (const [name, value] of Object.entries(headers)) {
-    event.res.headers.set(name, value);
+    ;
   }
 }
````

The test that catches it:

````diff
diff --git a/test/deprecated.test.ts b/test/deprecated.test.ts
index da9dec7..fb80d05 100644
--- a/test/deprecated.test.ts
+++ b/test/deprecated.test.ts
@@ -3,6 +3,7 @@ import {
   getMethod,
   getRequestHeader,
   setResponseHeader,
+  setResponseHeaders,
 } from "../src/index.ts";
 import { describeMatrix } from "./_setup.ts";
 
@@ -66,6 +67,18 @@ describeMatrix("deprecated utils", (ctx, { it, expect }) => {
     expect(res.headers.get("x-test")).toBe("new");
   });
 
+  it("setResponseHeaders sets every header, replacing existing values", async () => {
+    ctx.app.get("/", (event) => {
+      event.res.headers.set("x-foo", "old");
+      setResponseHeaders(event, { "x-foo": "new", "x-bar": "bar" });
+      return "ok";
+    });
+
+    const res = await ctx.fetch("/");
+    expect(res.headers.get("x-foo")).toBe("new");
+    expect(res.headers.get("x-bar")).toBe("bar");
+  });
+
   it("setResponseHeader replaces existing values with the array items", async () => {
     ctx.app.get("/", (event) => {
       setResponseHeader(event, "x-test", "old");
````

Passes on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3506 passed | 80 skipped (3586)
   Start at  18:35:54
   Duration  5.25s (tests 60%, import 31%, transform 8%, worker 2%)

    Isolate  75 workers spawned · ~364ms startup each (spawn + environment, per file)
             at least ~1.45s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
AssertionError: expected 'old' to be 'new' // Object.is equality

Expected: "new"
Received: "old"

 ❯ test/deprecated.test.ts:78:38
     76|
     77|     const res = await ctx.fetch("/");
     78|     expect(res.headers.get("x-foo")).toBe("new");
       |                                      ^
     79|     expect(res.headers.get("x-bar")).toBe("bar");
     80|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  test/deprecated.test.ts > deprecated utils > node > setResponseHeaders sets every header, replacing existing values (node)
AssertionError: expected 'old' to be 'new' // Object.is equality

Expected: "new"
Received: "old"

 ❯ test/deprecated.test.ts:78:38
     76|
     77|     const res = await ctx.fetch("/");
     78|     expect(res.headers.get("x-foo")).toBe("new");
       |                                      ^
     79|     expect(res.headers.get("x-bar")).toBe("bar");
     80|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯
````

Full suite on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3506 passed | 80 skipped (3586)
   Start at  18:36:07
   Duration  8.10s (tests 64%, import 28%, transform 7%, worker 1%)

    Isolate  75 workers spawned · ~538ms startup each (spawn + environment, per file)
             at least ~2.15s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/event.ts:122` logical (4bf816abb986)

Commit `3629242dc1145d09d39f9a3a7f4a3fed115f26b9` on `testimony/repairs`. Attempts: 2. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that non-URL `_url` objects provided by runtimes are ignored in favor of parsing `req.url`, catching the mutation where `||` incorrectly accepted a truthy non-URL object.

The bug:

````diff
diff --git a/src/event.ts b/src/event.ts
index 746ebbc..c2d67d5 100644
--- a/src/event.ts
+++ b/src/event.ts
@@ -119,7 +119,7 @@ export class H3Event<
     this.app = app;
     // Parsed URL can be provided by srvx (node) and other runtimes
     const _url = (req as { _url?: URL })._url;
-    let url = _url && _url instanceof URL ? _url : new FastURL(req.url);
+    let url = _url || _url instanceof URL ? _url : new FastURL(req.url);
     // Canonicalize the pathname before anything can match on it. Done here, in
     // the constructor, so the guarantee holds for every event — including one
     // built by `mockEvent()` or a standalone `handler.fetch()`, which never
````

The test that catches it:

````diff
diff --git a/test/unit/event.test.ts b/test/unit/event.test.ts
index ead7a80..ad48ada 100644
--- a/test/unit/event.test.ts
+++ b/test/unit/event.test.ts
@@ -17,6 +17,14 @@ describe("H3Event URL", () => {
     expect(event.url).toBe((req as any)._url);
   });
 
+  it("parses req.url when the runtime-provided _url is not a URL instance", () => {
+    const req = new Request("http://localhost/hello?q=1");
+    (req as any)._url = { pathname: "/other", search: "" };
+    const event = new H3Event(req);
+    expect(event.url.pathname).toBe("/hello");
+    expect(event.url.searchParams.get("q")).toBe("1");
+  });
+
   // Nothing but an unreserved escape is canonicalized, so for these the URL
   // shared with the runtime is neither mutated nor cloned (#1432).
   for (const pathname of ["/a%2Fb", "/a%5Cb", "/caf%c3%a9", "/a%20b", "/a%09b"]) {
````

Passes on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3546 passed | 89 skipped (3635)
   Start at  21:24:44
   Duration  7.75s (tests 62%, import 29%, transform 8%, worker 1%)

    Isolate  81 workers spawned · ~506ms startup each (spawn + environment, per file)
             at least ~2.23s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
[h3] CORS: `credentials: true` with wildcard `exposeHeaders` has no effect. Browsers treat `*` literally on credentialed requests — list the headers explicitly.

stderr | test/rules/rules.test.ts > cors rule > reflects an allowlisted origin and honors credentials
[h3] CORS: `credentials: true` with wildcard `exposeHeaders` has no effect. Browsers treat `*` literally on credentialed requests — list the headers explicitly.

stderr | test/rules/rules.test.ts > cors rule > drops credentials when a merge re-forms wildcard-origin + credentials
[h3] rules: `cors` rule resolved to `credentials: true` with a wildcard origin after merge — dropping `credentials` (an `Access-Control-Allow-Origin: *` + credentials response is rejected by browsers). Set an explicit `origin` allowlist on the more specific rule.

(node:42980) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:27396) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/unit/event.test.ts > H3Event URL > parses req.url when the runtime-provided _url is not a URL instance
AssertionError: expected '/other' to be '/hello' // Object.is equality

Expected: "/hello"
Received: "/other"

 ❯ test/unit/event.test.ts:24:32
     22|     (req as any)._url = { pathname: "/other", search: "" };
     23|     const event = new H3Event(req);
     24|     expect(event.url.pathname).toBe("/hello");
       |                                ^
     25|     expect(event.url.searchParams.get("q")).toBe("1");
     26|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3546 passed | 89 skipped (3635)
   Start at  21:25:02
   Duration  19.36s (tests 54%, import 38%, transform 5%, worker 2%)

    Isolate  81 workers spawned · ~1.48s startup each (spawn + environment, per file)
             at least ~6.53s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/adapters.ts:123` removed call (4bf9fbe1a8dd)

Commit `f8c1221f578f6d3e5637f1d83e079bb2a31dc485` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that errors thrown inside the error handling hook are properly logged to `console.error` when `silent` is false.

The bug:

````diff
diff --git a/src/adapters.ts b/src/adapters.ts
index 3bd596c..f9da852 100644
--- a/src/adapters.ts
+++ b/src/adapters.ts
@@ -120,7 +120,7 @@ function callNodeHandler(
               Promise.resolve()
                 .then(() => onError(new HTTPError({ cause: error, unhandled: true }), event))
                 .catch((hookError) => {
-                  if (!config.silent) console.error(hookError);
+                  if (!config.silent) ;
                 })
                 .finally(() => reject(kHandled));
             }),
````

The test that catches it:

````diff
diff --git a/test/app.test.ts b/test/app.test.ts
index 69fa2b0..ab13949 100644
--- a/test/app.test.ts
+++ b/test/app.test.ts
@@ -431,6 +431,32 @@ describeMatrix("app", (t, { it, expect, describe }) => {
     },
   );
 
+  it.skipIf(t.target !== "node")(
+    "fromNodeHandler + piping (with Error) logs a failing error hook when not silent",
+    async () => {
+      const spy = vi.spyOn(console, "error").mockImplementation(() => {});
+      const hookError = new Error("Hook Error");
+      t.hooks.onError.mockImplementationOnce(() => {
+        throw hookError;
+      });
+      t.app.all(
+        "/*",
+        fromNodeHandler((req, res) => {
+          const iterator = (async function* () {
+            yield "item1";
+            throw new Error("Test Error");
+          })();
+          NodeStreamReadable.from(iterator).pipe(res);
+        }),
+      );
+      const res = await t.fetch("/");
+      expect(await res.text()).toBe("item1");
+      expect(t.hooks.onError).toHaveBeenCalledTimes(1);
+      expect(spy).toHaveBeenCalledWith(hookError);
+      spy.mockRestore();
+    },
+  );
+
   it.skipIf(t.target !== "node")(
     "fromNodeHandler + piping (with Error) with onError middleware",
     async () => {
````

Passes on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3535 passed | 84 skipped (3619)
   Start at  20:16:10
   Duration  7.34s (tests 62%, import 29%, transform 7%, worker 1%)

    Isolate  81 workers spawned · ~480ms startup each (spawn + environment, per file)
             at least ~2.11s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
 FAIL  test/app.test.ts > app > node > fromNodeHandler + piping (with Error) logs a failing error hook when not silent (node)
AssertionError: expected "error" to be called with arguments: [ Error: Hook Error ]

Received:

  1st error call:

  [
-   Error {
-     "message": "Hook Error",
+   "[h3] Stream error in Node.js handler",
+   {
+     "cause": Error {
+       "message": "Test Error",
+     },
    },
  ]


Number of calls: 1

 ❯ test/app.test.ts:455:19
    453|       expect(await res.text()).toBe("item1");
    454|       expect(t.hooks.onError).toHaveBeenCalledTimes(1);
    455|       expect(spy).toHaveBeenCalledWith(hookError);
       |                   ^
    456|       spy.mockRestore();
    457|     },

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3535 passed | 84 skipped (3619)
   Start at  20:16:27
   Duration  9.41s (tests 64%, import 27%, transform 8%, worker 1%)

    Isolate  81 workers spawned · ~593ms startup each (spawn + environment, per file)
             at least ~2.61s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/_deprecated.ts:255` removed call (4e8297c45475)

Commit `080d49d1f1d9043a5f8c5e73cf7758185c112786` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that `appendResponseHeaders` actually loops through and applies the headers, which fails when the body of the function is replaced with an empty statement.

The bug:

````diff
diff --git a/src/_deprecated.ts b/src/_deprecated.ts
index e33ccaf..3152ea2 100644
--- a/src/_deprecated.ts
+++ b/src/_deprecated.ts
@@ -252,7 +252,7 @@ export function removeResponseHeader(event: H3Event, name: string): void {
 /** @deprecated Please use `event.res.headers.append(name, value)` */
 export function appendResponseHeaders(event: H3Event, headers: Record<string, string>): void {
   for (const [name, value] of Object.entries(headers)) {
-    appendResponseHeader(event, name, value);
+    ;
   }
 }
````

The test that catches it:

````diff
diff --git a/test/deprecated.test.ts b/test/deprecated.test.ts
index 14bfda6..0303ad5 100644
--- a/test/deprecated.test.ts
+++ b/test/deprecated.test.ts
@@ -1,5 +1,6 @@
 import {
   appendResponseHeader,
+  appendResponseHeaders,
   defaultContentType,
   getMethod,
   getRequestHeader,
@@ -60,6 +61,18 @@ describeMatrix("deprecated utils", (ctx, { it, expect }) => {
     expect(res.headers.getSetCookie()).toEqual(["a=1", "b=2"]);
   });
 
+  it("appendResponseHeaders appends every header, keeping existing values", async () => {
+    ctx.app.get("/", (event) => {
+      event.res.headers.set("x-foo", "old");
+      appendResponseHeaders(event, { "x-foo": "new", "x-bar": "bar" });
+      return "ok";
+    });
+
+    const res = await ctx.fetch("/");
+    expect(res.headers.get("x-foo")).toBe("old, new");
+    expect(res.headers.get("x-bar")).toBe("bar");
+  });
+
   it("setResponseHeader replaces the existing value with a string value", async () => {
     ctx.app.get("/", (event) => {
       setResponseHeader(event, "x-test", "old");
````

Passes on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3520 passed | 80 skipped (3600)
   Start at  18:53:14
   Duration  6.31s (tests 63%, import 28%, transform 8%, worker 2%)

    Isolate  75 workers spawned · ~430ms startup each (spawn + environment, per file)
             at least ~1.72s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
AssertionError: expected 'old' to be 'old, new' // Object.is equality

Expected: "old, new"
Received: "old"

 ❯ test/deprecated.test.ts:72:38
     70|
     71|     const res = await ctx.fetch("/");
     72|     expect(res.headers.get("x-foo")).toBe("old, new");
       |                                      ^
     73|     expect(res.headers.get("x-bar")).toBe("bar");
     74|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  test/deprecated.test.ts > deprecated utils > node > appendResponseHeaders appends every header, keeping existing values (node)
AssertionError: expected 'old' to be 'old, new' // Object.is equality

Expected: "old, new"
Received: "old"

 ❯ test/deprecated.test.ts:72:38
     70|
     71|     const res = await ctx.fetch("/");
     72|     expect(res.headers.get("x-foo")).toBe("old, new");
       |                                      ^
     73|     expect(res.headers.get("x-bar")).toBe("bar");
     74|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯
````

Full suite on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3520 passed | 80 skipped (3600)
   Start at  18:53:28
   Duration  8.11s (tests 61%, import 28%, transform 10%, worker 1%)

    Isolate  75 workers spawned · ~550ms startup each (spawn + environment, per file)
             at least ~2.20s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/_deprecated.ts:217` logical (518510aeb410)

Commit `de0b3da7c32f4d2643fa5f623d6712f66a85a784` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that `getResponseStatus` returns the actual status number (200) instead of `undefined` when using the logical AND mutation instead of OR.

The bug:

````diff
diff --git a/src/_deprecated.ts b/src/_deprecated.ts
index e33ccaf..654184e 100644
--- a/src/_deprecated.ts
+++ b/src/_deprecated.ts
@@ -214,7 +214,7 @@ export const setHeaders: (event: H3Event, headers: Record<string, string>) => vo
 
 /** @deprecated Please use `event.res.status` */
 export function getResponseStatus(event: H3Event): number {
-  return event.res.status || 200;
+  return event.res.status && 200;
 }
 
 /** @deprecated Please directly set `event.res.status` and `event.res.statusText` */
````

The test that catches it:

````diff
diff --git a/test/deprecated.test.ts b/test/deprecated.test.ts
index fb80d05..01743e2 100644
--- a/test/deprecated.test.ts
+++ b/test/deprecated.test.ts
@@ -2,6 +2,7 @@ import {
   appendResponseHeader,
   getMethod,
   getRequestHeader,
+  getResponseStatus,
   setResponseHeader,
   setResponseHeaders,
 } from "../src/index.ts";
@@ -89,4 +90,20 @@ describeMatrix("deprecated utils", (ctx, { it, expect }) => {
     const res = await ctx.fetch("/");
     expect(res.headers.get("x-test")).toBe("foo, bar");
   });
+
+  it("getResponseStatus returns the status that was set, or 200 by default", async () => {
+    let initial: unknown;
+    let updated: unknown;
+    ctx.app.get("/", (event) => {
+      initial = getResponseStatus(event);
+      event.res.status = 418;
+      updated = getResponseStatus(event);
+      return "ok";
+    });
+
+    const res = await ctx.fetch("/");
+    expect(res.status).toBe(418);
+    expect(initial).toBe(200);
+    expect(updated).toBe(418);
+  });
 });
````

Passes on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3508 passed | 80 skipped (3588)
   Start at  18:38:34
   Duration  5.64s (tests 62%, import 28%, transform 8%, worker 2%)

    Isolate  75 workers spawned · ~372ms startup each (spawn + environment, per file)
             at least ~1.49s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
undefined

 ❯ test/deprecated.test.ts:106:21
    104|     const res = await ctx.fetch("/");
    105|     expect(res.status).toBe(418);
    106|     expect(initial).toBe(200);
       |                     ^
    107|     expect(updated).toBe(418);
    108|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  test/deprecated.test.ts > deprecated utils > node > getResponseStatus returns the status that was set, or 200 by default (node)
AssertionError: expected undefined to be 200 // Object.is equality

- Expected:
200

+ Received:
undefined

 ❯ test/deprecated.test.ts:106:21
    104|     const res = await ctx.fetch("/");
    105|     expect(res.status).toBe(418);
    106|     expect(initial).toBe(200);
       |                     ^
    107|     expect(updated).toBe(418);
    108|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯
````

Full suite on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3508 passed | 80 skipped (3588)
   Start at  18:38:47
   Duration  7.94s (tests 62%, import 27%, transform 9%, worker 1%)

    Isolate  75 workers spawned · ~511ms startup each (spawn + environment, per file)
             at least ~2.04s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/_entries/node.ts:16` removed call (6be2fbe08aca)

Commit `0429cbc821e9a790ee7fe41a798750baa28fb41a` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-2.5-flash: The test correctly verifies that calling `serve` freezes the H3 app, catching the omission of the `freezeApp(app)` call.

The bug:

````diff
diff --git a/src/_entries/node.ts b/src/_entries/node.ts
index 612b979..41375f2 100644
--- a/src/_entries/node.ts
+++ b/src/_entries/node.ts
@@ -13,7 +13,7 @@ export * from "../index.ts";
  * Serve the H3 app.
  */
 export function serve(app: H3, options?: Omit<ServerOptions, "fetch">): Server {
-  freezeApp(app);
+  ;
   return srvxServe({ fetch: app.fetch, ...options });
 }
````

The test that catches it:

````diff
diff --git a/test/unit/node-entry.test.ts b/test/unit/node-entry.test.ts
new file mode 100644
index 0000000..2ae29c2
--- /dev/null
+++ b/test/unit/node-entry.test.ts
@@ -0,0 +1,20 @@
+import { describe, expect, it } from "vitest";
+import { H3, serve } from "../../src/_entries/node.ts";
+
+describe("node entry", () => {
+  it("serve() freezes the app", async () => {
+    const app = new H3().get("/", () => "ok");
+
+    // `manual` avoids listening on a port
+    const server = serve(app, { manual: true, gracefulShutdown: false });
+
+    expect(() => app.get("/late", () => "late")).toThrow(
+      "Cannot add routes after the server init.",
+    );
+    expect(Object.isFrozen(app.config)).toBe(true);
+
+    // Routes registered before `serve()` keep working
+    const res = await server.fetch(new Request("http://localhost/"));
+    expect(await res.text()).toBe("ok");
+  });
+});
````

Passes on the original:

````

 Test Files  78 passed | 1 skipped (79)
      Tests  3528 passed | 80 skipped (3608)
   Start at  19:31:38
   Duration  6.93s (tests 61%, import 30%, transform 8%, worker 2%)

    Isolate  79 workers spawned · ~451ms startup each (spawn + environment, per file)
             at least ~1.93s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
[h3] CORS: `credentials: true` with wildcard `exposeHeaders` has no effect. Browsers treat `*` literally on credentialed requests — list the headers explicitly.

stderr | test/rules/rules.test.ts > cors rule > drops credentials when a merge re-forms wildcard-origin + credentials
[h3] rules: `cors` rule resolved to `credentials: true` with a wildcard origin after merge — dropping `credentials` (an `Access-Control-Allow-Origin: *` + credentials response is rejected by browsers). Set an explicit `origin` allowlist on the more specific rule.

(node:26416) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:16484) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/unit/node-entry.test.ts > node entry > serve() freezes the app
AssertionError: expected [Function] to throw an error

- Expected:
null

+ Received:
undefined

 ❯ test/unit/node-entry.test.ts:11:50
      9|     const server = serve(app, { manual: true, gracefulShutdown: false …
     10|
     11|     expect(() => app.get("/late", () => "late")).toThrow(
       |                                                  ^
     12|       "Cannot add routes after the server init.",
     13|     );

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````

 Test Files  78 passed | 1 skipped (79)
      Tests  3528 passed | 80 skipped (3608)
   Start at  19:31:54
   Duration  7.74s (tests 61%, import 29%, transform 9%, worker 1%)

    Isolate  79 workers spawned · ~504ms startup each (spawn + environment, per file)
             at least ~2.15s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/_deprecated.ts:50` logical (6e69dd0be318)

Commit `9e31b38d4da366c1e9f455fd5d8a6713d2c4369c` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3-flash-preview: The mutation changes the logic to return undefined when a header is present, which is correctly detected by the test asserting the expected string value.

The bug:

````diff
diff --git a/src/_deprecated.ts b/src/_deprecated.ts
index e33ccaf..9be4259 100644
--- a/src/_deprecated.ts
+++ b/src/_deprecated.ts
@@ -47,7 +47,7 @@ export const getRequestPath = (event: H3Event): string => event.path;
 
 /** @deprecated Please use `event.req.headers.get(name)` */
 export function getRequestHeader(event: H3Event, name: string): string | undefined {
-  return event.req.headers.get(name) || undefined;
+  return event.req.headers.get(name) && undefined;
 }
 
 /** @deprecated Please use `event.req.headers.get(name)` */
````

The test that catches it:

````diff
diff --git a/test/deprecated.test.ts b/test/deprecated.test.ts
new file mode 100644
index 0000000..c25fa0e
--- /dev/null
+++ b/test/deprecated.test.ts
@@ -0,0 +1,20 @@
+import { getRequestHeader } from "../src/index.ts";
+import { describeMatrix } from "./_setup.ts";
+
+describeMatrix("deprecated utils", (ctx, { it, expect }) => {
+  it("getRequestHeader returns the header value, or undefined when missing", async () => {
+    let present: unknown;
+    let missing: unknown;
+    ctx.app.get("/", (event) => {
+      present = getRequestHeader(event, "X-Test");
+      missing = getRequestHeader(event, "X-Missing");
+      return "ok";
+    });
+
+    const res = await ctx.fetch("/", { headers: { "x-test": "foo" } });
+
+    expect(await res.text()).toBe("ok");
+    expect(present).toBe("foo");
+    expect(missing).toBeUndefined();
+  });
+});
````

Passes on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3494 passed | 80 skipped (3574)
   Start at  18:01:06
   Duration  6.38s (tests 59%, import 32%, transform 8%, worker 2%)

    Isolate  75 workers spawned · ~441ms startup each (spawn + environment, per file)
             at least ~1.77s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````

stderr | test/rules/rules.test.ts > cors rule > drops credentials when a merge re-forms wildcard-origin + credentials
[h3] rules: `cors` rule resolved to `credentials: true` with a wildcard origin after merge — dropping `credentials` (an `Access-Control-Allow-Origin: *` + credentials response is rejected by browsers). Set an explicit `origin` allowlist on the more specific rule.

(node:20136) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:28040) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/deprecated.test.ts > deprecated utils > web > getRequestHeader returns the header value, or undefined when missing (web)
 FAIL  test/deprecated.test.ts > deprecated utils > node > getRequestHeader returns the header value, or undefined when missing (node)
AssertionError: expected undefined to be 'foo' // Object.is equality

- Expected:
"foo"

+ Received:
undefined

 ❯ test/deprecated.test.ts:17:21
     15|
     16|     expect(await res.text()).toBe("ok");
     17|     expect(present).toBe("foo");
       |                     ^
     18|     expect(missing).toBeUndefined();
     19|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3494 passed | 80 skipped (3574)
   Start at  18:01:21
   Duration  7.64s (tests 63%, import 28%, transform 8%, worker 1%)

    Isolate  75 workers spawned · ~492ms startup each (spawn + environment, per file)
             at least ~1.97s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/adapters.ts:98` removed call (767dc105634a)

Commit `74d1f404f1d1d1d528064c6bb71f1e2e7d6f4560` on `testimony/repairs`. Attempts: 2. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that a client disconnect settles the event lifecycle when a piped stream's source does not emit 'close', which fails when the mutation removes the resolution from the response close listener.

The bug:

````diff
diff --git a/src/adapters.ts b/src/adapters.ts
index 3bd596c..faa40fb 100644
--- a/src/adapters.ts
+++ b/src/adapters.ts
@@ -95,7 +95,7 @@ function callNodeHandler(
           // its resources (file descriptors, sockets) held. Destroy it to settle both.
           const onResClose = () => {
             stream.destroy();
-            resolve(kHandled);
+            ;
           };
           const settle = (cb: () => void) => {
             res.removeListener("close", onResClose);
````

The test that catches it:

````diff
diff --git a/test/app.test.ts b/test/app.test.ts
index 19b97bf..fdb4b37 100644
--- a/test/app.test.ts
+++ b/test/app.test.ts
@@ -496,6 +496,35 @@ describeMatrix("app", (t, { it, expect, describe }) => {
     },
   );
 
+  it.skipIf(t.target !== "node")(
+    "fromNodeHandler + piping (client disconnect settles the event when the source never emits close)",
+    async () => {
+      // Destroying a source created with `emitClose: false` emits no "close" event,
+      // so the event has to settle from the response closing alone.
+      const { promise: disposed, resolve: onDisposed } = Promise.withResolvers<boolean>();
+
+      t.app.use((event) => {
+        onDispose(event, () => onDisposed(true));
+      });
+      t.app.all(
+        "/*",
+        fromNodeHandler((_req, res) => {
+          const source = new NodeStreamReadable({ emitClose: false, read() {} });
+          source.push("item1");
+          source.pipe(res);
+        }),
+      );
+
+      const controller = new AbortController();
+      const res = await t.fetch("/", { signal: controller.signal });
+      await res.body!.getReader().read();
+      controller.abort();
+
+      const timeout = new Promise<boolean>((r) => setTimeout(() => r(false), 2000));
+      expect(await Promise.race([disposed, timeout])).toBe(true);
+    },
+  );
+
   it.skipIf(t.target !== "node")(
     "fromNodeHandler middleware removes its response listeners once it calls next()",
     async () => {
````

Passes on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3532 passed | 81 skipped (3613)
   Start at  20:02:04
   Duration  5.92s (tests 62%, import 28%, transform 8%, worker 1%)

    Isolate  81 workers spawned · ~396ms startup each (spawn + environment, per file)
             at least ~1.74s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
[h3] CORS: `credentials: true` with wildcard `exposeHeaders` has no effect. Browsers treat `*` literally on credentialed requests — list the headers explicitly.

stderr | test/rules/rules.test.ts > cors rule > drops credentials when a merge re-forms wildcard-origin + credentials
[h3] rules: `cors` rule resolved to `credentials: true` with a wildcard origin after merge — dropping `credentials` (an `Access-Control-Allow-Origin: *` + credentials response is rejected by browsers). Set an explicit `origin` allowlist on the more specific rule.

(node:3912) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:38584) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/app.test.ts > app > node > fromNodeHandler + piping (client disconnect settles the event when the source never emits close) (node)
AssertionError: expected false to be true // Object.is equality

- Expected
+ Received

- true
+ false

 ❯ test/app.test.ts:524:55
    522|
    523|       const timeout = new Promise<boolean>((r) => setTimeout(() => r(f…
    524|       expect(await Promise.race([disposed, timeout])).toBe(true);
       |                                                       ^
    525|     },
    526|   );

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3532 passed | 81 skipped (3613)
   Start at  20:02:19
   Duration  9.24s (tests 64%, import 28%, transform 7%, worker 1%)

    Isolate  81 workers spawned · ~581ms startup each (spawn + environment, per file)
             at least ~2.56s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/_deprecated.ts:222` negated condition (8144e7546beb)

Commit `e836c0845c81053c12ff1e06eb390b9b7887a112` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that calling `setResponseStatus` updates the response status code, which fails when the condition is negated by the mutation.

The bug:

````diff
diff --git a/src/_deprecated.ts b/src/_deprecated.ts
index e33ccaf..6bd992f 100644
--- a/src/_deprecated.ts
+++ b/src/_deprecated.ts
@@ -219,7 +219,7 @@ export function getResponseStatus(event: H3Event): number {
 
 /** @deprecated Please directly set `event.res.status` and `event.res.statusText` */
 export function setResponseStatus(event: H3Event, code?: number, text?: string): void {
-  if (code) {
+  if (!(code)) {
     event.res.status = sanitizeStatusCode(code, event.res.status);
   }
   if (text) {
````

The test that catches it:

````diff
diff --git a/test/deprecated.test.ts b/test/deprecated.test.ts
index 01743e2..f65de15 100644
--- a/test/deprecated.test.ts
+++ b/test/deprecated.test.ts
@@ -5,6 +5,7 @@ import {
   getResponseStatus,
   setResponseHeader,
   setResponseHeaders,
+  setResponseStatus,
 } from "../src/index.ts";
 import { describeMatrix } from "./_setup.ts";
 
@@ -106,4 +107,15 @@ describeMatrix("deprecated utils", (ctx, { it, expect }) => {
     expect(initial).toBe(200);
     expect(updated).toBe(418);
   });
+
+  it("setResponseStatus sets the response status code", async () => {
+    ctx.app.get("/", (event) => {
+      setResponseStatus(event, 418);
+      return "ok";
+    });
+
+    const res = await ctx.fetch("/");
+    expect(res.status).toBe(418);
+    expect(await res.text()).toBe("ok");
+  });
 });
````

Passes on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3510 passed | 80 skipped (3590)
   Start at  18:41:04
   Duration  5.64s (tests 62%, import 28%, transform 8%, worker 1%)

    Isolate  75 workers spawned · ~387ms startup each (spawn + environment, per file)
             at least ~1.55s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
+ 200

 ❯ test/deprecated.test.ts:118:24
    116|
    117|     const res = await ctx.fetch("/");
    118|     expect(res.status).toBe(418);
       |                        ^
    119|     expect(await res.text()).toBe("ok");
    120|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  test/deprecated.test.ts > deprecated utils > node > setResponseStatus sets the response status code (node)
AssertionError: expected 200 to be 418 // Object.is equality

- Expected
+ Received

- 418
+ 200

 ❯ test/deprecated.test.ts:118:24
    116|
    117|     const res = await ctx.fetch("/");
    118|     expect(res.status).toBe(418);
       |                        ^
    119|     expect(await res.text()).toBe("ok");
    120|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯
````

Full suite on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3510 passed | 80 skipped (3590)
   Start at  18:41:17
   Duration  7.14s (tests 61%, import 30%, transform 7%, worker 1%)

    Isolate  75 workers spawned · ~495ms startup each (spawn + environment, per file)
             at least ~1.98s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/adapters.ts:140` removed call (818f5d7ac54e)

Commit `29d066e6838ee78f7d2fdd1f03f6aa29f4bdb730` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that errors emitted on the Node response object are captured by the handler and trigger the error hook, which fails when the error listener is removed by the mutation.

The bug:

````diff
diff --git a/src/adapters.ts b/src/adapters.ts
index 3bd596c..6697c0e 100644
--- a/src/adapters.ts
+++ b/src/adapters.ts
@@ -137,7 +137,7 @@ function callNodeHandler(
     };
     res.once("close", onResEnd);
     res.once("finish", onResEnd);
-    res.once("error", onResError);
+    ;
     res.once("pipe", onResPipe);
     try {
       if (isMiddleware) {
````

The test that catches it:

````diff
diff --git a/test/app.test.ts b/test/app.test.ts
index 2e21976..9824704 100644
--- a/test/app.test.ts
+++ b/test/app.test.ts
@@ -645,6 +645,33 @@ describeMatrix("app", (t, { it, expect, describe }) => {
     },
   );
 
+  it.skipIf(t.target !== "node")(
+    "fromNodeHandler middleware reports an error emitted by the response",
+    async () => {
+      const responseError = new Error("Response Error");
+      t.app.all(
+        "/*",
+        fromNodeHandler((_req, res, _next) => {
+          // Keeps the emitted error from being thrown when nothing else listens for it
+          res.on("error", () => {});
+          setImmediate(() => {
+            res.emit("error", responseError);
+            // Ends the request if the error was missed, so the test fails without hanging
+            setTimeout(() => {
+              if (!res.headersSent) res.end("error missed");
+            }, 200);
+          });
+        }),
+      );
+
+      const res = await t.fetch("/");
+      expect(res.status).toBe(500);
+      expect(t.hooks.onError).toHaveBeenCalledTimes(1);
+      expect(t.errors[0].cause).toBe(responseError);
+      t.errors = [];
+    },
+  );
+
   it.skipIf(t.target !== "node")(
     "fromNodeHandler + piping into an already destroyed response releases the source unread",
     async () => {
````

Passes on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3539 passed | 88 skipped (3627)
   Start at  20:26:48
   Duration  7.44s (tests 60%, import 30%, transform 8%, worker 2%)

    Isolate  81 workers spawned · ~485ms startup each (spawn + environment, per file)
             at least ~2.13s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
[h3] rules: `cors` rule resolved to `credentials: true` with a wildcard origin after merge — dropping `credentials` (an `Access-Control-Allow-Origin: *` + credentials response is rejected by browsers). Set an explicit `origin` allowlist on the more specific rule.

stderr | test/rules/cache.test.ts > cache rule (ocache-backed, h3/rules/cache) > never bakes reflected CORS headers into the shared cache (cors + swr)
[h3] CORS: `credentials: true` with wildcard `exposeHeaders` has no effect. Browsers treat `*` literally on credentialed requests — list the headers explicitly.

(node:27892) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:34156) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/app.test.ts > app > node > fromNodeHandler middleware reports an error emitted by the response (node)
AssertionError: expected 200 to be 500 // Object.is equality

- Expected
+ Received

- 500
+ 200

 ❯ test/app.test.ts:668:26
    666|
    667|       const res = await t.fetch("/");
    668|       expect(res.status).toBe(500);
       |                          ^
    669|       expect(t.hooks.onError).toHaveBeenCalledTimes(1);
    670|       expect(t.errors[0].cause).toBe(responseError);

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3539 passed | 88 skipped (3627)
   Start at  20:27:06
   Duration  8.77s (tests 63%, import 28%, transform 7%, worker 1%)

    Isolate  81 workers spawned · ~579ms startup each (spawn + environment, per file)
             at least ~2.55s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/adapters.ts:28` logical (83433f54e07e)

Commit `18b06f8ae68fc354b2150c2cd10a1fd58fa25753` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that an explicitly provided context argument takes precedence over request.context when using toWebHandler.

The bug:

````diff
diff --git a/src/adapters.ts b/src/adapters.ts
index 3bd596c..873a00a 100644
--- a/src/adapters.ts
+++ b/src/adapters.ts
@@ -25,7 +25,7 @@ export function toWebHandler(
   app: H3,
 ): (request: ServerRequest, context?: H3EventContext) => Promise<Response> {
   return (request, context) => {
-    return Promise.resolve(app.request(request, undefined, context || request.context));
+    return Promise.resolve(app.request(request, undefined, context && request.context));
   };
 }
````

The test that catches it:

````diff
diff --git a/test/unit/adapters.test.ts b/test/unit/adapters.test.ts
new file mode 100644
index 0000000..0ad56db
--- /dev/null
+++ b/test/unit/adapters.test.ts
@@ -0,0 +1,20 @@
+import { describe, expect, it } from "vitest";
+import { H3, toWebHandler } from "../../src/index.ts";
+import type { ServerRequest } from "srvx";
+
+describe("toWebHandler", () => {
+  const createHandler = () =>
+    toWebHandler(new H3().get("/", (event) => ({ from: event.context.from })));
+
+  it("passes the explicit context to the app", async () => {
+    const res = await createHandler()(new Request("http://localhost/"), { from: "argument" });
+    expect(await res.json()).toEqual({ from: "argument" });
+  });
+
+  it("prefers the explicit context over request.context", async () => {
+    const request: ServerRequest = new Request("http://localhost/");
+    request.context = { from: "request" };
+    const res = await createHandler()(request, { from: "argument" });
+    expect(await res.json()).toEqual({ from: "argument" });
+  });
+});
````

Passes on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3531 passed | 80 skipped (3611)
   Start at  19:35:13
   Duration  6.62s (tests 63%, import 29%, transform 7%, worker 1%)

    Isolate  81 workers spawned · ~427ms startup each (spawn + environment, per file)
             at least ~1.88s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
 ❯ test/unit/adapters.test.ts:11:30
      9|   it("passes the explicit context to the app", async () => {
     10|     const res = await createHandler()(new Request("http://localhost/")…
     11|     expect(await res.json()).toEqual({ from: "argument" });
       |                              ^
     12|   });
     13|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  test/unit/adapters.test.ts > toWebHandler > prefers the explicit context over request.context
AssertionError: expected { from: 'request' } to deeply equal { from: 'argument' }

- Expected
+ Received

  {
-   "from": "argument",
+   "from": "request",
  }

 ❯ test/unit/adapters.test.ts:18:30
     16|     request.context = { from: "request" };
     17|     const res = await createHandler()(request, { from: "argument" });
     18|     expect(await res.json()).toEqual({ from: "argument" });
       |                              ^
     19|   });
     20| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯
````

Full suite on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3531 passed | 80 skipped (3611)
   Start at  19:35:29
   Duration  7.57s (tests 63%, import 28%, transform 7%, worker 2%)

    Isolate  81 workers spawned · ~479ms startup each (spawn + environment, per file)
             at least ~2.11s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/adapters.ts:139` removed call (855f245375cd)

Commit `dd2c3edc2f6475a22d9c1ddfec8588f78c812161` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that `res.once("finish", ...)` is necessary to settle responses on persistent connections where the "close" event is not fired immediately upon completion.

The bug:

````diff
diff --git a/src/adapters.ts b/src/adapters.ts
index 3bd596c..a3ce2ca 100644
--- a/src/adapters.ts
+++ b/src/adapters.ts
@@ -136,7 +136,7 @@ function callNodeHandler(
       );
     };
     res.once("close", onResEnd);
-    res.once("finish", onResEnd);
+    ;
     res.once("error", onResError);
     res.once("pipe", onResPipe);
     try {
````

The test that catches it:

````diff
diff --git a/test/app.test.ts b/test/app.test.ts
index e0ba61c..2e21976 100644
--- a/test/app.test.ts
+++ b/test/app.test.ts
@@ -1,5 +1,12 @@
 import { vi } from "vitest";
-import { Readable as NodeStreamReadable, Transform as NodeStreamTransoform } from "node:stream";
+import { IncomingMessage, ServerResponse } from "node:http";
+import type { Socket } from "node:net";
+import {
+  PassThrough,
+  Readable as NodeStreamReadable,
+  Transform as NodeStreamTransoform,
+} from "node:stream";
+import { toNodeHandler } from "../src/_entries/node.ts";
 import { fromNodeHandler } from "../src/adapters.ts";
 import { withBase } from "../src/utils/base.ts";
 import { HTTPError } from "../src/error.ts";
@@ -603,6 +610,41 @@ describeMatrix("app", (t, { it, expect, describe }) => {
     },
   );
 
+  it.skipIf(t.target !== "node")(
+    "fromNodeHandler middleware settles the event once the response finishes on an open socket",
+    async () => {
+      // Only `http.Server` closes a response right after it finishes. With a response
+      // driven over a custom socket, "close" is not emitted while the socket stays open.
+      const { promise: responded, resolve: onResponded } = Promise.withResolvers<boolean>();
+
+      t.app.use(onResponse(() => onResponded(true)));
+      t.app.all(
+        "/*",
+        fromNodeHandler((_req, res, _next) => {
+          res.end("done");
+        }),
+      );
+
+      const socket = new PassThrough() as unknown as Socket;
+      const req = new IncomingMessage(socket);
+      req.method = "GET";
+      req.url = "/";
+      req.headers.host = "localhost";
+      const res = new ServerResponse(req);
+      res.assignSocket(socket);
+      toNodeHandler(t.app)(req, res);
+
+      const timeout = new Promise<boolean>((r) => setTimeout(() => r(false), 2000));
+      try {
+        expect(await Promise.race([responded, timeout])).toBe(true);
+        expect(res.writableFinished).toBe(true);
+        expect(socket.destroyed).toBe(false);
+      } finally {
+        socket.destroy();
+      }
+    },
+  );
+
   it.skipIf(t.target !== "node")(
     "fromNodeHandler + piping into an already destroyed response releases the source unread",
     async () => {
````

Passes on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3538 passed | 87 skipped (3625)
   Start at  20:24:25
   Duration  7.20s (tests 62%, import 29%, transform 8%, worker 1%)

    Isolate  81 workers spawned · ~474ms startup each (spawn + environment, per file)
             at least ~2.08s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
[h3] rules: `cors` rule resolved to `credentials: true` with a wildcard origin after merge — dropping `credentials` (an `Access-Control-Allow-Origin: *` + credentials response is rejected by browsers). Set an explicit `origin` allowlist on the more specific rule.

(node:29420) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)
stderr | test/rules/cache.test.ts > cache rule (ocache-backed, h3/rules/cache) > never bakes reflected CORS headers into the shared cache (cors + swr)
[h3] CORS: `credentials: true` with wildcard `exposeHeaders` has no effect. Browsers treat `*` literally on credentialed requests — list the headers explicitly.

(node:13928) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/app.test.ts > app > node > fromNodeHandler middleware settles the event once the response finishes on an open socket (node)
AssertionError: expected false to be true // Object.is equality

- Expected
+ Received

- true
+ false

 ❯ test/app.test.ts:639:58
    637|       const timeout = new Promise<boolean>((r) => setTimeout(() => r(f…
    638|       try {
    639|         expect(await Promise.race([responded, timeout])).toBe(true);
       |                                                          ^
    640|         expect(res.writableFinished).toBe(true);
    641|         expect(socket.destroyed).toBe(false);

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3538 passed | 87 skipped (3625)
   Start at  20:24:41
   Duration  8.81s (tests 64%, import 27%, transform 8%, worker 1%)

    Isolate  81 workers spawned · ~557ms startup each (spawn + environment, per file)
             at least ~2.45s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/error.ts:184` logical (8cf35ac33f29)

Commit `5c09c43d3f4aca7905475b08b39386b35036bba2` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that `statusMessage` is correctly prioritized and passed through without being short-circuited by logical AND operator mutations.

The bug:

````diff
diff --git a/src/error.ts b/src/error.ts
index 0434f31..2261e26 100644
--- a/src/error.ts
+++ b/src/error.ts
@@ -182,7 +182,7 @@ export class HTTPError<TData = unknown> extends Error implements ErrorBody<TData
 
     const statusText = sanitizeStatusMessage(
       (details as ErrorBody)?.statusText ||
-        (details as ErrorInput)?.statusMessage ||
+        (details as ErrorInput)?.statusMessage &&
         (details?.cause as ErrorBody)?.statusText ||
         (details?.cause as ErrorInput)?.statusMessage,
     );
````

The test that catches it:

````diff
diff --git a/test/errors.test.ts b/test/errors.test.ts
index 4942467..0fdafdd 100644
--- a/test/errors.test.ts
+++ b/test/errors.test.ts
@@ -264,6 +264,35 @@ describeMatrix("errors", (t, { it, expect, describe }) => {
     t.errors = [];
   });
 
+  it("uses deprecated statusMessage without a cause", async () => {
+    t.app.get("/", () => {
+      throw new HTTPError({ statusCode: 400, statusMessage: "Custom Status" });
+    });
+
+    const res = await t.fetch("/");
+    expect(res.status).toBe(400);
+    expect(res.statusText).toBe("Custom Status");
+    expect(await res.json()).toMatchObject({ status: 400, statusText: "Custom Status" });
+
+    t.errors = [];
+  });
+
+  it("prefers own deprecated statusMessage over statusText from cause", async () => {
+    t.app.get("/", () => {
+      throw new HTTPError({
+        statusCode: 400,
+        statusMessage: "Own Status",
+        cause: { statusText: "Cause Status" },
+      });
+    });
+
+    const res = await t.fetch("/");
+    expect(res.status).toBe(400);
+    expect(res.statusText).toBe("Own Status");
+
+    t.errors = [];
+  });
+
   it("error headers", async () => {
     t.app.config.onError = async (error, event) => {
       const headers = new Headers(event.res.headers);
````

Passes on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3544 passed | 89 skipped (3633)
   Start at  20:59:58
   Duration  7.91s (tests 60%, import 31%, transform 7%, worker 1%)

    Isolate  81 workers spawned · ~506ms startup each (spawn + environment, per file)
             at least ~2.23s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
+ Received

- Custom Status

 ❯ test/errors.test.ts:274:28
    272|     const res = await t.fetch("/");
    273|     expect(res.status).toBe(400);
    274|     expect(res.statusText).toBe("Custom Status");
       |                            ^
    275|     expect(await res.json()).toMatchObject({ status: 400, statusText: …
    276|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  test/errors.test.ts > errors > web > prefers own deprecated statusMessage over statusText from cause (web)
 FAIL  test/errors.test.ts > errors > node > prefers own deprecated statusMessage over statusText from cause (node)
AssertionError: expected 'Cause Status' to be 'Own Status' // Object.is equality

Expected: "Own Status"
Received: "Cause Status"

 ❯ test/errors.test.ts:291:28
    289|     const res = await t.fetch("/");
    290|     expect(res.status).toBe(400);
    291|     expect(res.statusText).toBe("Own Status");
       |                            ^
    292|
    293|     t.errors = [];

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯
````

Full suite on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3544 passed | 89 skipped (3633)
   Start at  21:00:16
   Duration  9.07s (tests 64%, import 27%, transform 7%, worker 1%)

    Isolate  81 workers spawned · ~554ms startup each (spawn + environment, per file)
             at least ~2.44s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/middleware.ts:19` comparison (9481fc82a538)

Commit `a1b6c71382f68cda41bbb75e86f1a6ec3de0a3f1` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly catches that a middleware taking 1 argument (`event`) is incorrectly treated as a fast-path middleware without `next`, altering execution order and trace spans.

The bug:

````diff
diff --git a/src/middleware.ts b/src/middleware.ts
index 9d6f762..25b6f4c 100644
--- a/src/middleware.ts
+++ b/src/middleware.ts
@@ -16,7 +16,7 @@ export function normalizeMiddleware(
   opts: MiddlewareOptions & { route?: string } = {},
 ): Middleware {
   const matcher = createMatcher(opts);
-  if (!matcher && (input.length > 1 || input.constructor?.name === "AsyncFunction")) {
+  if (!matcher && (input.length >= 1 || input.constructor?.name === "AsyncFunction")) {
     return input; // Fast path: async or with explicit next() and no matcher filters
   }
   return (event, next) => {
````

The test that catches it:

````diff
diff --git a/test/tracing.test.ts b/test/tracing.test.ts
index e07ff5f..12da544 100644
--- a/test/tracing.test.ts
+++ b/test/tracing.test.ts
@@ -1186,6 +1186,32 @@ describe("tracing channels for H3Core instances", () => {
   });
 });
 
+describe("tracing plugin registered after middleware", () => {
+  it("nests the route span inside a middleware that takes no `next`", async () => {
+    const app = new H3();
+    app.use((event) => {
+      event.context.visited = true;
+    });
+    app.register(tracingPlugin());
+    app.get("/test", (event) => `visited:${event.context.visited}`);
+
+    const listener = createTracingListener();
+    try {
+      const res = await app.request("/test");
+      expect(await res.text()).toBe("visited:true");
+    } finally {
+      listener.cleanup();
+    }
+
+    const spans = listener.events.flatMap((e) => {
+      if (e.start) return [`start ${e.start.data.type}`];
+      if (e.asyncEnd) return [`finish ${e.asyncEnd.data.type}`];
+      return [];
+    });
+    expect(spans).toEqual(["start middleware", "start route", "finish route", "finish middleware"]);
+  });
+});
+
 describe("wrapHandlerWithTracing", () => {
   it("wraps a handler so route traces are emitted", async () => {
     const listener = createTracingListener();
````

Passes on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3548 passed | 89 skipped (3637)
   Start at  23:05:11
   Duration  5.28s (tests 61%, import 29%, transform 8%, worker 2%)

    Isolate  81 workers spawned · ~337ms startup each (spawn + environment, per file)
             at least ~1.48s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
(node:42560) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:39500) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/tracing.test.ts > tracing plugin registered after middleware > nests the route span inside a middleware that takes no `next`
AssertionError: expected [ 'start middleware', …(3) ] to deeply equal [ 'start middleware', …(3) ]

- Expected
+ Received

  [
    "start middleware",
+   "finish middleware",
    "start route",
    "finish route",
-   "finish middleware",
  ]

 ❯ test/tracing.test.ts:1211:19
    1209|       return [];
    1210|     });
    1211|     expect(spans).toEqual(["start middleware", "start route", "finish …
       |                   ^
    1212|   });
    1213| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3548 passed | 89 skipped (3637)
   Start at  23:05:24
   Duration  5.75s (tests 61%, import 29%, transform 8%, worker 2%)

    Isolate  81 workers spawned · ~364ms startup each (spawn + environment, per file)
             at least ~1.60s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/_entries/service-worker.ts:13` removed call (aca5d5c1cad5)

Commit `c2c82195c3fb281d40ff590398eb8486bb12c429` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that calling `serve()` freezes the H3 application, preventing further route registration, which fails when the `freezeApp(app)` call is removed by the mutation.

The bug:

````diff
diff --git a/src/_entries/service-worker.ts b/src/_entries/service-worker.ts
index a871290..7d04242 100644
--- a/src/_entries/service-worker.ts
+++ b/src/_entries/service-worker.ts
@@ -10,6 +10,6 @@ export * from "../index.ts";
  * Serve the H3 app.
  */
 export function serve(app: H3, options?: Omit<ServerOptions, "fetch">): Server {
-  freezeApp(app);
+  ;
   return srvxServe({ fetch: app.fetch, ...options }) as Server;
 }
````

The test that catches it:

````diff
diff --git a/test/unit/service-worker-entry.test.ts b/test/unit/service-worker-entry.test.ts
new file mode 100644
index 0000000..47e9a7a
--- /dev/null
+++ b/test/unit/service-worker-entry.test.ts
@@ -0,0 +1,20 @@
+import { describe, expect, it } from "vitest";
+import { H3, serve } from "../../src/_entries/service-worker.ts";
+
+describe("service-worker entry", () => {
+  it("serve() freezes the app", async () => {
+    const app = new H3().get("/", () => "ok");
+
+    // `manual` avoids registering service worker listeners, so this also runs in Node.js
+    const server = serve(app, { manual: true });
+
+    expect(() => app.get("/late", () => "late")).toThrow(
+      "Cannot add routes after the server init.",
+    );
+    expect(Object.isFrozen(app.config)).toBe(true);
+
+    // Routes registered before `serve()` keep working
+    const res = await server.fetch(new Request("http://localhost/"));
+    expect(await res.text()).toBe("ok");
+  });
+});
````

Passes on the original:

````

 Test Files  79 passed | 1 skipped (80)
      Tests  3529 passed | 80 skipped (3609)
   Start at  19:33:19
   Duration  6.73s (tests 58%, import 31%, transform 9%, worker 2%)

    Isolate  80 workers spawned · ~451ms startup each (spawn + environment, per file)
             at least ~1.96s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
[h3] CORS: `credentials: true` with wildcard `exposeHeaders` has no effect. Browsers treat `*` literally on credentialed requests — list the headers explicitly.

stderr | test/rules/rules.test.ts > cors rule > drops credentials when a merge re-forms wildcard-origin + credentials
[h3] rules: `cors` rule resolved to `credentials: true` with a wildcard origin after merge — dropping `credentials` (an `Access-Control-Allow-Origin: *` + credentials response is rejected by browsers). Set an explicit `origin` allowlist on the more specific rule.

(node:20028) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:22184) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/unit/service-worker-entry.test.ts > service-worker entry > serve() freezes the app
AssertionError: expected [Function] to throw an error

- Expected:
null

+ Received:
undefined

 ❯ test/unit/service-worker-entry.test.ts:11:50
      9|     const server = serve(app, { manual: true });
     10|
     11|     expect(() => app.get("/late", () => "late")).toThrow(
       |                                                  ^
     12|       "Cannot add routes after the server init.",
     13|     );

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````

 Test Files  79 passed | 1 skipped (80)
      Tests  3529 passed | 80 skipped (3609)
   Start at  19:33:35
   Duration  7.75s (tests 58%, import 30%, transform 10%, worker 1%)

    Isolate  80 workers spawned · ~484ms startup each (spawn + environment, per file)
             at least ~2.10s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/h3.ts:293` logical (b60fd34e9035)

Commit `099a12c6adbe2b27c02b7603f3dc73b50e5777c9` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly targets a mutation that incorrectly treats functions with a `handler` property as sub-apps via `mount` instead of treating them as middleware.

The bug:

````diff
diff --git a/src/h3.ts b/src/h3.ts
index a3ef3a9..d3cb6e4 100644
--- a/src/h3.ts
+++ b/src/h3.ts
@@ -290,7 +290,7 @@ export const H3 = /* @__PURE__ */ (() => {
         fn = arg1 as Middleware | H3Type;
         opts = arg2 as MiddlewareOptions;
       }
-      if (typeof fn !== "function" && "handler" in (fn as object)) {
+      if (typeof fn !== "function" || "handler" in (fn as object)) {
         return this.mount(route || "", fn);
       }
       this["~middleware"].push(normalizeMiddleware(fn as Middleware, { ...opts, route }));
````

The test that catches it:

````diff
diff --git a/test/unit/h3.test.ts b/test/unit/h3.test.ts
index 2ac847d..8094154 100644
--- a/test/unit/h3.test.ts
+++ b/test/unit/h3.test.ts
@@ -9,6 +9,16 @@ describe("H3", () => {
     expect(pluginA).toHaveBeenCalledWith(app);
     expect(pluginB).toHaveBeenCalledWith(app);
   });
+
+  it("use() registers a function with a `handler` property as middleware", async () => {
+    const middleware = Object.assign(() => "from middleware", {
+      handler: () => "from handler property",
+    });
+    const app = new H3().use(middleware).get("/", () => "from route");
+
+    const res = await app.request("/");
+    expect(await res.text()).toBe("from middleware");
+  });
 });
 
 describe("H3 onResponse hook", () => {
````

Passes on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3547 passed | 89 skipped (3636)
   Start at  22:17:34
   Duration  6.16s (tests 59%, import 30%, transform 10%, worker 1%)

    Isolate  81 workers spawned · ~391ms startup each (spawn + environment, per file)
             at least ~1.72s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
(Use `node --trace-warnings ...` to show where the warning was created)
stderr | test/rules/cache.test.ts > cache rule (ocache-backed, h3/rules/cache) > never bakes reflected CORS headers into the shared cache (cors + swr)
[h3] CORS: `credentials: true` with wildcard `exposeHeaders` has no effect. Browsers treat `*` literally on credentialed requests — list the headers explicitly.

stderr | test/rules/rules.test.ts > cors rule > reflects an allowlisted origin and honors credentials
[h3] CORS: `credentials: true` with wildcard `exposeHeaders` has no effect. Browsers treat `*` literally on credentialed requests — list the headers explicitly.

stderr | test/rules/rules.test.ts > cors rule > drops credentials when a merge re-forms wildcard-origin + credentials
[h3] rules: `cors` rule resolved to `credentials: true` with a wildcard origin after merge — dropping `credentials` (an `Access-Control-Allow-Origin: *` + credentials response is rejected by browsers). Set an explicit `origin` allowlist on the more specific rule.

(node:37200) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:15208) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/unit/h3.test.ts > H3 > use() registers a function with a `handler` property as middleware
TypeError: Cannot read properties of undefined (reading 'length')
 ❯ H3.mount src/h3.ts:188:34
    186|       base = !base || base === "/" ? "" : normalizeRoute(base).replace…
    187|       if ("handler" in input) {
    188|         if (input["~middleware"].length > 0) {
       |                                  ^
    189|           this["~middleware"].push((event, next) => {
    190|             const originalPathname = event.url.pathname;
 ❯ H3.use src/h3.ts:294:21
 ❯ test/unit/h3.test.ts:17:26

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3547 passed | 89 skipped (3636)
   Start at  22:17:48
   Duration  6.73s (tests 62%, import 29%, transform 8%, worker 2%)

    Isolate  81 workers spawned · ~428ms startup each (spawn + environment, per file)
             at least ~1.88s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/_deprecated.ts:175` negated condition (b98c2e27b2b9)

Commit `632214c4374e21c33c6d53ae5c05716dfc21a16a` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3-flash-preview: The mutation swaps the logic for handling single strings vs arrays of strings. The test correctly identifies that arrays are no longer iterated and strings are incorrectly treated as iterables.

The bug:

````diff
diff --git a/src/_deprecated.ts b/src/_deprecated.ts
index e33ccaf..9d32c0f 100644
--- a/src/_deprecated.ts
+++ b/src/_deprecated.ts
@@ -172,7 +172,7 @@ export function getResponseStatusText(event: H3Event): string {
 
 /** @deprecated Please use `event.res.headers.append(name, value)` */
 export function appendResponseHeader(event: H3Event, name: string, value: string | string[]): void {
-  if (Array.isArray(value)) {
+  if (!(Array.isArray(value))) {
     for (const valueItem of value) {
       event.res.headers.append(name, valueItem);
     }
````

The test that catches it:

````diff
diff --git a/test/deprecated.test.ts b/test/deprecated.test.ts
index 2ab7ce7..7b5169b 100644
--- a/test/deprecated.test.ts
+++ b/test/deprecated.test.ts
@@ -1,4 +1,4 @@
-import { getMethod, getRequestHeader } from "../src/index.ts";
+import { appendResponseHeader, getMethod, getRequestHeader } from "../src/index.ts";
 import { describeMatrix } from "./_setup.ts";
 
 describeMatrix("deprecated utils", (ctx, { it, expect }) => {
@@ -28,4 +28,25 @@ describeMatrix("deprecated utils", (ctx, { it, expect }) => {
     const resWithDefault = await ctx.fetch("/default");
     expect(await resWithDefault.text()).toBe("GET");
   });
+
+  it("appendResponseHeader appends a string value as a whole", async () => {
+    ctx.app.get("/", (event) => {
+      appendResponseHeader(event, "x-test", "foo");
+      appendResponseHeader(event, "x-test", "bar");
+      return "ok";
+    });
+
+    const res = await ctx.fetch("/");
+    expect(res.headers.get("x-test")).toBe("foo, bar");
+  });
+
+  it("appendResponseHeader appends each array item separately", async () => {
+    ctx.app.get("/", (event) => {
+      appendResponseHeader(event, "set-cookie", ["a=1", "b=2"]);
+      return "ok";
+    });
+
+    const res = await ctx.fetch("/");
+    expect(res.headers.getSetCookie()).toEqual(["a=1", "b=2"]);
+  });
 });
````

Passes on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3500 passed | 80 skipped (3580)
   Start at  18:22:00
   Duration  7.12s (tests 64%, import 28%, transform 6%, worker 2%)

    Isolate  75 workers spawned · ~478ms startup each (spawn + environment, per file)
             at least ~1.91s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
     38|
     39|     const res = await ctx.fetch("/");
     40|     expect(res.headers.get("x-test")).toBe("foo, bar");
       |                                       ^
     41|   });
     42|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[3/4]⎯

 FAIL  test/deprecated.test.ts > deprecated utils > node > appendResponseHeader appends each array item separately (node)
AssertionError: expected [ 'a=1,b=2' ] to deeply equal [ 'a=1', 'b=2' ]

- Expected
+ Received

  [
-   "a=1",
-   "b=2",
+   "a=1,b=2",
  ]

 ❯ test/deprecated.test.ts:50:40
     48|
     49|     const res = await ctx.fetch("/");
     50|     expect(res.headers.getSetCookie()).toEqual(["a=1", "b=2"]);
       |                                        ^
     51|   });
     52| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[4/4]⎯
````

Full suite on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3500 passed | 80 skipped (3580)
   Start at  18:22:17
   Duration  8.24s (tests 63%, import 27%, transform 9%, worker 1%)

    Isolate  75 workers spawned · ~538ms startup each (spawn + environment, per file)
             at least ~2.15s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/_deprecated.ts:196` removed call (cc40bb635b8f)

Commit `513270a7b91dad583169fac7d00ef88ad2fa6d53` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test verifies that setting a response header using a string correctly overwrites any previous value, catching the mutation where `event.res.headers.set` was replaced with a no-op.

The bug:

````diff
diff --git a/src/_deprecated.ts b/src/_deprecated.ts
index e33ccaf..6b14bd9 100644
--- a/src/_deprecated.ts
+++ b/src/_deprecated.ts
@@ -193,7 +193,7 @@ export function setResponseHeader(event: H3Event, name: string, value: string |
       event.res.headers.append(name, valueItem);
     }
   } else {
-    event.res.headers.set(name, value);
+    ;
   }
 }
````

The test that catches it:

````diff
diff --git a/test/deprecated.test.ts b/test/deprecated.test.ts
index 1bcc7bf..da9dec7 100644
--- a/test/deprecated.test.ts
+++ b/test/deprecated.test.ts
@@ -55,6 +55,17 @@ describeMatrix("deprecated utils", (ctx, { it, expect }) => {
     expect(res.headers.getSetCookie()).toEqual(["a=1", "b=2"]);
   });
 
+  it("setResponseHeader replaces the existing value with a string value", async () => {
+    ctx.app.get("/", (event) => {
+      setResponseHeader(event, "x-test", "old");
+      setResponseHeader(event, "x-test", "new");
+      return "ok";
+    });
+
+    const res = await ctx.fetch("/");
+    expect(res.headers.get("x-test")).toBe("new");
+  });
+
   it("setResponseHeader replaces existing values with the array items", async () => {
     ctx.app.get("/", (event) => {
       setResponseHeader(event, "x-test", "old");
````

Passes on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3504 passed | 80 skipped (3584)
   Start at  18:33:12
   Duration  5.64s (tests 61%, import 29%, transform 8%, worker 1%)

    Isolate  75 workers spawned · ~379ms startup each (spawn + environment, per file)
             at least ~1.52s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
null

 ❯ test/deprecated.test.ts:66:39
     64|
     65|     const res = await ctx.fetch("/");
     66|     expect(res.headers.get("x-test")).toBe("new");
       |                                       ^
     67|   });
     68|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  test/deprecated.test.ts > deprecated utils > node > setResponseHeader replaces the existing value with a string value (node)
AssertionError: expected null to be 'new' // Object.is equality

- Expected:
"new"

+ Received:
null

 ❯ test/deprecated.test.ts:66:39
     64|
     65|     const res = await ctx.fetch("/");
     66|     expect(res.headers.get("x-test")).toBe("new");
       |                                       ^
     67|   });
     68|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯
````

Full suite on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3504 passed | 80 skipped (3584)
   Start at  18:33:27
   Duration  7.83s (tests 63%, import 27%, transform 8%, worker 1%)

    Isolate  75 workers spawned · ~528ms startup each (spawn + environment, per file)
             at least ~2.11s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/adapters.ts:158` boolean (d596ad8705e1)

Commit `c6f46ce68df5442b57b83802dcdd443fc30b980a` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that an async rejection in a Node-style middleware sets `unhandled: true` on the resulting HTTPError, which is observable through the error response and error tracking.

The bug:

````diff
diff --git a/src/adapters.ts b/src/adapters.ts
index 3bd596c..c70186d 100644
--- a/src/adapters.ts
+++ b/src/adapters.ts
@@ -155,7 +155,7 @@ function callNodeHandler(
               resolve(void 0);
             }
           }),
-        ).catch((error) => reject(new HTTPError({ cause: error, unhandled: true })));
+        ).catch((error) => reject(new HTTPError({ cause: error, unhandled: false })));
       } else {
         return Promise.resolve((handler as NodeHandler)(req, res))
           .then(() => resolve(kHandled))
````

The test that catches it:

````diff
diff --git a/test/app.test.ts b/test/app.test.ts
index 9824704..9fcf6f2 100644
--- a/test/app.test.ts
+++ b/test/app.test.ts
@@ -672,6 +672,29 @@ describeMatrix("app", (t, { it, expect, describe }) => {
     },
   );
 
+  it.skipIf(t.target !== "node")(
+    "fromNodeHandler middleware hides the message of an async rejection",
+    async () => {
+      const spy = vi.spyOn(console, "error").mockImplementation(() => {});
+      const cause = new Error("Sensitive details");
+      t.app.use(
+        fromNodeHandler(async (_req, _res, _next) => {
+          throw cause;
+        }),
+      );
+
+      const res = await t.fetch("/");
+      const errors = t.errors;
+      t.errors = [];
+      spy.mockRestore();
+
+      expect(res.status).toBe(500);
+      expect(await res.json()).toMatchObject({ unhandled: true, message: "HTTPError" });
+      expect(errors).toHaveLength(1);
+      expect(errors[0].unhandled).toBe(true);
+    },
+  );
+
   it.skipIf(t.target !== "node")(
     "fromNodeHandler + piping into an already destroyed response releases the source unread",
     async () => {
````

Passes on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3540 passed | 89 skipped (3629)
   Start at  20:39:24
   Duration  7.75s (tests 62%, import 29%, transform 7%, worker 2%)

    Isolate  81 workers spawned · ~516ms startup each (spawn + environment, per file)
             at least ~2.27s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
[h3] CORS: `credentials: true` with wildcard `exposeHeaders` has no effect. Browsers treat `*` literally on credentialed requests — list the headers explicitly.

(node:37724) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/app.test.ts > app > node > fromNodeHandler middleware hides the message of an async rejection (node)
AssertionError: expected { status: 500, unhandled: false, …(2) } to match object { unhandled: true, …(1) }
(2 matching properties omitted from actual)

- Expected
+ Received

  {
-   "message": "HTTPError",
-   "unhandled": true,
+   "message": "Sensitive details",
+   "unhandled": false,
  }

 ❯ test/app.test.ts:692:32
    690|
    691|       expect(res.status).toBe(500);
    692|       expect(await res.json()).toMatchObject({ unhandled: true, messag…
       |                                ^
    693|       expect(errors).toHaveLength(1);
    694|       expect(errors[0].unhandled).toBe(true);

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3540 passed | 89 skipped (3629)
   Start at  20:39:42
   Duration  8.77s (tests 62%, import 29%, transform 9%, worker 1%)

    Isolate  81 workers spawned · ~535ms startup each (spawn + environment, per file)
             at least ~2.36s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/adapters.ts:101` removed call (d80f1d3d0dd2)

Commit `e1298f4b9079b8dbcce33b187a96e9aa8aeaa1aa` on `testimony/repairs`. Attempts: 2. Reviewed by google:gemini-3.5-flash-lite: The test correctly checks that the 'close' listener is removed from the response object once the piped source closes, which directly tests the removed line of cleanup code.

The bug:

````diff
diff --git a/src/adapters.ts b/src/adapters.ts
index 3bd596c..64d03d6 100644
--- a/src/adapters.ts
+++ b/src/adapters.ts
@@ -98,7 +98,7 @@ function callNodeHandler(
             resolve(kHandled);
           };
           const settle = (cb: () => void) => {
-            res.removeListener("close", onResClose);
+            ;
             cb();
           };
           const onStreamClose = () => settle(() => resolve(kHandled));
````

The test that catches it:

````diff
diff --git a/test/app.test.ts b/test/app.test.ts
index fdb4b37..60e109d 100644
--- a/test/app.test.ts
+++ b/test/app.test.ts
@@ -555,6 +555,32 @@ describeMatrix("app", (t, { it, expect, describe }) => {
     },
   );
 
+  it.skipIf(t.target !== "node")(
+    "fromNodeHandler + piping removes its response listener once the source closes",
+    async () => {
+      // The response can outlive a piped source (`end: false`): a finished source
+      // must not stay referenced by a "close" listener left on the response
+      let before: number | undefined;
+      let after: number | undefined;
+      t.app.get(
+        "/",
+        fromNodeHandler((_req, res) => {
+          const source = NodeStreamReadable.from(["item1,"]);
+          before = res.listenerCount("close");
+          source.pipe(res, { end: false });
+          source.once("close", () => {
+            after = res.listenerCount("close");
+            res.end("item2");
+          });
+        }),
+      );
+
+      expect(await t.fetch("/").then((r) => r.text())).toBe("item1,item2");
+      expect(before).toBeTypeOf("number");
+      expect(after).toBe(before);
+    },
+  );
+
   it("set headers via event.res + Response (mutable)", async () => {
     t.app.use((event) => {
       event.res.headers.set("x-from-event", "1");
````

Passes on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3533 passed | 82 skipped (3615)
   Start at  20:07:12
   Duration  9.25s (tests 61%, import 31%, transform 7%, worker 2%)

    Isolate  81 workers spawned · ~796ms startup each (spawn + environment, per file)
             at least ~3.50s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
[h3] CORS: `credentials: true` with wildcard `exposeHeaders` has no effect. Browsers treat `*` literally on credentialed requests — list the headers explicitly.

stderr | test/rules/rules.test.ts > cors rule > drops credentials when a merge re-forms wildcard-origin + credentials
[h3] rules: `cors` rule resolved to `credentials: true` with a wildcard origin after merge — dropping `credentials` (an `Access-Control-Allow-Origin: *` + credentials response is rejected by browsers). Set an explicit `origin` allowlist on the more specific rule.

(node:26788) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:41424) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/app.test.ts > app > node > fromNodeHandler + piping removes its response listener once the source closes (node)
AssertionError: expected 2 to be 1 // Object.is equality

- Expected
+ Received

- 1
+ 2

 ❯ test/app.test.ts:580:21
    578|       expect(await t.fetch("/").then((r) => r.text())).toBe("item1,ite…
    579|       expect(before).toBeTypeOf("number");
    580|       expect(after).toBe(before);
       |                     ^
    581|     },
    582|   );

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3533 passed | 82 skipped (3615)
   Start at  20:07:38
   Duration  11.98s (tests 54%, import 29%, transform 16%, worker 2%)

    Isolate  81 workers spawned · ~823ms startup each (spawn + environment, per file)
             at least ~3.62s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/_entries/generic.ts:13` removed call (dfbbca5ddc83)

Commit `eb273302b1f809e57224f6f69416ff6ce1f55c5d` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that calling `serve` freezes the H3 app, failing when the mutation removes the `freezeApp(app)` call.

The bug:

````diff
diff --git a/src/_entries/generic.ts b/src/_entries/generic.ts
index d3cc170..c327045 100644
--- a/src/_entries/generic.ts
+++ b/src/_entries/generic.ts
@@ -10,6 +10,6 @@ export * from "../index.ts";
  * Serve the H3 app.
  */
 export function serve(app: H3, options?: Omit<ServerOptions, "fetch">): Server {
-  freezeApp(app);
+  ;
   return srvxServe({ fetch: app.fetch, ...options });
 }
````

The test that catches it:

````diff
diff --git a/test/unit/generic-entry.test.ts b/test/unit/generic-entry.test.ts
new file mode 100644
index 0000000..7a89611
--- /dev/null
+++ b/test/unit/generic-entry.test.ts
@@ -0,0 +1,18 @@
+import { describe, expect, it } from "vitest";
+import { H3, serve } from "../../src/_entries/generic.ts";
+
+describe("generic entry", () => {
+  it("serve() freezes the app", async () => {
+    const app = new H3().get("/", () => "ok");
+    const server = serve(app);
+
+    expect(Object.isFrozen(app.config)).toBe(true);
+    expect(() => app.get("/late", () => "late")).toThrow(
+      "Cannot add routes after the server init.",
+    );
+
+    // Routes registered before `serve()` keep working
+    const res = await server.fetch(new Request("http://localhost/"));
+    expect(await res.text()).toBe("ok");
+  });
+});
````

Passes on the original:

````

 Test Files  77 passed | 1 skipped (78)
      Tests  3527 passed | 80 skipped (3607)
   Start at  19:29:53
   Duration  7.20s (tests 59%, import 30%, transform 9%, worker 2%)

    Isolate  78 workers spawned · ~493ms startup each (spawn + environment, per file)
             at least ~2.07s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
[h3] CORS: `credentials: true` with wildcard `exposeHeaders` has no effect. Browsers treat `*` literally on credentialed requests — list the headers explicitly.

stderr | test/rules/rules.test.ts > cors rule > drops credentials when a merge re-forms wildcard-origin + credentials
[h3] rules: `cors` rule resolved to `credentials: true` with a wildcard origin after merge — dropping `credentials` (an `Access-Control-Allow-Origin: *` + credentials response is rejected by browsers). Set an explicit `origin` allowlist on the more specific rule.

(node:42556) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:19880) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/unit/generic-entry.test.ts > generic entry > serve() freezes the app
AssertionError: expected false to be true // Object.is equality

- Expected
+ Received

- true
+ false

 ❯ test/unit/generic-entry.test.ts:9:41
      7|     const server = serve(app);
      8|
      9|     expect(Object.isFrozen(app.config)).toBe(true);
       |                                         ^
     10|     expect(() => app.get("/late", () => "late")).toThrow(
     11|       "Cannot add routes after the server init.",

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````

 Test Files  77 passed | 1 skipped (78)
      Tests  3527 passed | 80 skipped (3607)
   Start at  19:30:09
   Duration  7.84s (tests 62%, import 29%, transform 8%, worker 1%)

    Isolate  78 workers spawned · ~504ms startup each (spawn + environment, per file)
             at least ~2.12s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/_deprecated.ts:244` logical (e0f617b293ff)

Commit `fa652166038e09b505526b1cc25497c5c7033054` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that `getResponseHeader` returns the actual header value when present instead of `undefined` due to the mutation.

The bug:

````diff
diff --git a/src/_deprecated.ts b/src/_deprecated.ts
index e33ccaf..a5dacf5 100644
--- a/src/_deprecated.ts
+++ b/src/_deprecated.ts
@@ -241,7 +241,7 @@ export function getResponseHeaders(event: H3Event): Record<string, string> {
 
 /** @deprecated Please use `event.res.headers.get(name)` */
 export function getResponseHeader(event: H3Event, name: string): string | undefined {
-  return event.res.headers.get(name) || undefined;
+  return event.res.headers.get(name) && undefined;
 }
 
 /** @deprecated Please use `event.res.headers.delete(name)` instead. */
````

The test that catches it:

````diff
diff --git a/test/deprecated.test.ts b/test/deprecated.test.ts
index 12e97dd..14bfda6 100644
--- a/test/deprecated.test.ts
+++ b/test/deprecated.test.ts
@@ -3,6 +3,7 @@ import {
   defaultContentType,
   getMethod,
   getRequestHeader,
+  getResponseHeader,
   getResponseStatus,
   setResponseHeader,
   setResponseHeaders,
@@ -93,6 +94,23 @@ describeMatrix("deprecated utils", (ctx, { it, expect }) => {
     expect(res.headers.get("x-test")).toBe("foo, bar");
   });
 
+  it("getResponseHeader returns the header value, or undefined when missing", async () => {
+    let present: unknown;
+    let missing: unknown;
+    ctx.app.get("/", (event) => {
+      event.res.headers.set("x-test", "foo");
+      present = getResponseHeader(event, "X-Test");
+      missing = getResponseHeader(event, "X-Missing");
+      return "ok";
+    });
+
+    const res = await ctx.fetch("/");
+
+    expect(await res.text()).toBe("ok");
+    expect(present).toBe("foo");
+    expect(missing).toBeUndefined();
+  });
+
   it("getResponseStatus returns the status that was set, or 200 by default", async () => {
     let initial: unknown;
     let updated: unknown;
````

Passes on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3518 passed | 80 skipped (3598)
   Start at  18:51:54
   Duration  5.58s (tests 61%, import 30%, transform 8%, worker 1%)

    Isolate  75 workers spawned · ~377ms startup each (spawn + environment, per file)
             at least ~1.51s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````

stderr | test/rules/rules.test.ts > cors rule > drops credentials when a merge re-forms wildcard-origin + credentials
[h3] rules: `cors` rule resolved to `credentials: true` with a wildcard origin after merge — dropping `credentials` (an `Access-Control-Allow-Origin: *` + credentials response is rejected by browsers). Set an explicit `origin` allowlist on the more specific rule.

(node:43376) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:17680) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/deprecated.test.ts > deprecated utils > web > getResponseHeader returns the header value, or undefined when missing (web)
 FAIL  test/deprecated.test.ts > deprecated utils > node > getResponseHeader returns the header value, or undefined when missing (node)
AssertionError: expected undefined to be 'foo' // Object.is equality

- Expected:
"foo"

+ Received:
undefined

 ❯ test/deprecated.test.ts:110:21
    108|
    109|     expect(await res.text()).toBe("ok");
    110|     expect(present).toBe("foo");
       |                     ^
    111|     expect(missing).toBeUndefined();
    112|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3518 passed | 80 skipped (3598)
   Start at  18:52:07
   Duration  6.20s (tests 62%, import 29%, transform 8%, worker 2%)

    Isolate  75 workers spawned · ~422ms startup each (spawn + environment, per file)
             at least ~1.69s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/middleware.ts:67` swapped ternary (eab8fdf466b9)

Commit `79e0e92aed0c4bf67c62da7a2005c4c6dc3449c5` on `testimony/repairs`. Attempts: 2. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that route parameters from multiple matching route-scoped middleware are accumulated in event.context.middlewareParams rather than overwritten.

The bug:

````diff
diff --git a/src/middleware.ts b/src/middleware.ts
index 9d6f762..8e3f2a5 100644
--- a/src/middleware.ts
+++ b/src/middleware.ts
@@ -64,7 +64,7 @@ function createMatcher(opts: MiddlewareOptions & { route?: string }) {
       // A lone spread takes V8's object clone fast path; spreading `undefined`
       // first sends every copy through the slow generic path.
       const prev = event.context.middlewareParams;
-      event.context.middlewareParams = prev ? { ...prev, ...params } : { ...params };
+      event.context.middlewareParams = prev ? ({ ...params }) : ({ ...prev, ...params });
     }
     return true;
   };
````

The test that catches it:

````diff
diff --git a/test/unit/middleware.test.ts b/test/unit/middleware.test.ts
index 6af7ac5..b0baf57 100644
--- a/test/unit/middleware.test.ts
+++ b/test/unit/middleware.test.ts
@@ -85,6 +85,18 @@ describe("composed middleware invalidation", () => {
   });
 });
 
+describe("middlewareParams", () => {
+  test("accumulates params across matching route-scoped middleware", async () => {
+    const app = new H3();
+    app.use("/users/:id/**", () => {});
+    app.use("/users/*/posts/:postId", () => {});
+    app.get("/**", (event) => event.context.middlewareParams);
+
+    const res = await app.request("/users/7/posts/42");
+    expect(await res.json()).toMatchObject({ id: "7", postId: "42" });
+  });
+});
+
 describe("~getMiddleware compat", () => {
   test("instance-level override provides per-event middleware (nitro pattern)", async () => {
     const app = new H3().get("/test", (event) => `handler:${event.context.order}`);
````

Passes on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3549 passed | 89 skipped (3638)
   Start at  23:24:11
   Duration  6.25s (tests 60%, import 29%, transform 9%, worker 2%)

    Isolate  81 workers spawned · ~549ms startup each (spawn + environment, per file)
             at least ~2.42s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
     58|   });
     59|
     60|   it("the default guard never allows what rou3 `compareRoutes` forbids…
       |   ^
     61|     // The default is dependency-free (rou3 must stay out of compiled …
     62|     // so it decides containment by pattern shape — an approximation, …

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  test/unit/middleware.test.ts > middlewareParams > accumulates params across matching route-scoped middleware
AssertionError: expected { '0': '7', postId: '42' } to match object { id: '7', postId: '42' }
(1 matching property omitted from actual)

- Expected
+ Received

  {
-   "id": "7",
    "postId": "42",
  }

 ❯ test/unit/middleware.test.ts:96:30
     94|
     95|     const res = await app.request("/users/7/posts/42");
     96|     expect(await res.json()).toMatchObject({ id: "7", postId: "42" });
       |                              ^
     97|   });
     98| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯
````

Full suite on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3549 passed | 89 skipped (3638)
   Start at  23:24:46
   Duration  14.90s (tests 64%, import 31%, transform 4%, worker 2%)

    Isolate  81 workers spawned · ~943ms startup each (spawn + environment, per file)
             at least ~4.15s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/adapters.ts:130` logical (eec963b0b505)

Commit `ec08bf5092f1f325425cbd949e9b58f3b182778e` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that if a Node.js response is already destroyed before piping begins, the source stream is not read from (checking the `res.closed || res.destroyed` edge case vs the mutated `res.closed && res.destroyed`).

The bug:

````diff
diff --git a/src/adapters.ts b/src/adapters.ts
index 3bd596c..33d519e 100644
--- a/src/adapters.ts
+++ b/src/adapters.ts
@@ -127,7 +127,7 @@ function callNodeHandler(
           );
           // The client may have disconnected already — "close" was emitted before this
           // listener could be attached and would never fire.
-          if (res.closed || res.destroyed) {
+          if (res.closed && res.destroyed) {
             onResClose();
           } else {
             res.once("close", onResClose);
````

The test that catches it:

````diff
diff --git a/test/app.test.ts b/test/app.test.ts
index ab13949..f172465 100644
--- a/test/app.test.ts
+++ b/test/app.test.ts
@@ -576,6 +576,37 @@ describeMatrix("app", (t, { it, expect, describe }) => {
     },
   );
 
+  it.skipIf(t.target !== "node")(
+    "fromNodeHandler + piping into an already destroyed response releases the source unread",
+    async () => {
+      // `res.destroy()` marks the response destroyed before it is closed: nothing can
+      // be delivered anymore, so the source must be released without being consumed.
+      const { promise: destroyed, resolve: onDestroyed } = Promise.withResolvers<void>();
+      let reads = 0;
+
+      t.app.all(
+        "/*",
+        fromNodeHandler((_req, res) => {
+          res.destroy();
+          new NodeStreamReadable({
+            read() {
+              reads++;
+              this.push("x");
+            },
+            destroy(err, cb) {
+              onDestroyed();
+              cb(err);
+            },
+          }).pipe(res);
+        }),
+      );
+
+      await expect(t.fetch("/")).rejects.toThrow();
+      await destroyed;
+      expect(reads).toBe(0);
+    },
+  );
+
   it.skipIf(t.target !== "node")(
     "fromNodeHandler middleware removes its response listeners once it calls next()",
     async () => {
````

Passes on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3536 passed | 85 skipped (3621)
   Start at  20:18:14
   Duration  7.14s (tests 61%, import 30%, transform 8%, worker 2%)

    Isolate  81 workers spawned · ~472ms startup each (spawn + environment, per file)
             at least ~2.08s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
[h3] CORS: `credentials: true` with wildcard `exposeHeaders` has no effect. Browsers treat `*` literally on credentialed requests — list the headers explicitly.

stderr | test/rules/rules.test.ts > cors rule > drops credentials when a merge re-forms wildcard-origin + credentials
[h3] rules: `cors` rule resolved to `credentials: true` with a wildcard origin after merge — dropping `credentials` (an `Access-Control-Allow-Origin: *` + credentials response is rejected by browsers). Set an explicit `origin` allowlist on the more specific rule.

(node:10456) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:636) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/app.test.ts > app > node > fromNodeHandler + piping into an already destroyed response releases the source unread (node)
AssertionError: expected 16385 to be +0 // Object.is equality

- Expected
+ Received

- 0
+ 16385

 ❯ test/app.test.ts:606:21
    604|       await expect(t.fetch("/")).rejects.toThrow();
    605|       await destroyed;
    606|       expect(reads).toBe(0);
       |                     ^
    607|     },
    608|   );

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3536 passed | 85 skipped (3621)
   Start at  20:18:30
   Duration  8.09s (tests 63%, import 29%, transform 6%, worker 2%)

    Isolate  81 workers spawned · ~528ms startup each (spawn + environment, per file)
             at least ~2.33s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/adapters.ts:138` removed call (f273bb6ba5cf)

Commit `d0c338acafce630a80d921693d12961153c79ae6` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that a client disconnect triggers the 'close' event handler on the Node response, ensuring middleware resources are cleaned up and the event settles when 'finish' never fires.

The bug:

````diff
diff --git a/src/adapters.ts b/src/adapters.ts
index 3bd596c..0714d8d 100644
--- a/src/adapters.ts
+++ b/src/adapters.ts
@@ -135,7 +135,7 @@ function callNodeHandler(
         }),
       );
     };
-    res.once("close", onResEnd);
+    ;
     res.once("finish", onResEnd);
     res.once("error", onResError);
     res.once("pipe", onResPipe);
````

The test that catches it:

````diff
diff --git a/test/app.test.ts b/test/app.test.ts
index f172465..e0ba61c 100644
--- a/test/app.test.ts
+++ b/test/app.test.ts
@@ -576,6 +576,33 @@ describeMatrix("app", (t, { it, expect, describe }) => {
     },
   );
 
+  it.skipIf(t.target !== "node")(
+    "fromNodeHandler middleware (client disconnect before the response ends settles the event)",
+    async () => {
+      // A middleware that neither ends the response nor calls `next()` can only be
+      // settled by the response closing: "finish" is never emitted on disconnect.
+      const { promise: disposed, resolve: onDisposed } = Promise.withResolvers<boolean>();
+
+      t.app.use((event) => {
+        onDispose(event, () => onDisposed(true));
+      });
+      t.app.all(
+        "/*",
+        fromNodeHandler((_req, res, _next) => {
+          res.write("item1");
+        }),
+      );
+
+      const controller = new AbortController();
+      const res = await t.fetch("/", { signal: controller.signal });
+      await res.body!.getReader().read();
+      controller.abort();
+
+      const timeout = new Promise<boolean>((r) => setTimeout(() => r(false), 2000));
+      expect(await Promise.race([disposed, timeout])).toBe(true);
+    },
+  );
+
   it.skipIf(t.target !== "node")(
     "fromNodeHandler + piping into an already destroyed response releases the source unread",
     async () => {
````

Passes on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3537 passed | 86 skipped (3623)
   Start at  20:21:08
   Duration  7.77s (tests 64%, import 28%, transform 7%, worker 2%)

    Isolate  81 workers spawned · ~503ms startup each (spawn + environment, per file)
             at least ~2.21s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
[h3] rules: `cors` rule resolved to `credentials: true` with a wildcard origin after merge — dropping `credentials` (an `Access-Control-Allow-Origin: *` + credentials response is rejected by browsers). Set an explicit `origin` allowlist on the more specific rule.

stderr | test/rules/cache.test.ts > cache rule (ocache-backed, h3/rules/cache) > never bakes reflected CORS headers into the shared cache (cors + swr)
[h3] CORS: `credentials: true` with wildcard `exposeHeaders` has no effect. Browsers treat `*` literally on credentialed requests — list the headers explicitly.

(node:14764) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:44764) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/app.test.ts > app > node > fromNodeHandler middleware (client disconnect before the response ends settles the event) (node)
AssertionError: expected false to be true // Object.is equality

- Expected
+ Received

- true
+ false

 ❯ test/app.test.ts:602:55
    600|
    601|       const timeout = new Promise<boolean>((r) => setTimeout(() => r(f…
    602|       expect(await Promise.race([disposed, timeout])).toBe(true);
       |                                                       ^
    603|     },
    604|   );

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3537 passed | 86 skipped (3623)
   Start at  20:21:26
   Duration  8.31s (tests 63%, import 28%, transform 7%, worker 1%)

    Isolate  81 workers spawned · ~542ms startup each (spawn + environment, per file)
             at least ~2.38s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/_deprecated.ts:265` logical (f8596894f49f)

Commit `c38f4f2dd5f312b26e40aa6a12aba624fa9d75eb` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies behavior when `headerNames` is omitted (undefined), which causes a TypeError in the mutated code due to accessing `length` on undefined.

The bug:

````diff
diff --git a/src/_deprecated.ts b/src/_deprecated.ts
index e33ccaf..865f30c 100644
--- a/src/_deprecated.ts
+++ b/src/_deprecated.ts
@@ -262,7 +262,7 @@ export const appendHeaders: (event: H3Event, headers: Record<string, string>) =>
 
 /** @deprecated Please use `event.res.headers.delete` */
 export function clearResponseHeaders(event: H3Event, headerNames?: string[]): void {
-  if (headerNames && headerNames.length > 0) {
+  if (headerNames || headerNames.length > 0) {
     for (const name of headerNames) {
       event.res.headers.delete(name);
     }
````

The test that catches it:

````diff
diff --git a/test/deprecated.test.ts b/test/deprecated.test.ts
index 0303ad5..8e83748 100644
--- a/test/deprecated.test.ts
+++ b/test/deprecated.test.ts
@@ -1,6 +1,7 @@
 import {
   appendResponseHeader,
   appendResponseHeaders,
+  clearResponseHeaders,
   defaultContentType,
   getMethod,
   getRequestHeader,
@@ -73,6 +74,25 @@ describeMatrix("deprecated utils", (ctx, { it, expect }) => {
     expect(res.headers.get("x-bar")).toBe("bar");
   });
 
+  it("clearResponseHeaders clears headers when no names are given", async () => {
+    ctx.app.get("/omitted", (event) => {
+      event.res.headers.set("x-test", "foo");
+      clearResponseHeaders(event);
+      return "ok";
+    });
+    ctx.app.get("/empty", (event) => {
+      event.res.headers.set("x-test", "foo");
+      clearResponseHeaders(event, []);
+      return "ok";
+    });
+
+    for (const path of ["/omitted", "/empty"]) {
+      const res = await ctx.fetch(path);
+      expect(res.status).toBe(200);
+      expect(res.headers.has("x-test")).toBe(false);
+    }
+  });
+
   it("setResponseHeader replaces the existing value with a string value", async () => {
     ctx.app.get("/", (event) => {
       setResponseHeader(event, "x-test", "old");
````

Passes on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3522 passed | 80 skipped (3602)
   Start at  18:55:57
   Duration  20.54s (tests 45%, import 44%, transform 8%, worker 2%)

    Isolate  75 workers spawned · ~1.39s startup each (spawn + environment, per file)
             at least ~5.57s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
Error: [tests] H3 global error: TypeError: Cannot read properties of undefined (reading 'length')
    at clearResponseHeaders (C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/h3/src/_deprecated.ts:265:34)
    at C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/h3/test/deprecated.test.ts:80:7
    at C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/h3/src/h3.ts:141:59
    at H3.handler (C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/h3/src/h3.ts:70:57)
    at ~request (C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/h3/src/h3.ts:90:20)
    at H3.fetch (C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/h3/src/h3.ts:61:28)
    at bound fetch (converted to Node handler) (file:///C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/h3/node_modules/.pnpm/srvx@1.0.11/node_modules/srvx/dist/adapters/node.mjs:1518:15)
    at Server.<anonymous> (C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/h3/test/_setup.ts:69:7)
    at Server.emit (node:events:508:28)
    at parserOnIncoming (node:_http_server:1210:12)
 ❯ clearResponseHeaders src/_deprecated.ts:265:34
    263| /** @deprecated Please use `event.res.headers.delete` */
    264| export function clearResponseHeaders(event: H3Event, headerNames?: str…
    265|   if (headerNames || headerNames.length > 0) {
       |                                  ^
    266|     for (const name of headerNames) {
    267|       event.res.headers.delete(name);
 ❯ test/deprecated.test.ts:80:7
 ❯ src/h3.ts:141:59
 ❯ H3.handler src/h3.ts:70:57
 ❯ ~request src/h3.ts:90:20
 ❯ H3.fetch src/h3.ts:61:28
 ❯ bound fetch converted to Node handler) (file:/C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/h3/node_modules/.pnpm/srvx@1.0.11/node_modules/srvx/dist/adapters/node.mjs:1518:15
 ❯ Server.<anonymous> test/_setup.ts:69:7
 ❯ mergeErrors test/_setup.ts:203:10
 ❯ mergeErrors test/_setup.ts:197:14
 ❯ test/_setup.ts:155:15

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[3/3]⎯
````

Full suite on the original:

````

 Test Files  74 passed | 1 skipped (75)
      Tests  3522 passed | 80 skipped (3602)
   Start at  18:56:37
   Duration  7.58s (tests 59%, import 29%, transform 10%, worker 2%)

    Isolate  75 workers spawned · ~498ms startup each (spawn + environment, per file)
             at least ~1.99s faster with isolate: false — reuses workers across files instead of one per file
````

### h3 `src/adapters.ts:110` removed call (f930bacde65b)

Commit `85f10869c8940b6dc323eac2593489621c92d0a4` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test directly verifies that `console.error` is called with the expected stream error when a piped node stream errors without a custom error hook, matching the removed log statement in the mutation.

The bug:

````diff
diff --git a/src/adapters.ts b/src/adapters.ts
index 3bd596c..2df8ad7 100644
--- a/src/adapters.ts
+++ b/src/adapters.ts
@@ -107,9 +107,7 @@ function callNodeHandler(
             settle(() => {
               // The source emits "close" right after "error": settle once the error hook is done
               stream.removeListener("close", onStreamClose);
-              console.error("[h3] Stream error in Node.js handler", {
-                cause: error,
-              });
+              ;
               // We cannot alter the outgoing response at this point, so the error hook
               // is only called to report the error (its return value is ignored)
               const config = event.app?.config;
````

The test that catches it:

````diff
diff --git a/test/app.test.ts b/test/app.test.ts
index 60e109d..69fa2b0 100644
--- a/test/app.test.ts
+++ b/test/app.test.ts
@@ -458,6 +458,31 @@ describeMatrix("app", (t, { it, expect, describe }) => {
     },
   );
 
+  it.skipIf(t.target !== "node")(
+    "fromNodeHandler + piping (with Error) logs the error when there is no error hook",
+    async () => {
+      const spy = vi.spyOn(console, "error").mockImplementation(() => {});
+      const streamError = new Error("Test Error");
+      t.app.config.onError = undefined;
+      t.app.all(
+        "/*",
+        fromNodeHandler((req, res) => {
+          const iterator = (async function* () {
+            yield "item1";
+            throw streamError;
+          })();
+          NodeStreamReadable.from(iterator).pipe(res);
+        }),
+      );
+      const res = await t.fetch("/");
+      expect(await res.text()).toBe("item1");
+      // The response is already committed: the log is the only trace of the failure
+      expect(spy).toHaveBeenCalledTimes(1);
+      expect(spy).toHaveBeenCalledWith(expect.any(String), { cause: streamError });
+      spy.mockRestore();
+    },
+  );
+
   it.skipIf(t.target !== "node")(
     "fromNodeHandler + piping (client disconnect settles the event)",
     async () => {
````

Passes on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3534 passed | 83 skipped (3617)
   Start at  20:12:56
   Duration  7.89s (tests 62%, import 30%, transform 7%, worker 2%)

    Isolate  81 workers spawned · ~514ms startup each (spawn + environment, per file)
             at least ~2.26s faster with isolate: false — reuses workers across files instead of one per file
````

Fails on the bug:

````
(Use `node --trace-warnings ...` to show where the warning was created)
(node:45524) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)
stderr | test/rules/rules.test.ts > cors rule > reflects an allowlisted origin and honors credentials
[h3] CORS: `credentials: true` with wildcard `exposeHeaders` has no effect. Browsers treat `*` literally on credentialed requests — list the headers explicitly.

stderr | test/rules/rules.test.ts > cors rule > drops credentials when a merge re-forms wildcard-origin + credentials
[h3] rules: `cors` rule resolved to `credentials: true` with a wildcard origin after merge — dropping `credentials` (an `Access-Control-Allow-Origin: *` + credentials response is rejected by browsers). Set an explicit `origin` allowlist on the more specific rule.

stderr | test/rules/cache.test.ts > cache rule (ocache-backed, h3/rules/cache) > never bakes reflected CORS headers into the shared cache (cors + swr)
[h3] CORS: `credentials: true` with wildcard `exposeHeaders` has no effect. Browsers treat `*` literally on credentialed requests — list the headers explicitly.

(node:37288) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)
(node:26528) [UNDICI-FETCH-patch] Warning: Using `patch` is highly likely to result in a `405 Method Not Allowed`. `PATCH` is much more likely to succeed.
(Use `node --trace-warnings ...` to show where the warning was created)

⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/app.test.ts > app > node > fromNodeHandler + piping (with Error) logs the error when there is no error hook (node)
AssertionError: expected "error" to be called 1 times, but got 0 times
 ❯ test/app.test.ts:480:19
    478|       expect(await res.text()).toBe("item1");
    479|       // The response is already committed: the log is the only trace …
    480|       expect(spy).toHaveBeenCalledTimes(1);
       |                   ^
    481|       expect(spy).toHaveBeenCalledWith(expect.any(String), { cause: st…
    482|       spy.mockRestore();

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````

 Test Files  80 passed | 1 skipped (81)
      Tests  3534 passed | 83 skipped (3617)
   Start at  20:13:18
   Duration  9.01s (tests 61%, import 29%, transform 8%, worker 1%)

    Isolate  81 workers spawned · ~583ms startup each (spawn + environment, per file)
             at least ~2.57s faster with isolate: false — reuses workers across files instead of one per file
````

### ufo `src/url.ts:112` logical (07830279fc95)

Commit `e8b7070139aec10c84db6aaabee03e0f21c74418` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that a URL without a protocol but with an absolute path (host) does not include the host in its href, catching the logical operator mutation.

The bug:

````diff
diff --git a/src/url.ts b/src/url.ts
index 2cf9ffd..c538bac 100644
--- a/src/url.ts
+++ b/src/url.ts
@@ -109,7 +109,7 @@ export class $URL implements URL {
       (this.protocol ? this.protocol + "//" : "") +
       (auth ? auth + "@" : "") +
       encodeHost(this.host);
-    return this.hasProtocol && this.isAbsolute
+    return this.hasProtocol || this.isAbsolute
       ? originWithAuth + this.fullpath
       : this.fullpath;
   }
````

The test that catches it:

````diff
diff --git a/test/url.test.ts b/test/url.test.ts
index e7e346f..15df595 100644
--- a/test/url.test.ts
+++ b/test/url.test.ts
@@ -66,6 +66,13 @@ describe("$URL", () => {
     expect(new $URL("/path").origin).toEqual("");
   });
 
+  test("href omits the host when the URL has no protocol", () => {
+    const url = new $URL("//example.com/path?a=1#hash");
+
+    expect(url.host).toEqual("example.com");
+    expect(url.href).toEqual("/path?a=1#hash");
+  });
+
   test("keeps a single-character query without a value", () => {
     const url = new $URL("https://example.com/path?a");
````

Passes on the original:

````
 RUN  v4.1.5 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/ufo

 ✓ test/url.test.ts (14 tests) 26ms

 Test Files  1 passed (1)
      Tests  14 passed (14)
   Start at  21:46:54
   Duration  1.32s (transform 475ms, setup 0ms, import 727ms, tests 26ms, environment 0ms)
````

Fails on the bug:

````
     ✓ keeps a single-character query without a value 1ms
     ✓ append 1ms
     ✓ throws error if appending with another url with protocol 2ms
       ✓ null throw 1ms
       ✓ 123 throw 0ms
       ✓ [object Object] throw 0ms

 Test Files  1 failed (1)
      Tests  1 failed | 13 passed (14)
   Start at  21:46:57
   Duration  1.06s (transform 256ms, setup 0ms, import 473ms, tests 29ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/url.test.ts > $URL > href omits the host when the URL has no protocol
AssertionError: expected 'example.com/path?a=1#hash' to deeply equal '/path?a=1#hash'

Expected: "/path?a=1#hash"
Received: "example.com/path?a=1#hash"

 ❯ test/url.test.ts:73:22
     71|
     72|     expect(url.host).toEqual("example.com");
     73|     expect(url.href).toEqual("/path?a=1#hash");
       |                      ^
     74|   });
     75|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/query.test.ts (37 tests) 169ms
 ✓ test/parse.test.ts (63 tests) 173ms
 ✓ test/utilities.test.ts (98 tests) 196ms

 Test Files  13 passed (13)
      Tests  508 passed (508)
   Start at  21:47:00
   Duration  4.38s (transform 7.94s, setup 0ms, import 13.18s, tests 1.53s, environment 3ms)
````

### ufo `src/url.ts:66` boundary number (1805fe221757)

Commit `0db8dacb39a616b3c8c03a16f39ad642b4584bff` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly checks that a query string of length 1 (e.g., '?a') produces a search string of length 2 ('?a'), whereas the mutated code incorrectly requires a length > 1.

The bug:

````diff
diff --git a/src/url.ts b/src/url.ts
index 2cf9ffd..26c2a55 100644
--- a/src/url.ts
+++ b/src/url.ts
@@ -63,7 +63,7 @@ export class $URL implements URL {
 
   get search(): string {
     const q = stringifyQuery(this.query);
-    return q.length > 0 ? "?" + q : "";
+    return q.length > 1 ? "?" + q : "";
   }
 
   get searchParams(): URLSearchParams {
````

The test that catches it:

````diff
diff --git a/test/url.test.ts b/test/url.test.ts
index c08e52c..0f50ee5 100644
--- a/test/url.test.ts
+++ b/test/url.test.ts
@@ -56,6 +56,13 @@ describe("$URL", () => {
     expect(new $URL("path").isAbsolute).toBe(false);
   });
 
+  test("keeps a single-character query without a value", () => {
+    const url = new $URL("https://example.com/path?a");
+
+    expect(url.search).toEqual("?a");
+    expect(url.href).toEqual("https://example.com/path?a");
+  });
+
   test("append", () => {
     const url = new $URL(
       "https://john:doe@example.com:1080/path?query=value#hash",
````

Passes on the original:

````
 RUN  v4.1.5 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/ufo

 ✓ test/url.test.ts (11 tests) 33ms

 Test Files  1 passed (1)
      Tests  11 passed (11)
   Start at  21:12:33
   Duration  1.14s (transform 265ms, setup 0ms, import 526ms, tests 33ms, environment 0ms)
````

Fails on the bug:

````
     ✓ throws error if appending with another url with protocol 3ms
       ✓ null throw 1ms
       ✓ 123 throw 1ms
       ✓ [object Object] throw 0ms

 Test Files  1 failed (1)
      Tests  1 failed | 10 passed (11)
   Start at  21:12:36
   Duration  1.11s (transform 281ms, setup 0ms, import 535ms, tests 38ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/url.test.ts > $URL > keeps a single-character query without a value
AssertionError: expected '' to deeply equal '?a'

- Expected
+ Received

- ?a

 ❯ test/url.test.ts:62:24
     60|     const url = new $URL("https://example.com/path?a");
     61|
     62|     expect(url.search).toEqual("?a");
       |                        ^
     63|     expect(url.href).toEqual("https://example.com/path?a");
     64|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/query.test.ts (37 tests) 91ms
 ✓ test/normalize.test.ts (65 tests) 107ms
 ✓ test/utilities.test.ts (98 tests) 114ms

 Test Files  13 passed (13)
      Tests  505 passed (505)
   Start at  21:12:39
   Duration  3.08s (transform 4.96s, setup 0ms, import 9.80s, tests 990ms, environment 17ms)
````

### ufo `src/utils.ts:406` logical (21f8469ea507)

Commit `584e3c1d0c41dc1d554281498f4b0439fef04ab3` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly covers expected edge cases for the public utility function isEmptyURL without relying on implementation details.

The bug:

````diff
diff --git a/src/utils.ts b/src/utils.ts
index ea98aba..c2d880b 100644
--- a/src/utils.ts
+++ b/src/utils.ts
@@ -403,7 +403,7 @@ export function getQuery<T extends ParsedQuery = ParsedQuery>(
  * @group utils
  */
 export function isEmptyURL(url: string) {
-  return !url || url === "/";
+  return !url && url === "/";
 }
 
 /**
````

The test that catches it:

````diff
diff --git a/test/utilities.test.ts b/test/utilities.test.ts
index cecdc67..f009c09 100644
--- a/test/utilities.test.ts
+++ b/test/utilities.test.ts
@@ -1,6 +1,7 @@
 import { describe, expect, test } from "vitest";
 import {
   hasProtocol,
+  isEmptyURL,
   isEqual,
   isRelative,
   parsePath,
@@ -385,6 +386,21 @@ describe("withoutLeadingSlash", () => {
   }
 });
 
+describe("isEmptyURL", () => {
+  const tests = [
+    { input: "", out: true },
+    { input: "/", out: true },
+    { input: "/foo", out: false },
+    { input: "https://example.com", out: false },
+  ];
+
+  for (const t of tests) {
+    test(JSON.stringify(t.input), () => {
+      expect(isEmptyURL(t.input)).toBe(t.out);
+    });
+  }
+});
+
 describe("withoutHost", () => {
   const tests = [
     {
````

Passes on the original:

````
 RUN  v4.1.5 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/ufo

 ✓ test/utilities.test.ts (114 tests) 9ms

 Test Files  1 passed (1)
      Tests  114 passed (114)
   Start at  23:11:06
   Duration  498ms (transform 77ms, setup 0ms, import 321ms, tests 9ms, environment 0ms)
````

Fails on the bug:

````
     ✓ https://example.com/test?foo=123#hash 0ms
     ✓ http://localhost:8000/media/search/movie?query=drive 0ms

 Test Files  1 failed (1)
      Tests  2 failed | 112 passed (114)
   Start at  23:11:07
   Duration  483ms (transform 83ms, setup 0ms, import 297ms, tests 14ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/utilities.test.ts > isEmptyURL > ""
 FAIL  test/utilities.test.ts > isEmptyURL > "/"
AssertionError: expected false to be true // Object.is equality

- Expected
+ Received

- true
+ false

 ❯ test/utilities.test.ts:399:35
    397|   for (const t of tests) {
    398|     test(JSON.stringify(t.input), () => {
    399|       expect(isEmptyURL(t.input)).toBe(t.out);
       |                                   ^
    400|     });
    401|   }

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯
````

Full suite on the original:

````
 ✓ test/encoding.test.ts (59 tests) 12ms
 ✓ test/normalize.test.ts (65 tests) 18ms
 ✓ test/utilities.test.ts (114 tests) 21ms

 Test Files  13 passed (13)
      Tests  524 passed (524)
   Start at  23:11:08
   Duration  780ms (transform 1.28s, setup 0ms, import 3.69s, tests 138ms, environment 2ms)
````

### ufo `src/utils.ts:107` logical (2cd46d793bcd)

Commit `e68c6bc99a37de0a39a1f06703bc29e79f50ad85` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly adds negative test cases for safe protocols (https:, mailto:) which correctly fail on the mutated code due to the logical AND being replaced by OR.

The bug:

````diff
diff --git a/src/utils.ts b/src/utils.ts
index ea98aba..035b440 100644
--- a/src/utils.ts
+++ b/src/utils.ts
@@ -104,7 +104,7 @@ export function hasProtocol(
  * @group utils
  */
 export function isScriptProtocol(protocol?: string) {
-  return !!protocol && PROTOCOL_SCRIPT_RE.test(protocol);
+  return !!protocol || PROTOCOL_SCRIPT_RE.test(protocol);
 }
 
 /**
````

The test that catches it:

````diff
diff --git a/test/utilities.test.ts b/test/utilities.test.ts
index 16c3f12..1faf274 100644
--- a/test/utilities.test.ts
+++ b/test/utilities.test.ts
@@ -68,6 +68,8 @@ describe("isScriptProtocol", () => {
     { input: "javaScript:", out: true },
     { input: "vbscript:", out: true },
     { input: "\0vbscript:", out: true },
+    { input: "https:", out: false },
+    { input: "mailto:", out: false },
   ];
   for (const t of tests) {
     test(t.input.toString(), () => {
````

Passes on the original:

````
 RUN  v4.1.5 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/ufo

 ✓ test/utilities.test.ts (100 tests) 37ms

 Test Files  1 passed (1)
      Tests  100 passed (100)
   Start at  21:59:25
   Duration  1.33s (transform 491ms, setup 0ms, import 791ms, tests 37ms, environment 0ms)
````

Fails on the bug:

````
     ✓ https://example.com/test?foo=123#hash 0ms
     ✓ http://localhost:8000/media/search/movie?query=drive 0ms

 Test Files  1 failed (1)
      Tests  2 failed | 98 passed (100)
   Start at  21:59:27
   Duration  1.16s (transform 270ms, setup 0ms, import 538ms, tests 51ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/utilities.test.ts > isScriptProtocol > https:
 FAIL  test/utilities.test.ts > isScriptProtocol > mailto:
AssertionError: expected true to be false // Object.is equality

- Expected
+ Received

- false
+ true

 ❯ test/utilities.test.ts:76:41
     74|   for (const t of tests) {
     75|     test(t.input.toString(), () => {
     76|       expect(isScriptProtocol(t.input)).toBe(t.out);
       |                                         ^
     77|     });
     78|   }

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯
````

Full suite on the original:

````
 ✓ test/query.test.ts (37 tests) 166ms
 ✓ test/parse.test.ts (63 tests) 144ms
 ✓ test/utilities.test.ts (100 tests) 155ms

 Test Files  13 passed (13)
      Tests  510 passed (510)
   Start at  21:59:30
   Duration  4.01s (transform 9.39s, setup 0ms, import 14.06s, tests 1.60s, environment 7ms)
````

### ufo `src/url.ts:45` empty string (2dc4ea8e6e5e)

Commit `231508f0c679f77685a1b92ddf962400a681f0e3` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly checks that the port property returns an empty string when no port is specified in the URL, successfully catching the mutated fallback value.

The bug:

````diff
diff --git a/src/url.ts b/src/url.ts
index 2cf9ffd..fbe06f9 100644
--- a/src/url.ts
+++ b/src/url.ts
@@ -42,7 +42,7 @@ export class $URL implements URL {
   }
 
   get port(): string {
-    return parseHost(this.host).port || "";
+    return parseHost(this.host).port || "testimony";
   }
 
   get username(): string {
````

The test that catches it:

````diff
diff --git a/test/url.test.ts b/test/url.test.ts
index a6543c9..04db670 100644
--- a/test/url.test.ts
+++ b/test/url.test.ts
@@ -40,6 +40,12 @@ describe("$URL", () => {
     expect(url.href).toEqual("");
   });
 
+  test("port is empty when the URL has no port", () => {
+    const url = new $URL("https://example.com/path");
+
+    expect(url.port).toEqual("");
+  });
+
   test("append", () => {
     const url = new $URL(
       "https://john:doe@example.com:1080/path?query=value#hash",
````

Passes on the original:

````
 RUN  v4.1.5 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/ufo

 ✓ test/url.test.ts (8 tests) 16ms

 Test Files  1 passed (1)
      Tests  8 passed (8)
   Start at  21:05:05
   Duration  1.01s (transform 224ms, setup 0ms, import 469ms, tests 16ms, environment 0ms)
````

Fails on the bug:

````
     ✓ throws error if appending with another url with protocol 2ms
       ✓ null throw 1ms
       ✓ 123 throw 1ms
       ✓ [object Object] throw 0ms

 Test Files  1 failed (1)
      Tests  1 failed | 7 passed (8)
   Start at  21:05:07
   Duration  1.09s (transform 312ms, setup 0ms, import 557ms, tests 28ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/url.test.ts > $URL > port is empty when the URL has no port
AssertionError: expected 'testimony' to deeply equal ''

- Expected
+ Received

+ testimony

 ❯ test/url.test.ts:46:22
     44|     const url = new $URL("https://example.com/path");
     45|
     46|     expect(url.port).toEqual("");
       |                      ^
     47|   });
     48|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/query.test.ts (37 tests) 103ms
 ✓ test/normalize.test.ts (65 tests) 106ms
 ✓ test/utilities.test.ts (98 tests) 122ms

 Test Files  13 passed (13)
      Tests  502 passed (502)
   Start at  21:05:10
   Duration  3.34s (transform 5.08s, setup 0ms, import 10.11s, tests 1.05s, environment 3ms)
````

### ufo `src/url.ts:61` comparison (2f9cffced459)

Commit `f0f0bab34d71a3e2461739c14f245c029917c276` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly asserts that a URL starting with a slash is considered absolute when no protocol is present, effectively catching the flipped condition mutation.

The bug:

````diff
diff --git a/src/url.ts b/src/url.ts
index 2cf9ffd..ca5968e 100644
--- a/src/url.ts
+++ b/src/url.ts
@@ -58,7 +58,7 @@ export class $URL implements URL {
   }
 
   get isAbsolute() {
-    return this.hasProtocol || this.pathname[0] === "/";
+    return this.hasProtocol || this.pathname[0] !== "/";
   }
 
   get search(): string {
````

The test that catches it:

````diff
diff --git a/test/url.test.ts b/test/url.test.ts
index 3d7f62a..c08e52c 100644
--- a/test/url.test.ts
+++ b/test/url.test.ts
@@ -51,6 +51,11 @@ describe("$URL", () => {
     expect(new $URL("https://john@example.com/path").password).toEqual("");
   });
 
+  test("isAbsolute without a protocol depends on the leading slash", () => {
+    expect(new $URL("/path").isAbsolute).toBe(true);
+    expect(new $URL("path").isAbsolute).toBe(false);
+  });
+
   test("append", () => {
     const url = new $URL(
       "https://john:doe@example.com:1080/path?query=value#hash",
````

Passes on the original:

````
 RUN  v4.1.5 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/ufo

 ✓ test/url.test.ts (10 tests) 7ms

 Test Files  1 passed (1)
      Tests  10 passed (10)
   Start at  21:10:21
   Duration  491ms (transform 85ms, setup 0ms, import 278ms, tests 7ms, environment 0ms)
````

Fails on the bug:

````
       ✓ null throw 0ms
       ✓ 123 throw 0ms
       ✓ [object Object] throw 0ms

 Test Files  1 failed (1)
      Tests  1 failed | 9 passed (10)
   Start at  21:10:23
   Duration  573ms (transform 89ms, setup 0ms, import 347ms, tests 20ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/url.test.ts > $URL > isAbsolute without a protocol depends on the leading slash
AssertionError: expected false to be true // Object.is equality

- Expected
+ Received

- true
+ false

 ❯ test/url.test.ts:55:42
     53|
     54|   test("isAbsolute without a protocol depends on the leading slash", (…
     55|     expect(new $URL("/path").isAbsolute).toBe(true);
       |                                          ^
     56|     expect(new $URL("path").isAbsolute).toBe(false);
     57|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/normalize.test.ts (65 tests) 20ms
 ✓ test/parse.test.ts (63 tests) 19ms
 ✓ test/utilities.test.ts (98 tests) 25ms

 Test Files  13 passed (13)
      Tests  504 passed (504)
   Start at  21:10:24
   Duration  951ms (transform 1.48s, setup 0ms, import 4.50s, tests 179ms, environment 3ms)
````

### ufo `src/url.ts:102` empty string (3690b88a68be)

Commit `10c0e32d68d52aafbe85cf2183c110ed8d5a6738` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly asserts that a URL with only a username and no password should not append any extraneous suffix to the encoded authentication string.

The bug:

````diff
diff --git a/src/url.ts b/src/url.ts
index 2cf9ffd..8390667 100644
--- a/src/url.ts
+++ b/src/url.ts
@@ -99,7 +99,7 @@ export class $URL implements URL {
     const { username, password } = parseAuth(this.auth);
     return (
       encodeURIComponent(username) +
-      (password ? ":" + encodeURIComponent(password) : "")
+      (password ? ":" + encodeURIComponent(password) : "testimony")
     );
   }
````

The test that catches it:

````diff
diff --git a/test/url.test.ts b/test/url.test.ts
index d2772a6..e7e346f 100644
--- a/test/url.test.ts
+++ b/test/url.test.ts
@@ -51,6 +51,12 @@ describe("$URL", () => {
     expect(new $URL("https://john@example.com/path").password).toEqual("");
   });
 
+  test("keeps a username without a password unchanged", () => {
+    const url = new $URL("https://john@example.com/path");
+    expect(url.encodedAuth).toEqual("john");
+    expect(url.href).toEqual("https://john@example.com/path");
+  });
+
   test("isAbsolute without a protocol depends on the leading slash", () => {
     expect(new $URL("/path").isAbsolute).toBe(true);
     expect(new $URL("path").isAbsolute).toBe(false);
````

Passes on the original:

````
 RUN  v4.1.5 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/ufo

 ✓ test/url.test.ts (13 tests) 25ms

 Test Files  1 passed (1)
      Tests  13 passed (13)
   Start at  21:37:00
   Duration  1.10s (transform 259ms, setup 0ms, import 533ms, tests 25ms, environment 0ms)
````

Fails on the bug:

````
     ✓ keeps a single-character query without a value 1ms
     ✓ append 1ms
     ✓ throws error if appending with another url with protocol 2ms
       ✓ null throw 1ms
       ✓ 123 throw 0ms
       ✓ [object Object] throw 1ms

 Test Files  1 failed (1)
      Tests  1 failed | 12 passed (13)
   Start at  21:37:03
   Duration  1.16s (transform 291ms, setup 0ms, import 576ms, tests 40ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/url.test.ts > $URL > keeps a username without a password unchanged
AssertionError: expected 'johntestimony' to deeply equal 'john'

Expected: "john"
Received: "johntestimony"

 ❯ test/url.test.ts:56:29
     54|   test("keeps a username without a password unchanged", () => {
     55|     const url = new $URL("https://john@example.com/path");
     56|     expect(url.encodedAuth).toEqual("john");
       |                             ^
     57|     expect(url.href).toEqual("https://john@example.com/path");
     58|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/encoding.test.ts (59 tests) 112ms
 ✓ test/normalize.test.ts (65 tests) 117ms
 ✓ test/utilities.test.ts (98 tests) 133ms

 Test Files  13 passed (13)
      Tests  507 passed (507)
   Start at  21:37:05
   Duration  3.21s (transform 5.69s, setup 0ms, import 10.71s, tests 1.10s, environment 8ms)
````

### ufo `src/parse.ts:69` arithmetic (3df720ccb7cf)

Commit `87fd49e094aaab0b33f51ff7b22ffa794423180e` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly exercises the combination of a relative URL input and a default protocol, which the mutation incorrectly changes from string concatenation to subtraction.

The bug:

````diff
diff --git a/src/parse.ts b/src/parse.ts
index b2a2e7e..8bb6301 100644
--- a/src/parse.ts
+++ b/src/parse.ts
@@ -66,7 +66,7 @@ export function parseURL(input = "", defaultProto?: string): ParsedURL {
   }
 
   if (!hasProtocol(input, { acceptRelative: true })) {
-    return defaultProto ? parseURL(defaultProto + input) : parsePath(input);
+    return defaultProto ? parseURL(defaultProto - input) : parsePath(input);
   }
 
   const [, protocol = "", auth, hostAndPath = ""] =
````

The test that catches it:

````diff
diff --git a/test/parse.test.ts b/test/parse.test.ts
index 27f8314..1348cd5 100644
--- a/test/parse.test.ts
+++ b/test/parse.test.ts
@@ -183,6 +183,21 @@ describe("parseURL", () => {
   }
 });
 
+describe("parseURL with defaultProto", () => {
+  test("applies the default protocol to an input without one", () => {
+    expect(
+      structuredClone(parseURL("foo.com/foo?test=123#token", "https://")),
+    ).toEqual({
+      protocol: "https:",
+      auth: "",
+      host: "foo.com",
+      pathname: "/foo",
+      search: "?test=123",
+      hash: "#token",
+    });
+  });
+});
+
 describe("parseURL without input", () => {
   test("returns empty parts", () => {
     expect(parseURL()).toEqual({ pathname: "", search: "", hash: "" });
````

Passes on the original:

````
 RUN  v4.1.5 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/ufo

 ✓ test/parse.test.ts (58 tests) 7ms

 Test Files  1 passed (1)
      Tests  58 passed (58)
   Start at  18:46:25
   Duration  450ms (transform 83ms, setup 0ms, import 256ms, tests 7ms, environment 0ms)
````

Fails on the bug:

````
     ✓ http://example.com/path/to/dir/?query=true#hash,true 0ms
     ✓ http://example.com/path/to/dir/#hash,true 0ms
     ✓ http://example.com,true 0ms
     ✓ ftp://example.com/path/to/filename.ext,true 0ms
     ✓ file:///path/to/filename.ext,true 0ms
     ✓ /path/to/filename.ext/,true 0ms
     ✓ /path/to/dir/../filename.ext,true 0ms
     ✓ /path/to/dir/../filename.ext/,true 0ms

 Test Files  1 failed (1)
      Tests  1 failed | 57 passed (58)
   Start at  18:46:26
   Duration  504ms (transform 78ms, setup 0ms, import 321ms, tests 9ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/parse.test.ts > parseURL with defaultProto > applies the default protocol to an input without one
TypeError: input.match is not a function
 ❯ parseURL src/parse.ts:52:36
     50|  */
     51| export function parseURL(input = "", defaultProto?: string): ParsedURL…
     52|   const _specialProtoMatch = input.match(
       |                                    ^
     53|     /^[\s\0]*(blob:|data:|javascript:|vbscript:)(.*)/i,
     54|   );
 ❯ parseURL src/parse.ts:69:27
 ❯ test/parse.test.ts:189:23

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/normalize.test.ts (65 tests) 16ms
 ✓ test/query.test.ts (36 tests) 18ms
 ✓ test/utilities.test.ts (98 tests) 19ms

 Test Files  13 passed (13)
      Tests  494 passed (494)
   Start at  18:46:27
   Duration  720ms (transform 928ms, setup 0ms, import 3.18s, tests 142ms, environment 2ms)
````

### ufo `src/utils.ts:235` empty string (46dc4b7350d1)

Commit `df5766b30642470a95ce033322aa35dec845ab54` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly checks that calling `withoutLeadingSlash` with `undefined` defaults to an empty string and returns `'/'`, whereas the mutation incorrectly defaults to `'testimony'`.

The bug:

````diff
diff --git a/src/utils.ts b/src/utils.ts
index ea98aba..48c7bfa 100644
--- a/src/utils.ts
+++ b/src/utils.ts
@@ -232,7 +232,7 @@ export function hasLeadingSlash(input = ""): boolean {
  *
  * @group utils
  */
-export function withoutLeadingSlash(input = ""): string {
+export function withoutLeadingSlash(input = "testimony"): string {
   return (hasLeadingSlash(input) ? input.slice(1) : input) || "/";
 }
````

The test that catches it:

````diff
diff --git a/test/utilities.test.ts b/test/utilities.test.ts
index 1faf274..d124500 100644
--- a/test/utilities.test.ts
+++ b/test/utilities.test.ts
@@ -13,6 +13,7 @@ import {
   withFragment,
   withoutFragment,
   withoutHost,
+  withoutLeadingSlash,
 } from "../src";
 
 describe("hasProtocol", () => {
@@ -351,6 +352,22 @@ describe("withoutFragment", () => {
   }
 });
 
+describe("withoutLeadingSlash", () => {
+  const tests = [
+    { input: "/foo", out: "foo" },
+    { input: "foo", out: "foo" },
+    { input: "/", out: "/" },
+    { input: "", out: "/" },
+    { input: undefined, out: "/" },
+  ];
+
+  for (const t of tests) {
+    test(`${JSON.stringify(t.input)}`, () => {
+      expect(withoutLeadingSlash(t.input)).toBe(t.out);
+    });
+  }
+});
+
 describe("withoutHost", () => {
   const tests = [
     {
````

Passes on the original:

````
 RUN  v4.1.5 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/ufo

 ✓ test/utilities.test.ts (105 tests) 9ms

 Test Files  1 passed (1)
      Tests  105 passed (105)
   Start at  22:49:00
   Duration  429ms (transform 86ms, setup 0ms, import 272ms, tests 9ms, environment 0ms)
````

Fails on the bug:

````
     × undefined 4ms
     ✓ https://example.com 0ms
     ✓ ?foo=123#hash 0ms
     ✓ ? 0ms
     ✓ https://example.com/test?foo=123#hash 0ms
     ✓ http://localhost:8000/media/search/movie?query=drive 0ms

 Test Files  1 failed (1)
      Tests  1 failed | 104 passed (105)
   Start at  22:49:01
   Duration  511ms (transform 85ms, setup 0ms, import 338ms, tests 13ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/utilities.test.ts > withoutLeadingSlash > undefined
AssertionError: expected 'testimony' to be '/' // Object.is equality

Expected: "/"
Received: "testimony"

 ❯ test/utilities.test.ts:366:44
    364|   for (const t of tests) {
    365|     test(`${JSON.stringify(t.input)}`, () => {
    366|       expect(withoutLeadingSlash(t.input)).toBe(t.out);
       |                                            ^
    367|     });
    368|   }

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/parse.test.ts (63 tests) 13ms
 ✓ test/normalize.test.ts (65 tests) 17ms
 ✓ test/utilities.test.ts (105 tests) 15ms

 Test Files  13 passed (13)
      Tests  515 passed (515)
   Start at  22:49:02
   Duration  728ms (transform 1.29s, setup 0ms, import 4.27s, tests 126ms, environment 2ms)
````

### ufo `src/parse.ts:51` empty string (528f1d2b70cd)

Commit `eccc11bda34427c87028eb069846cd9dcd2602bf` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly checks that calling parseURL with no arguments defaults to an empty input instead of the mutated string 'testimony'.

The bug:

````diff
diff --git a/src/parse.ts b/src/parse.ts
index b2a2e7e..b566f0c 100644
--- a/src/parse.ts
+++ b/src/parse.ts
@@ -48,7 +48,7 @@ export interface ParsedHost {
  * @param [defaultProto] - The default protocol to use if the input doesn't have one.
  * @returns A parsed URL object.
  */
-export function parseURL(input = "", defaultProto?: string): ParsedURL {
+export function parseURL(input = "testimony", defaultProto?: string): ParsedURL {
   const _specialProtoMatch = input.match(
     /^[\s\0]*(blob:|data:|javascript:|vbscript:)(.*)/i,
   );
````

The test that catches it:

````diff
diff --git a/test/parse.test.ts b/test/parse.test.ts
index ba72667..27f8314 100644
--- a/test/parse.test.ts
+++ b/test/parse.test.ts
@@ -183,6 +183,12 @@ describe("parseURL", () => {
   }
 });
 
+describe("parseURL without input", () => {
+  test("returns empty parts", () => {
+    expect(parseURL()).toEqual({ pathname: "", search: "", hash: "" });
+  });
+});
+
 describe("parseHost", () => {
   const tests = [
     { input: "localhost:3000", out: { hostname: "localhost", port: "3000" } },
````

Passes on the original:

````
 RUN  v4.1.5 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/ufo

 ✓ test/parse.test.ts (57 tests) 8ms

 Test Files  1 passed (1)
      Tests  57 passed (57)
   Start at  18:25:00
   Duration  516ms (transform 101ms, setup 0ms, import 307ms, tests 8ms, environment 0ms)
````

Fails on the bug:

````
 Test Files  1 failed (1)
      Tests  1 failed | 56 passed (57)
   Start at  18:25:02
   Duration  465ms (transform 84ms, setup 0ms, import 261ms, tests 18ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/parse.test.ts > parseURL without input > returns empty parts
AssertionError: expected { pathname: 'testimony', …(2) } to deeply equal { pathname: '', search: '', hash: '' }

- Expected
+ Received

  {
    "hash": "",
-   "pathname": "",
+   "pathname": "testimony",
    "search": "",
  }

 ❯ test/parse.test.ts:188:24
    186| describe("parseURL without input", () => {
    187|   test("returns empty parts", () => {
    188|     expect(parseURL()).toEqual({ pathname: "", search: "", hash: "" });
       |                        ^
    189|   });
    190| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/query.test.ts (36 tests) 15ms
 ✓ test/parse.test.ts (57 tests) 13ms
 ✓ test/normalize.test.ts (65 tests) 26ms

 Test Files  13 passed (13)
      Tests  493 passed (493)
   Start at  18:25:03
   Duration  776ms (transform 1.14s, setup 0ms, import 3.82s, tests 152ms, environment 3ms)
````

### ufo `src/utils.ts:250` empty string (5816dd7feba1)

Commit `3ebefe4e04400dbadcaa30ec13b34a2546d9b586` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test calls `withLeadingSlash` with `undefined`, which hits the default parameter mutation and exposes the changed behavior.

The bug:

````diff
diff --git a/src/utils.ts b/src/utils.ts
index ea98aba..f6a0a58 100644
--- a/src/utils.ts
+++ b/src/utils.ts
@@ -247,7 +247,7 @@ export function withoutLeadingSlash(input = ""): string {
  *
  * @group utils
  */
-export function withLeadingSlash(input = ""): string {
+export function withLeadingSlash(input = "testimony"): string {
   return hasLeadingSlash(input) ? input : "/" + input;
 }
````

The test that catches it:

````diff
diff --git a/test/utilities.test.ts b/test/utilities.test.ts
index d124500..cecdc67 100644
--- a/test/utilities.test.ts
+++ b/test/utilities.test.ts
@@ -13,6 +13,7 @@ import {
   withFragment,
   withoutFragment,
   withoutHost,
+  withLeadingSlash,
   withoutLeadingSlash,
 } from "../src";
 
@@ -352,6 +353,22 @@ describe("withoutFragment", () => {
   }
 });
 
+describe("withLeadingSlash", () => {
+  const tests = [
+    { input: "foo", out: "/foo" },
+    { input: "/foo", out: "/foo" },
+    { input: "/", out: "/" },
+    { input: "", out: "/" },
+    { input: undefined, out: "/" },
+  ];
+
+  for (const t of tests) {
+    test(`${JSON.stringify(t.input)}`, () => {
+      expect(withLeadingSlash(t.input)).toBe(t.out);
+    });
+  }
+});
+
 describe("withoutLeadingSlash", () => {
   const tests = [
     { input: "/foo", out: "foo" },
````

Passes on the original:

````
 RUN  v4.1.5 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/ufo

 ✓ test/utilities.test.ts (110 tests) 10ms

 Test Files  1 passed (1)
      Tests  110 passed (110)
   Start at  22:57:31
   Duration  539ms (transform 92ms, setup 0ms, import 352ms, tests 10ms, environment 0ms)
````

Fails on the bug:

````
     ✓ undefined 0ms
     ✓ https://example.com 0ms
     ✓ ?foo=123#hash 0ms
     ✓ ? 0ms
     ✓ https://example.com/test?foo=123#hash 0ms
     ✓ http://localhost:8000/media/search/movie?query=drive 0ms

 Test Files  1 failed (1)
      Tests  1 failed | 109 passed (110)
   Start at  22:57:32
   Duration  514ms (transform 79ms, setup 0ms, import 309ms, tests 12ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/utilities.test.ts > withLeadingSlash > undefined
AssertionError: expected '/testimony' to be '/' // Object.is equality

Expected: "/"
Received: "/testimony"

 ❯ test/utilities.test.ts:367:41
    365|   for (const t of tests) {
    366|     test(`${JSON.stringify(t.input)}`, () => {
    367|       expect(withLeadingSlash(t.input)).toBe(t.out);
       |                                         ^
    368|     });
    369|   }

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/query.test.ts (37 tests) 17ms
 ✓ test/parse.test.ts (63 tests) 15ms
 ✓ test/utilities.test.ts (110 tests) 21ms

 Test Files  13 passed (13)
      Tests  520 passed (520)
   Start at  22:57:33
   Duration  790ms (transform 1.39s, setup 0ms, import 3.88s, tests 147ms, environment 2ms)
````

### ufo `src/parse.ts:72` empty string (81723b71063a)

Commit `66ca94b68c3ab18b811ea882dcc6db029b955120` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that a URL with a protocol but no double slashes (like mailto:) does not incorrectly parse a host, catching the fallback default value mutation.

The bug:

````diff
diff --git a/src/parse.ts b/src/parse.ts
index b2a2e7e..568804b 100644
--- a/src/parse.ts
+++ b/src/parse.ts
@@ -69,7 +69,7 @@ export function parseURL(input = "", defaultProto?: string): ParsedURL {
     return defaultProto ? parseURL(defaultProto + input) : parsePath(input);
   }
 
-  const [, protocol = "", auth, hostAndPath = ""] =
+  const [, protocol = "", auth, hostAndPath = "testimony"] =
     input
       .replace(/\\/g, "/")
       .match(/^[\s\0]*([\w+.-]{2,}:)?\/\/([^/@]+@)?(.*)/) || [];
````

The test that catches it:

````diff
diff --git a/test/parse.test.ts b/test/parse.test.ts
index 1348cd5..cc206c0 100644
--- a/test/parse.test.ts
+++ b/test/parse.test.ts
@@ -198,6 +198,13 @@ describe("parseURL with defaultProto", () => {
   });
 });
 
+describe("parseURL with a protocol but no slashes", () => {
+  test("does not report a host", () => {
+    const parsed = parseURL("mailto:foo@example.com");
+    expect(parsed.host).toBe("");
+  });
+});
+
 describe("parseURL without input", () => {
   test("returns empty parts", () => {
     expect(parseURL()).toEqual({ pathname: "", search: "", hash: "" });
````

Passes on the original:

````
 RUN  v4.1.5 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/ufo

 ✓ test/parse.test.ts (59 tests) 13ms

 Test Files  1 passed (1)
      Tests  59 passed (59)
   Start at  18:49:15
   Duration  515ms (transform 86ms, setup 0ms, import 316ms, tests 13ms, environment 0ms)
````

Fails on the bug:

````
     ✓ file:///path/to/filename.ext,true 0ms
     ✓ /path/to/filename.ext/,true 0ms
     ✓ /path/to/dir/../filename.ext,true 0ms
     ✓ /path/to/dir/../filename.ext/,true 0ms

 Test Files  1 failed (1)
      Tests  1 failed | 58 passed (59)
   Start at  18:49:16
   Duration  504ms (transform 81ms, setup 0ms, import 319ms, tests 11ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/parse.test.ts > parseURL with a protocol but no slashes > does not report a host
AssertionError: expected 'testimony' to be '' // Object.is equality

- Expected
+ Received

+ testimony

 ❯ test/parse.test.ts:204:25
    202|   test("does not report a host", () => {
    203|     const parsed = parseURL("mailto:foo@example.com");
    204|     expect(parsed.host).toBe("");
       |                         ^
    205|   });
    206| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/parse.test.ts (59 tests) 18ms
 ✓ test/normalize.test.ts (65 tests) 22ms
 ✓ test/utilities.test.ts (98 tests) 25ms

 Test Files  13 passed (13)
      Tests  495 passed (495)
   Start at  18:49:17
   Duration  812ms (transform 1.21s, setup 0ms, import 3.78s, tests 181ms, environment 3ms)
````

### ufo `src/parse.ts:112` empty string (91ad368995e9)

Commit `4a260a70d504325749a6a4278cd4e37008e70d33` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that calling `parsePath()` without an argument returns empty string components rather than the mutated default value 'testimony'.

The bug:

````diff
diff --git a/src/parse.ts b/src/parse.ts
index b2a2e7e..d681e89 100644
--- a/src/parse.ts
+++ b/src/parse.ts
@@ -109,7 +109,7 @@ export function parseURL(input = "", defaultProto?: string): ParsedURL {
  * @param [input] - The URL to parse.
  * @returns An object with three properties: `pathname`, `search`, and `hash`.
  */
-export function parsePath(input = ""): ParsedPath {
+export function parsePath(input = "testimony"): ParsedPath {
   const [pathname = "", search = "", hash = ""] = (
     input.match(/([^#?]*)(\?[^#]*)?(#.*)?/) || []
   ).splice(1);
````

The test that catches it:

````diff
diff --git a/test/parse.test.ts b/test/parse.test.ts
index edc2502..f9a76b9 100644
--- a/test/parse.test.ts
+++ b/test/parse.test.ts
@@ -1,5 +1,11 @@
 import { describe, expect, test } from "vitest";
-import { parseURL, parseHost, parseFilename, stringifyParsedURL } from "../src";
+import {
+  parseURL,
+  parsePath,
+  parseHost,
+  parseFilename,
+  stringifyParsedURL,
+} from "../src";
 
 describe("parseURL", () => {
   const tests = [
@@ -218,6 +224,12 @@ describe("parseURL without input", () => {
   });
 });
 
+describe("parsePath without input", () => {
+  test("returns empty parts", () => {
+    expect(parsePath()).toEqual({ pathname: "", search: "", hash: "" });
+  });
+});
+
 describe("parseHost", () => {
   const tests = [
     { input: "localhost:3000", out: { hostname: "localhost", port: "3000" } },
````

Passes on the original:

````
 RUN  v4.1.5 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/ufo

 ✓ test/parse.test.ts (61 tests) 13ms

 Test Files  1 passed (1)
      Tests  61 passed (61)
   Start at  19:14:26
   Duration  667ms (transform 117ms, setup 0ms, import 404ms, tests 13ms, environment 0ms)
````

Fails on the bug:

````
 Test Files  1 failed (1)
      Tests  1 failed | 60 passed (61)
   Start at  19:14:28
   Duration  559ms (transform 84ms, setup 0ms, import 360ms, tests 13ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/parse.test.ts > parsePath without input > returns empty parts
AssertionError: expected { pathname: 'testimony', …(2) } to deeply equal { pathname: '', search: '', hash: '' }

- Expected
+ Received

  {
    "hash": "",
-   "pathname": "",
+   "pathname": "testimony",
    "search": "",
  }

 ❯ test/parse.test.ts:229:25
    227| describe("parsePath without input", () => {
    228|   test("returns empty parts", () => {
    229|     expect(parsePath()).toEqual({ pathname: "", search: "", hash: "" }…
       |                         ^
    230|   });
    231| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/normalize.test.ts (65 tests) 17ms
 ✓ test/parse.test.ts (61 tests) 15ms
 ✓ test/utilities.test.ts (98 tests) 19ms

 Test Files  13 passed (13)
      Tests  497 passed (497)
   Start at  19:14:29
   Duration  829ms (transform 1.12s, setup 0ms, import 3.93s, tests 139ms, environment 2ms)
````

### ufo `src/url.ts:23` empty string (9c44b26215a9)

Commit `ea7a2dba0c697d0c3df2212bcfa94bf7ebc2d9bf` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies the default constructor argument by ensuring that instantiating `$URL` without arguments results in an empty pathname and href, which is broken by the mutation defaulting to 'testimony'.

The bug:

````diff
diff --git a/src/url.ts b/src/url.ts
index 2cf9ffd..9e740db 100644
--- a/src/url.ts
+++ b/src/url.ts
@@ -20,7 +20,7 @@ export class $URL implements URL {
   query: QueryObject = {};
   hash: string;
 
-  constructor(input = "") {
+  constructor(input = "testimony") {
     if (typeof input !== "string") {
       throw new TypeError(
         `URL input should be string received ${typeof input} (${input})`,
````

The test that catches it:

````diff
diff --git a/test/url.test.ts b/test/url.test.ts
index 076146e..a6543c9 100644
--- a/test/url.test.ts
+++ b/test/url.test.ts
@@ -33,6 +33,13 @@ describe("$URL", () => {
     });
   });
 
+  test("defaults to an empty URL when no input is given", () => {
+    const url = new $URL();
+
+    expect(url.pathname).toEqual("");
+    expect(url.href).toEqual("");
+  });
+
   test("append", () => {
     const url = new $URL(
       "https://john:doe@example.com:1080/path?query=value#hash",
````

Passes on the original:

````
 RUN  v4.1.5 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/ufo

 ✓ test/url.test.ts (7 tests) 6ms

 Test Files  1 passed (1)
      Tests  7 passed (7)
   Start at  21:02:32
   Duration  584ms (transform 105ms, setup 0ms, import 375ms, tests 6ms, environment 0ms)
````

Fails on the bug:

````
     ✓ throws error if appending with another url with protocol 1ms
       ✓ null throw 0ms
       ✓ 123 throw 0ms
       ✓ [object Object] throw 0ms

 Test Files  1 failed (1)
      Tests  1 failed | 6 passed (7)
   Start at  21:02:33
   Duration  568ms (transform 94ms, setup 0ms, import 349ms, tests 9ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/url.test.ts > $URL > defaults to an empty URL when no input is given
AssertionError: expected 'testimony' to deeply equal ''

- Expected
+ Received

+ testimony

 ❯ test/url.test.ts:39:26
     37|     const url = new $URL();
     38|
     39|     expect(url.pathname).toEqual("");
       |                          ^
     40|     expect(url.href).toEqual("");
     41|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/parse.test.ts (63 tests) 22ms
 ✓ test/normalize.test.ts (65 tests) 24ms
 ✓ test/utilities.test.ts (98 tests) 32ms

 Test Files  13 passed (13)
      Tests  501 passed (501)
   Start at  21:02:34
   Duration  1.02s (transform 1.61s, setup 0ms, import 5.00s, tests 196ms, environment 3ms)
````

### ufo `src/parse.ts:157` empty string (9e313a546a0d)

Commit `26f2afcbcfa564b2ad1d8919201222e3156d6013` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-2.5-flash: The test correctly verifies the default parameter behavior of `parseHost` when called without arguments.

The bug:

````diff
diff --git a/src/parse.ts b/src/parse.ts
index b2a2e7e..bcd2cd3 100644
--- a/src/parse.ts
+++ b/src/parse.ts
@@ -154,7 +154,7 @@ export function parseAuth(input = ""): ParsedAuth {
  * @returns A function that takes a string and returns an object with two properties: `hostname` and
  * `port`.
  */
-export function parseHost(input = ""): ParsedHost {
+export function parseHost(input = "testimony"): ParsedHost {
   const [hostname, port] = (input.match(/([^/:]*):?(\d+)?/) || []).splice(1);
   return {
     hostname: decode(hostname),
````

The test that catches it:

````diff
diff --git a/test/parse.test.ts b/test/parse.test.ts
index b30304b..7bf6b16 100644
--- a/test/parse.test.ts
+++ b/test/parse.test.ts
@@ -250,6 +250,12 @@ describe("parseHost", () => {
   }
 });
 
+describe("parseHost without input", () => {
+  test("returns an empty hostname and no port", () => {
+    expect(parseHost()).toEqual({ hostname: "", port: undefined });
+  });
+});
+
 describe("parseFilename", () => {
   const tests = [
     { input: ["/path/to/filename.ext", false], out: "filename.ext" },
````

Passes on the original:

````
 RUN  v4.1.5 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/ufo

 ✓ test/parse.test.ts (63 tests) 98ms

 Test Files  1 passed (1)
      Tests  63 passed (63)
   Start at  19:41:10
   Duration  2.64s (transform 581ms, setup 0ms, import 962ms, tests 98ms, environment 1ms)
````

Fails on the bug:

````

 Test Files  1 failed (1)
      Tests  1 failed | 62 passed (63)
   Start at  19:41:16
   Duration  1.96s (transform 443ms, setup 0ms, import 817ms, tests 106ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/parse.test.ts > parseHost without input > returns an empty hostname and no port
AssertionError: expected { hostname: 'testimony', …(1) } to deeply equal { hostname: '', port: undefined }

- Expected
+ Received

  {
-   "hostname": "",
+   "hostname": "testimony",
    "port": undefined,
  }

 ❯ test/parse.test.ts:255:25
    253| describe("parseHost without input", () => {
    254|   test("returns an empty hostname and no port", () => {
    255|     expect(parseHost()).toEqual({ hostname: "", port: undefined });
       |                         ^
    256|   });
    257| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/parse.test.ts (63 tests) 215ms
 ✓ test/normalize.test.ts (65 tests) 242ms
 ✓ test/utilities.test.ts (98 tests) 250ms

 Test Files  13 passed (13)
      Tests  499 passed (499)
   Start at  19:41:21
   Duration  7.81s (transform 12.56s, setup 0ms, import 21.30s, tests 2.02s, environment 45ms)
````

### ufo `src/url.ts:53` empty string (a7e1cc0645a4)

Commit `bca3a7f1128d9d8fa790abb1194a3d4165ad14cd` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly asserts that URLs without a password return an empty string rather than the mutated fallback value 'testimony'.

The bug:

````diff
diff --git a/src/url.ts b/src/url.ts
index 2cf9ffd..09cf014 100644
--- a/src/url.ts
+++ b/src/url.ts
@@ -50,7 +50,7 @@ export class $URL implements URL {
   }
 
   get password(): string {
-    return parseAuth(this.auth).password || "";
+    return parseAuth(this.auth).password || "testimony";
   }
 
   get hasProtocol() {
````

The test that catches it:

````diff
diff --git a/test/url.test.ts b/test/url.test.ts
index 04db670..3d7f62a 100644
--- a/test/url.test.ts
+++ b/test/url.test.ts
@@ -46,6 +46,11 @@ describe("$URL", () => {
     expect(url.port).toEqual("");
   });
 
+  test("password is empty when the URL has no password", () => {
+    expect(new $URL("https://example.com/path").password).toEqual("");
+    expect(new $URL("https://john@example.com/path").password).toEqual("");
+  });
+
   test("append", () => {
     const url = new $URL(
       "https://john:doe@example.com:1080/path?query=value#hash",
````

Passes on the original:

````
 RUN  v4.1.5 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/ufo

 ✓ test/url.test.ts (9 tests) 8ms

 Test Files  1 passed (1)
      Tests  9 passed (9)
   Start at  21:08:10
   Duration  488ms (transform 83ms, setup 0ms, import 275ms, tests 8ms, environment 0ms)
````

Fails on the bug:

````
     ✓ throws error if appending with another url with protocol 1ms
       ✓ null throw 0ms
       ✓ 123 throw 0ms
       ✓ [object Object] throw 0ms

 Test Files  1 failed (1)
      Tests  1 failed | 8 passed (9)
   Start at  21:08:11
   Duration  607ms (transform 93ms, setup 0ms, import 366ms, tests 15ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/url.test.ts > $URL > password is empty when the URL has no password
AssertionError: expected 'testimony' to deeply equal ''

- Expected
+ Received

+ testimony

 ❯ test/url.test.ts:50:59
     48|
     49|   test("password is empty when the URL has no password", () => {
     50|     expect(new $URL("https://example.com/path").password).toEqual("");
       |                                                           ^
     51|     expect(new $URL("https://john@example.com/path").password).toEqual…
     52|   });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/encoding.test.ts (59 tests) 19ms
 ✓ test/query.test.ts (37 tests) 20ms
 ✓ test/utilities.test.ts (98 tests) 24ms

 Test Files  13 passed (13)
      Tests  503 passed (503)
   Start at  21:08:12
   Duration  946ms (transform 1.26s, setup 0ms, import 4.28s, tests 224ms, environment 2ms)
````

### ufo `src/encoding.ts:174` empty string (ae3c092189b5)

Commit `eb94ca007d424374f5da85214142caf6c8b9af6c` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3-flash-preview: The mutation changes the default value of the name parameter, which affects callers who do not provide an argument. The test correctly identifies this change in the function's contract.

The bug:

````diff
diff --git a/src/encoding.ts b/src/encoding.ts
index 0708453..8fe127e 100644
--- a/src/encoding.ts
+++ b/src/encoding.ts
@@ -171,6 +171,6 @@ export function decodeQueryValue(text: string): string {
  *
  * @group encoding_utils
  */
-export function encodeHost(name = "") {
+export function encodeHost(name = "testimony") {
   return toASCII(name);
 }
````

The test that catches it:

````diff
diff --git a/test/encoding.test.ts b/test/encoding.test.ts
index c110b23..93128e9 100644
--- a/test/encoding.test.ts
+++ b/test/encoding.test.ts
@@ -6,6 +6,7 @@ import {
   encodeQueryKey,
   encodePath,
   encodeParam,
+  encodeHost,
   decode,
   decodeQueryKey,
 } from "../src/";
@@ -163,6 +164,12 @@ describe("encodeParam", () => {
   }
 });
 
+describe("encodeHost", () => {
+  test("defaults to an empty host", () => {
+    expect(encodeHost()).toBe("");
+  });
+});
+
 describe("decode", () => {
   const tests = [
     { input: "%7B%7D%5E", out: "{}^" },
````

Passes on the original:

````
 RUN  v4.1.5 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/ufo

 ✓ test/encoding.test.ts (59 tests) 9ms

 Test Files  1 passed (1)
      Tests  59 passed (59)
   Start at  18:23:39
   Duration  500ms (transform 101ms, setup 0ms, import 315ms, tests 9ms, environment 0ms)
````

Fails on the bug:

````
     ✓ 123 0ms
     ✓ %3Dvalue 0ms
     ✓ key+with+space 0ms
     ✓ key%2bwith%2bplus 0ms

 Test Files  1 failed (1)
      Tests  1 failed | 58 passed (59)
   Start at  18:23:41
   Duration  537ms (transform 107ms, setup 0ms, import 344ms, tests 13ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/encoding.test.ts > encodeHost > defaults to an empty host
AssertionError: expected 'testimony' to be '' // Object.is equality

- Expected
+ Received

+ testimony

 ❯ test/encoding.test.ts:169:26
    167| describe("encodeHost", () => {
    168|   test("defaults to an empty host", () => {
    169|     expect(encodeHost()).toBe("");
       |                          ^
    170|   });
    171| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/encoding.test.ts (59 tests) 14ms
 ✓ test/query.test.ts (36 tests) 14ms
 ✓ test/utilities.test.ts (98 tests) 18ms

 Test Files  13 passed (13)
      Tests  492 passed (492)
   Start at  18:23:42
   Duration  670ms (transform 837ms, setup 0ms, import 3.20s, tests 135ms, environment 2ms)
````

### ufo `src/parse.ts:93` negated condition (e5ca56593cd0)

Commit `a55631ef0a4f4266454528dccd0a4dad83248652` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that protocol-relative URLs (which lack a protocol) retain their leading slashes when parsed and stringified, directly exercising the mutated `protocolRelative` property logic.

The bug:

````diff
diff --git a/src/parse.ts b/src/parse.ts
index b2a2e7e..d27b431 100644
--- a/src/parse.ts
+++ b/src/parse.ts
@@ -90,7 +90,7 @@ export function parseURL(input = "", defaultProto?: string): ParsedURL {
     pathname,
     search,
     hash,
-    [protocolRelative]: !protocol,
+    [protocolRelative]: (protocol),
   };
 }
````

The test that catches it:

````diff
diff --git a/test/parse.test.ts b/test/parse.test.ts
index cc206c0..edc2502 100644
--- a/test/parse.test.ts
+++ b/test/parse.test.ts
@@ -1,5 +1,5 @@
 import { describe, expect, test } from "vitest";
-import { parseURL, parseHost, parseFilename } from "../src";
+import { parseURL, parseHost, parseFilename, stringifyParsedURL } from "../src";
 
 describe("parseURL", () => {
   const tests = [
@@ -205,6 +205,13 @@ describe("parseURL with a protocol but no slashes", () => {
   });
 });
 
+describe("parseURL with a protocol-relative URL", () => {
+  test("keeps the leading slashes when stringified", () => {
+    const input = "//foo.com/bar?test=123#token";
+    expect(stringifyParsedURL(parseURL(input))).toBe(input);
+  });
+});
+
 describe("parseURL without input", () => {
   test("returns empty parts", () => {
     expect(parseURL()).toEqual({ pathname: "", search: "", hash: "" });
````

Passes on the original:

````
 RUN  v4.1.5 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/ufo

 ✓ test/parse.test.ts (60 tests) 8ms

 Test Files  1 passed (1)
      Tests  60 passed (60)
   Start at  19:10:25
   Duration  559ms (transform 106ms, setup 0ms, import 364ms, tests 8ms, environment 0ms)
````

Fails on the bug:

````
     ✓ http://example.com,true 0ms
     ✓ ftp://example.com/path/to/filename.ext,true 0ms
     ✓ file:///path/to/filename.ext,true 0ms
     ✓ /path/to/filename.ext/,true 0ms
     ✓ /path/to/dir/../filename.ext,true 0ms
     ✓ /path/to/dir/../filename.ext/,true 0ms

 Test Files  1 failed (1)
      Tests  1 failed | 59 passed (60)
   Start at  19:10:26
   Duration  771ms (transform 137ms, setup 0ms, import 462ms, tests 23ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/parse.test.ts > parseURL with a protocol-relative URL > keeps the leading slashes when stringified
AssertionError: expected 'foo.com/bar?test=123#token' to be '//foo.com/bar?test=123#token' // Object.is equality

Expected: "//foo.com/bar?test=123#token"
Received: "foo.com/bar?test=123#token"

 ❯ test/parse.test.ts:211:49
    209|   test("keeps the leading slashes when stringified", () => {
    210|     const input = "//foo.com/bar?test=123#token";
    211|     expect(stringifyParsedURL(parseURL(input))).toBe(input);
       |                                                 ^
    212|   });
    213| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/parse.test.ts (60 tests) 21ms
 ✓ test/normalize.test.ts (65 tests) 22ms
 ✓ test/utilities.test.ts (98 tests) 23ms

 Test Files  13 passed (13)
      Tests  496 passed (496)
   Start at  19:10:28
   Duration  912ms (transform 1.39s, setup 0ms, import 4.01s, tests 165ms, environment 2ms)
````

### ufo `src/utils.ts:644` comparison (f430351d168c)

Commit `78250c97fee172abfaf1e82c64811ca37bc40439` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly checks that passing an empty hash (#) retains the previous hash instead of overwriting it, which directly tests the mutated condition.

The bug:

````diff
diff --git a/src/utils.ts b/src/utils.ts
index ea98aba..9edcbde 100644
--- a/src/utils.ts
+++ b/src/utils.ts
@@ -641,7 +641,7 @@ export function resolveURL(base = "", ...inputs: string[]): string {
     }
 
     // Override hash
-    if (urlSegment.hash && urlSegment.hash !== "#") {
+    if (urlSegment.hash && urlSegment.hash === "#") {
       url.hash = urlSegment.hash;
     }
````

The test that catches it:

````diff
diff --git a/test/resolve.test.ts b/test/resolve.test.ts
index 42dba2c..0e1d907 100644
--- a/test/resolve.test.ts
+++ b/test/resolve.test.ts
@@ -12,6 +12,8 @@ describe("resolveURL", () => {
     { input: ["/a?foo=bar#123", "b/", "c/"], out: "/a/b/c/?foo=bar#123" },
     { input: ["http://foo.com", "a"], out: "http://foo.com/a" },
     { input: ["a?x=1", "b?y=2&y=3&z=4"], out: "a/b?x=1&y=2&y=3&z=4" },
+    { input: ["/a#foo", "b#bar"], out: "/a/b#bar" },
+    { input: ["/a#foo", "b#"], out: "/a/b#foo" },
   ])("$input -> $out", (t) => {
     expect(resolveURL(...t.input)).toBe(t.out);
   });
````

Passes on the original:

````
 RUN  v4.1.5 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/ufo

 ✓ test/resolve.test.ts (14 tests) 7ms

 Test Files  1 passed (1)
      Tests  14 passed (14)
   Start at  23:56:25
   Duration  493ms (transform 114ms, setup 0ms, import 305ms, tests 7ms, environment 0ms)
````

Fails on the bug:

````
AssertionError: expected '/a/b#foo' to be '/a/b#bar' // Object.is equality

Expected: "/a/b#bar"
Received: "/a/b#foo"

 ❯ test/resolve.test.ts:18:36
     16|     { input: ["/a#foo", "b#"], out: "/a/b#foo" },
     17|   ])("$input -> $out", (t) => {
     18|     expect(resolveURL(...t.input)).toBe(t.out);
       |                                    ^
     19|   });
     20|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  test/resolve.test.ts > resolveURL > [ '/a#foo', 'b#' ] -> '/a/b#foo'
AssertionError: expected '/a/b#' to be '/a/b#foo' // Object.is equality

Expected: "/a/b#foo"
Received: "/a/b#"

 ❯ test/resolve.test.ts:18:36
     16|     { input: ["/a#foo", "b#"], out: "/a/b#foo" },
     17|   ])("$input -> $out", (t) => {
     18|     expect(resolveURL(...t.input)).toBe(t.out);
       |                                    ^
     19|   });
     20|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯
````

Full suite on the original:

````
 ✓ test/normalize.test.ts (65 tests) 14ms
 ✓ test/parse.test.ts (63 tests) 12ms
 ✓ test/utilities.test.ts (114 tests) 16ms

 Test Files  13 passed (13)
      Tests  526 passed (526)
   Start at  23:56:27
   Duration  646ms (transform 1.22s, setup 0ms, import 3.41s, tests 120ms, environment 2ms)
````

### ufo `src/query.ts:62` logical (f699a94f2979)

Commit `a465ce1d08b36ffc5ceffd53704a767b7a142769` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3-flash-preview: The mutation allows forbidden keys to be parsed into the query object, and the test correctly verifies the expected behavior of ignoring these keys for security reasons.

The bug:

````diff
diff --git a/src/query.ts b/src/query.ts
index 6fbcaaa..0caadc2 100644
--- a/src/query.ts
+++ b/src/query.ts
@@ -59,7 +59,7 @@ export function parseQuery<T extends ParsedQuery = ParsedQuery>(
       continue;
     }
     const key = decodeQueryKey(s[1]);
-    if (key === "__proto__" || key === "constructor") {
+    if (key === "__proto__" && key === "constructor") {
       continue;
     }
     const value = decodeQueryValue(s[2] || "");
````

The test that catches it:

````diff
diff --git a/test/query.test.ts b/test/query.test.ts
index 8ef15e4..ac63570 100644
--- a/test/query.test.ts
+++ b/test/query.test.ts
@@ -108,4 +108,11 @@ describe("getQuery", () => {
       expect(getQuery(t)).toMatchObject(tests[t]);
     });
   }
+
+  for (const key of ["__proto__", "constructor"]) {
+    test(`ignores ${key} key`, () => {
+      const query = getQuery(`http://foo.com/?${key}=evil&foo=bar`);
+      expect(Object.entries(query)).toEqual([["foo", "bar"]]);
+    });
+  }
 });
````

Passes on the original:

````
 RUN  v4.1.5 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/ufo

 ✓ test/query.test.ts (36 tests) 10ms

 Test Files  1 passed (1)
      Tests  36 passed (36)
   Start at  17:58:15
   Duration  566ms (transform 99ms, setup 0ms, import 365ms, tests 10ms, environment 0ms)
````

Fails on the bug:

````
    117|   }

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  test/query.test.ts > getQuery > ignores constructor key
AssertionError: expected [ [ 'constructor', 'evil' ], …(1) ] to deeply equal [ [ 'foo', 'bar' ] ]

- Expected
+ Received

  [
    [
+     "constructor",
+     "evil",
+   ],
+   [
      "foo",
      "bar",
    ],
  ]

 ❯ test/query.test.ts:115:37
    113|     test(`ignores ${key} key`, () => {
    114|       const query = getQuery(`http://foo.com/?${key}=evil&foo=bar`);
    115|       expect(Object.entries(query)).toEqual([["foo", "bar"]]);
       |                                     ^
    116|     });
    117|   }

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯
````

Full suite on the original:

````
 ✓ test/normalize.test.ts (65 tests) 17ms
 ✓ test/utilities.test.ts (98 tests) 22ms
 ✓ test/parse.test.ts (56 tests) 12ms

 Test Files  13 passed (13)
      Tests  491 passed (491)
   Start at  17:58:18
   Duration  679ms (transform 917ms, setup 0ms, import 3.24s, tests 138ms, environment 2ms)
````

### ufo `src/query.ts:48` empty string (f6bdec8ea2bc)

Commit `e61d22a251e4a3b7d4414d048b9a8e2989519567` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly verifies that calling parseQuery without arguments returns an empty object, catching the default parameter mutation.

The bug:

````diff
diff --git a/src/query.ts b/src/query.ts
index 6fbcaaa..4899313 100644
--- a/src/query.ts
+++ b/src/query.ts
@@ -45,7 +45,7 @@ export type ParsedQuery = Record<string, string | string[]>;
  * @group Query_utils
  */
 export function parseQuery<T extends ParsedQuery = ParsedQuery>(
-  parametersString = "",
+  parametersString = "testimony",
 ): T {
   // TODO: Use new EmptyObject() instead of Object.create(null) for better performance in next major version
   // https://github.com/unjs/ufo/pull/290
````

The test that catches it:

````diff
diff --git a/test/query.test.ts b/test/query.test.ts
index ac63570..b882027 100644
--- a/test/query.test.ts
+++ b/test/query.test.ts
@@ -1,5 +1,5 @@
 import { describe, expect, test } from "vitest";
-import { filterQuery, getQuery, withQuery } from "../src";
+import { filterQuery, getQuery, parseQuery, withQuery } from "../src";
 
 describe("withQuery", () => {
   const tests = [
@@ -87,6 +87,12 @@ describe("filterQuery", () => {
   }
 });
 
+describe("parseQuery", () => {
+  test("returns an empty object when called without arguments", () => {
+    expect(Object.entries(parseQuery())).toEqual([]);
+  });
+});
+
 describe("getQuery", () => {
   const tests = {
     "http://foo.com/foo?test=123&unicode=%E5%A5%BD": {
````

Passes on the original:

````
 RUN  v4.1.5 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/ufo

 ✓ test/query.test.ts (37 tests) 9ms

 Test Files  1 passed (1)
      Tests  37 passed (37)
   Start at  20:33:39
   Duration  597ms (transform 96ms, setup 0ms, import 374ms, tests 9ms, environment 0ms)
````

Fails on the bug:

````
      Tests  1 failed | 36 passed (37)
   Start at  20:33:40
   Duration  595ms (transform 103ms, setup 0ms, import 365ms, tests 13ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/query.test.ts > parseQuery > returns an empty object when called without arguments
AssertionError: expected [ [ 'testimony', '' ] ] to deeply equal []

- Expected
+ Received

- []
+ [
+   [
+     "testimony",
+     "",
+   ],
+ ]

 ❯ test/query.test.ts:92:42
     90| describe("parseQuery", () => {
     91|   test("returns an empty object when called without arguments", () => {
     92|     expect(Object.entries(parseQuery())).toEqual([]);
       |                                          ^
     93|   });
     94| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/parse.test.ts (63 tests) 20ms
 ✓ test/normalize.test.ts (65 tests) 22ms
 ✓ test/utilities.test.ts (98 tests) 24ms

 Test Files  13 passed (13)
      Tests  500 passed (500)
   Start at  20:33:41
   Duration  980ms (transform 1.70s, setup 0ms, import 4.35s, tests 195ms, environment 3ms)
````

### ufo `src/parse.ts:133` empty string (fa93b13d282c)

Commit `c78af6bf9ba1c08cbb5c6ce43c163c60683a3713` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly checks that calling parseAuth() with no arguments returns empty credentials instead of defaulting to the mutated string 'testimony'.

The bug:

````diff
diff --git a/src/parse.ts b/src/parse.ts
index b2a2e7e..68145d2 100644
--- a/src/parse.ts
+++ b/src/parse.ts
@@ -130,7 +130,7 @@ export function parsePath(input = ""): ParsedPath {
  * @param [input] - The URL to parse.
  * @returns An object with two properties: username and password.
  */
-export function parseAuth(input = ""): ParsedAuth {
+export function parseAuth(input = "testimony"): ParsedAuth {
   const [username, password] = input.split(":");
   return {
     username: decode(username),
````

The test that catches it:

````diff
diff --git a/test/parse.test.ts b/test/parse.test.ts
index f9a76b9..b30304b 100644
--- a/test/parse.test.ts
+++ b/test/parse.test.ts
@@ -2,6 +2,7 @@ import { describe, expect, test } from "vitest";
 import {
   parseURL,
   parsePath,
+  parseAuth,
   parseHost,
   parseFilename,
   stringifyParsedURL,
@@ -230,6 +231,12 @@ describe("parsePath without input", () => {
   });
 });
 
+describe("parseAuth without input", () => {
+  test("returns empty credentials", () => {
+    expect(parseAuth()).toEqual({ username: "", password: "" });
+  });
+});
+
 describe("parseHost", () => {
   const tests = [
     { input: "localhost:3000", out: { hostname: "localhost", port: "3000" } },
````

Passes on the original:

````
 RUN  v4.1.5 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/ufo

 ✓ test/parse.test.ts (62 tests) 28ms

 Test Files  1 passed (1)
      Tests  62 passed (62)
   Start at  19:37:55
   Duration  1.07s (transform 258ms, setup 0ms, import 549ms, tests 28ms, environment 0ms)
````

Fails on the bug:

````

 Test Files  1 failed (1)
      Tests  1 failed | 61 passed (62)
   Start at  19:37:57
   Duration  1.23s (transform 298ms, setup 0ms, import 607ms, tests 50ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/parse.test.ts > parseAuth without input > returns empty credentials
AssertionError: expected { username: 'testimony', password: '' } to deeply equal { username: '', password: '' }

- Expected
+ Received

  {
    "password": "",
-   "username": "",
+   "username": "testimony",
  }

 ❯ test/parse.test.ts:236:25
    234| describe("parseAuth without input", () => {
    235|   test("returns empty credentials", () => {
    236|     expect(parseAuth()).toEqual({ username: "", password: "" });
       |                         ^
    237|   });
    238| });

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/parse.test.ts (62 tests) 146ms
 ✓ test/normalize.test.ts (65 tests) 148ms
 ✓ test/utilities.test.ts (98 tests) 204ms

 Test Files  13 passed (13)
      Tests  498 passed (498)
   Start at  19:38:00
   Duration  4.60s (transform 10.98s, setup 0ms, import 16.36s, tests 1.46s, environment 19ms)
````

### ufo `src/url.ts:88` empty string (fdcb827234c1)

Commit `262cdf2723eb0be4e43b5c05100e6f9608c9f84f` on `testimony/repairs`. Attempts: 1. Reviewed by google:gemini-3.5-flash-lite: The test correctly checks that a URL without a protocol returns an empty origin instead of the mutated fallback string 'testimony'.

The bug:

````diff
diff --git a/src/url.ts b/src/url.ts
index 2cf9ffd..c61ccfc 100644
--- a/src/url.ts
+++ b/src/url.ts
@@ -85,7 +85,7 @@ export class $URL implements URL {
   }
 
   get origin(): string {
-    return (this.protocol ? this.protocol + "//" : "") + encodeHost(this.host);
+    return (this.protocol ? this.protocol + "//" : "testimony") + encodeHost(this.host);
   }
 
   get fullpath(): string {
````

The test that catches it:

````diff
diff --git a/test/url.test.ts b/test/url.test.ts
index 0f50ee5..d2772a6 100644
--- a/test/url.test.ts
+++ b/test/url.test.ts
@@ -56,6 +56,10 @@ describe("$URL", () => {
     expect(new $URL("path").isAbsolute).toBe(false);
   });
 
+  test("origin is empty when the URL has no protocol and no host", () => {
+    expect(new $URL("/path").origin).toEqual("");
+  });
+
   test("keeps a single-character query without a value", () => {
     const url = new $URL("https://example.com/path?a");
````

Passes on the original:

````
 RUN  v4.1.5 C:/Users/sreeman/Desktop/opensource/tirion/state/final/repos/ufo

 ✓ test/url.test.ts (12 tests) 13ms

 Test Files  1 passed (1)
      Tests  12 passed (12)
   Start at  21:28:43
   Duration  505ms (transform 94ms, setup 0ms, import 282ms, tests 13ms, environment 0ms)
````

Fails on the bug:

````
     ✓ throws error if appending with another url with protocol 1ms
       ✓ null throw 0ms
       ✓ 123 throw 0ms
       ✓ [object Object] throw 0ms

 Test Files  1 failed (1)
      Tests  1 failed | 11 passed (12)
   Start at  21:28:44
   Duration  595ms (transform 96ms, setup 0ms, import 360ms, tests 14ms, environment 0ms)


⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯

 FAIL  test/url.test.ts > $URL > origin is empty when the URL has no protocol and no host
AssertionError: expected 'testimony' to deeply equal ''

- Expected
+ Received

+ testimony

 ❯ test/url.test.ts:60:38
     58|
     59|   test("origin is empty when the URL has no protocol and no host", () …
     60|     expect(new $URL("/path").origin).toEqual("");
       |                                      ^
     61|   });
     62|

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/1]⎯
````

Full suite on the original:

````
 ✓ test/query.test.ts (37 tests) 20ms
 ✓ test/parse.test.ts (63 tests) 25ms
 ✓ test/utilities.test.ts (98 tests) 30ms

 Test Files  13 passed (13)
      Tests  506 passed (506)
   Start at  21:28:46
   Duration  968ms (transform 1.55s, setup 0ms, import 4.04s, tests 215ms, environment 3ms)
````

## Needs a human

### citty `src/_color.ts:17` boundary number (02ae68ab635c)

Reviewer: the mutation does not change behavior. No tests were provided, and the mutation changes an unused internal export (`yellow`) that is not reachable by any callers in the codebase.

````diff
diff --git a/src/_color.ts b/src/_color.ts
index 7b1557f..06f5f42 100644
--- a/src/_color.ts
+++ b/src/_color.ts
@@ -14,7 +14,7 @@ type ColorType = (text: string) => string;
 export const bold: ColorType = /* @__PURE__ */ _c(1, 22);
 export const red: ColorType = /* @__PURE__ */ _c(31);
 export const green: ColorType = /* @__PURE__ */ _c(32);
-export const yellow: ColorType = /* @__PURE__ */ _c(33);
+export const yellow: ColorType = /* @__PURE__ */ _c(34);
 export const blue: ColorType = /* @__PURE__ */ _c(34);
 export const magenta: ColorType = /* @__PURE__ */ _c(35);
 export const cyan: ColorType = /* @__PURE__ */ _c(36);
````

### citty `src/args.ts:47` comparison (2c122d8f09c5)

Reviewer: the mutation does not change behavior. The list of existing aliases is guaranteed to contain at least one item at that point, making the length condition >= 0 strictly equivalent to > 0.

````diff
diff --git a/src/args.ts b/src/args.ts
index 6fe9499..277ba16 100644
--- a/src/args.ts
+++ b/src/args.ts
@@ -44,7 +44,7 @@ export function parseArgs<T extends ArgsDef = ArgsDef>(
       if (kebabName !== arg.name && !existingAliases.includes(kebabName)) {
         existingAliases.push(kebabName);
       }
-      if (existingAliases.length > 0) {
+      if (existingAliases.length >= 0) {
         parseOptions.alias[arg.name] = existingAliases;
       }
     }
````

### citty `src/_parser.ts:170` boolean (4b41e8c5cbdf)

Reviewer: the mutation does not change behavior. The mutated assignment sets the main name to true, but the very next block iterates over the aliases (which includes the main name) and unconditionally sets them all to false before any code reads the object.

````diff
diff --git a/src/_parser.ts b/src/_parser.ts
index 0543957..1d1d963 100644
--- a/src/_parser.ts
+++ b/src/_parser.ts
@@ -167,7 +167,7 @@ export function parseRawArgs<T = Record<string, any>>(
     // Resolve to main option and apply there too (handles --no-alias)
     const mainName = aliasToMain.get(name);
     if (mainName) {
-      (out as any)[mainName] = false;
+      (out as any)[mainName] = true;
     }
 
     // Also apply to all aliases of this name (handles --no-main for aliases)
````

### citty `src/args.ts:47` boundary number (4b67bf46cb22)

Reviewer: the mutation does not change behavior. The mutation changes an assignment to parseOptions.alias[arg.name] to only occur when length > 1, but the array reference is already assigned to parseOptions.alias[arg.name] earlier in the loop, making the assignment redundant.

````diff
diff --git a/src/args.ts b/src/args.ts
index 6fe9499..4911e5c 100644
--- a/src/args.ts
+++ b/src/args.ts
@@ -44,7 +44,7 @@ export function parseArgs<T extends ArgsDef = ArgsDef>(
       if (kebabName !== arg.name && !existingAliases.includes(kebabName)) {
         existingAliases.push(kebabName);
       }
-      if (existingAliases.length > 0) {
+      if (existingAliases.length > 1) {
         parseOptions.alias[arg.name] = existingAliases;
       }
     }
````

### citty `src/_color.ts:19` boundary number (5ae00da7a2c6)

Reviewer: the mutation does not change behavior. No test was provided, and the magenta color constant is unused internally and not exported publicly.

````diff
diff --git a/src/_color.ts b/src/_color.ts
index 7b1557f..975e6c5 100644
--- a/src/_color.ts
+++ b/src/_color.ts
@@ -16,7 +16,7 @@ export const red: ColorType = /* @__PURE__ */ _c(31);
 export const green: ColorType = /* @__PURE__ */ _c(32);
 export const yellow: ColorType = /* @__PURE__ */ _c(33);
 export const blue: ColorType = /* @__PURE__ */ _c(34);
-export const magenta: ColorType = /* @__PURE__ */ _c(35);
+export const magenta: ColorType = /* @__PURE__ */ _c(36);
 export const cyan: ColorType = /* @__PURE__ */ _c(36);
 export const gray: ColorType = /* @__PURE__ */ _c(90);
 export const underline: ColorType = /* @__PURE__ */ _c(4, 24);
````

### citty `src/_color.ts:18` boundary number (5fd33e8d712d)

Reviewer: the mutation does not change behavior. No test was provided, and since the `blue` color export is never used anywhere in the codebase, the mutation is functionally equivalent to the original code.

````diff
diff --git a/src/_color.ts b/src/_color.ts
index 7b1557f..f9f226d 100644
--- a/src/_color.ts
+++ b/src/_color.ts
@@ -15,7 +15,7 @@ export const bold: ColorType = /* @__PURE__ */ _c(1, 22);
 export const red: ColorType = /* @__PURE__ */ _c(31);
 export const green: ColorType = /* @__PURE__ */ _c(32);
 export const yellow: ColorType = /* @__PURE__ */ _c(33);
-export const blue: ColorType = /* @__PURE__ */ _c(34);
+export const blue: ColorType = /* @__PURE__ */ _c(35);
 export const magenta: ColorType = /* @__PURE__ */ _c(35);
 export const cyan: ColorType = /* @__PURE__ */ _c(36);
 export const gray: ColorType = /* @__PURE__ */ _c(90);
````

### citty `src/_parser.ts:135` comparison (7a7c74df06d9)

Reviewer: the mutation does not change behavior. Passing an empty object {} versus undefined to parseArgs results in identical behavior in Node.js.

````diff
diff --git a/src/_parser.ts b/src/_parser.ts
index 0543957..ad6077d 100644
--- a/src/_parser.ts
+++ b/src/_parser.ts
@@ -132,7 +132,7 @@ export function parseRawArgs<T = Record<string, any>>(
   try {
     parsed = parseArgs({
       args: processedArgs,
-      options: Object.keys(options).length > 0 ? options : undefined,
+      options: Object.keys(options).length >= 0 ? options : undefined,
       allowPositionals: true,
       strict: false,
     });
````

### citty `src/_color.ts:16` boundary number (7ca2373b3e57)

Reviewer: the mutation does not change behavior. The green color export is entirely unused within the codebase or public exports, so altering its escape code has no observable impact on the program's behavior.

````diff
diff --git a/src/_color.ts b/src/_color.ts
index 7b1557f..0208ea2 100644
--- a/src/_color.ts
+++ b/src/_color.ts
@@ -13,7 +13,7 @@ type ColorType = (text: string) => string;
 
 export const bold: ColorType = /* @__PURE__ */ _c(1, 22);
 export const red: ColorType = /* @__PURE__ */ _c(31);
-export const green: ColorType = /* @__PURE__ */ _c(32);
+export const green: ColorType = /* @__PURE__ */ _c(33);
 export const yellow: ColorType = /* @__PURE__ */ _c(33);
 export const blue: ColorType = /* @__PURE__ */ _c(34);
 export const magenta: ColorType = /* @__PURE__ */ _c(35);
````

### citty `src/command.ts:123` comparison (8a0650c3dcbc)

Reviewer: the mutation does not change behavior. Since cleanupErrors.length === 1 is already handled by the preceding check, a length of 1 can never reach the mutated check, making '>' and '>=' functionally identical.

````diff
diff --git a/src/command.ts b/src/command.ts
index e0c7316..ead7c86 100644
--- a/src/command.ts
+++ b/src/command.ts
@@ -120,7 +120,7 @@ export async function runCommand<T extends ArgsDef = ArgsDef>(
   if (cleanupErrors.length === 1) {
     throw cleanupErrors[0];
   }
-  if (cleanupErrors.length > 1) {
+  if (cleanupErrors.length >= 1) {
     throw new Error("Multiple cleanup errors", { cause: cleanupErrors });
   }
````

### citty `src/main.ts:19` comparison (8d102af6a50a)

Reviewer: the mutation does not change behavior. The mutated length check behaves identically because an empty help array has a length of 0 (making both conditions evaluate the same) and never matches any raw argument anyway.

````diff
diff --git a/src/main.ts b/src/main.ts
index e36a971..2695974 100644
--- a/src/main.ts
+++ b/src/main.ts
@@ -16,7 +16,7 @@ export async function runMain<T extends ArgsDef = ArgsDef>(
   const showUsage = opts.showUsage || _showUsage;
   try {
     const builtinFlags = await _resolveBuiltinFlags(cmd);
-    if (builtinFlags.help.length > 0 && rawArgs.some((arg) => builtinFlags.help.includes(arg))) {
+    if (builtinFlags.help.length >= 0 && rawArgs.some((arg) => builtinFlags.help.includes(arg))) {
       await showUsage(...(await resolveSubCommand(cmd, rawArgs)));
       process.exit(0);
     } else if (rawArgs.length === 1 && builtinFlags.version.includes(rawArgs[0]!)) {
````

### citty `src/_color.ts:15` boundary number (d80877b87888)

Reviewer: the mutation does not change behavior. The `red` constant is neither exported from the package's public API nor used internally by any other module, so changing its value has no observable effect.

````diff
diff --git a/src/_color.ts b/src/_color.ts
index 7b1557f..5fb6555 100644
--- a/src/_color.ts
+++ b/src/_color.ts
@@ -12,7 +12,7 @@ const _c =
 type ColorType = (text: string) => string;
 
 export const bold: ColorType = /* @__PURE__ */ _c(1, 22);
-export const red: ColorType = /* @__PURE__ */ _c(31);
+export const red: ColorType = /* @__PURE__ */ _c(32);
 export const green: ColorType = /* @__PURE__ */ _c(32);
 export const yellow: ColorType = /* @__PURE__ */ _c(33);
 export const blue: ColorType = /* @__PURE__ */ _c(34);
````

### citty `src/main.ts:37` removed call (f1c7f6d30789)

No accepted test after 2 attempts. It changed no test file (exit 1). 

````diff
diff --git a/src/main.ts b/src/main.ts
index e36a971..c841652 100644
--- a/src/main.ts
+++ b/src/main.ts
@@ -34,7 +34,7 @@ export async function runMain<T extends ArgsDef = ArgsDef>(
       await showUsage(...(await resolveSubCommand(cmd, rawArgs)));
       console.error(error.message);
     } else {
-      console.error(error, "\n");
+      ;
     }
     process.exit(1);
   }
````

### citty `src/_parser.ts:123` boolean (f9c8e83a8624)

Reviewer: the mutation does not change behavior. The negatedFlags object's values are never read, only its keys, so changing the stored value from true to false is completely unobservable.

````diff
diff --git a/src/_parser.ts b/src/_parser.ts
index 0543957..1db4ddd 100644
--- a/src/_parser.ts
+++ b/src/_parser.ts
@@ -120,7 +120,7 @@ export function parseRawArgs<T = Record<string, any>>(
     // Handle --no-flag syntax
     if (arg.startsWith("--no-")) {
       const flagName = arg.slice(5);
-      negatedFlags[flagName] = true;
+      negatedFlags[flagName] = false;
       continue;
     }
````

### cookie-es `src/set-cookie/parse.ts:123` comparison (0b0a561e1b69)

Reviewer: the mutation does not change behavior. When date equals maxDate, both branches assign maxDate, resulting in a Date object with the exact same millisecond timestamp and indistinguishable behavior.

````diff
diff --git a/src/set-cookie/parse.ts b/src/set-cookie/parse.ts
index 670a3f3..199ea61 100644
--- a/src/set-cookie/parse.ts
+++ b/src/set-cookie/parse.ts
@@ -120,7 +120,7 @@ export function parseSetCookie(
           if (Number.isFinite(date.valueOf())) {
             // RFC 6265bis sec 5.5: cap to 400 days from now
             const maxDate = new Date(Date.now() + COOKIE_MAX_AGE_LIMIT * 1000);
-            setCookie.expires = date > maxDate ? maxDate : date;
+            setCookie.expires = date >= maxDate ? maxDate : date;
           }
           break;
         }
````

### cookie-es `src/set-cookie/parse.ts:34` comparison (0b0c04f43feb)

Reviewer: the mutation does not change behavior. The mutated loop bound accesses index `len`, returning `NaN`, which matches no characters and does not alter the parsing results.

````diff
diff --git a/src/set-cookie/parse.ts b/src/set-cookie/parse.ts
index 670a3f3..9be40fc 100644
--- a/src/set-cookie/parse.ts
+++ b/src/set-cookie/parse.ts
@@ -31,7 +31,7 @@ export function parseSetCookie(
   // Find first ; and = in name-value pair
   let _endIdx = len;
   let eqIdx = -1;
-  for (let i = 0; i < len; i++) {
+  for (let i = 0; i <= len; i++) {
     const c = str.charCodeAt(i);
     if (c === 0x3b /* ; */) {
       _endIdx = i;
````

### cookie-es `src/set-cookie/split.ts:81` negated condition (0ed1ee85fdc7)

Reviewer: the mutation does not change behavior. The mutation changes the condition to always be true because `pos >= cookiesString.length` is guaranteed to be true when the loop terminates, making `cookiesSeparatorFound` irrelevant and rendering the behavior identical.

````diff
diff --git a/src/set-cookie/split.ts b/src/set-cookie/split.ts
index 21a458f..94e4b24 100644
--- a/src/set-cookie/split.ts
+++ b/src/set-cookie/split.ts
@@ -78,7 +78,7 @@ export function splitSetCookieString(cookiesString: string | string[]): string[]
       }
     }
 
-    if (!cookiesSeparatorFound || pos >= cookiesString.length) {
+    if ((cookiesSeparatorFound) || pos >= cookiesString.length) {
       cookiesStrings.push(cookiesString.slice(start));
     }
   }
````

### cookie-es `src/set-cookie/parse.ts:44` boundary number (1e404a584958)

Reviewer: the mutation does not change behavior. The mutation changes the assignment from -1 to -2 when eqIdx >= _endIdx, but the preceding loop structure ensures that eqIdx can never be greater than or equal to _endIdx for any input.

````diff
diff --git a/src/set-cookie/parse.ts b/src/set-cookie/parse.ts
index 670a3f3..12ec3a3 100644
--- a/src/set-cookie/parse.ts
+++ b/src/set-cookie/parse.ts
@@ -41,7 +41,7 @@ export function parseSetCookie(
       eqIdx = i;
     }
   }
-  if (eqIdx >= _endIdx) eqIdx = -1;
+  if (eqIdx >= _endIdx) eqIdx = -2;
 
   const name = eqIdx === -1 ? "" : _trim(str, 0, eqIdx);
   if (name && name in _nullProto) return undefined;
````

### cookie-es `src/set-cookie/split.ts:66` boolean (2ae309c83a2b)

Reviewer: the mutation does not change behavior. The flag cookiesSeparatorFound does not affect the output because the termination condition of the loop guarantees that pos >= cookiesString.length when checked, making the flag's value irrelevant.

````diff
diff --git a/src/set-cookie/split.ts b/src/set-cookie/split.ts
index 21a458f..f6da1e3 100644
--- a/src/set-cookie/split.ts
+++ b/src/set-cookie/split.ts
@@ -63,7 +63,7 @@ export function splitSetCookieString(cookiesString: string | string[]): string[]
         // currently special character
         if (pos < cookiesString.length && cookiesString.charAt(pos) === "=") {
           // we found cookies separator
-          cookiesSeparatorFound = true;
+          cookiesSeparatorFound = false;
           // pos is inside the next cookie, so back up and return it.
           pos = nextStart;
           cookiesStrings.push(cookiesString.slice(start, lastComma));
````

### cookie-es `src/set-cookie/split.ts:59` comparison (2e767ad4d65d)

Reviewer: the mutation does not change behavior. The mutated loop condition allows pos to reach cookiesString.length + 1, but the subsequent checks and control flow immediately reset pos or discard the result, making the behavior identical to the original.

````diff
diff --git a/src/set-cookie/split.ts b/src/set-cookie/split.ts
index 21a458f..aeadc5f 100644
--- a/src/set-cookie/split.ts
+++ b/src/set-cookie/split.ts
@@ -56,7 +56,7 @@ export function splitSetCookieString(cookiesString: string | string[]): string[]
         skipWhitespace();
         nextStart = pos;
 
-        while (pos < cookiesString.length && notSpecialChar()) {
+        while (pos <= cookiesString.length && notSpecialChar()) {
           pos += 1;
         }
````

### cookie-es `src/set-cookie/parse.ts:77` comparison (301af77cedee)

Reviewer: the mutation does not change behavior. Since `attrEqIdx` is the index of an equals sign found before any semicolon (or `len`), it can never equal `endIdx`. Changing `>=` to `>` has no effect because equality is already impossible.

````diff
diff --git a/src/set-cookie/parse.ts b/src/set-cookie/parse.ts
index 670a3f3..27b2570 100644
--- a/src/set-cookie/parse.ts
+++ b/src/set-cookie/parse.ts
@@ -74,7 +74,7 @@ export function parseSetCookie(
         attrEqIdx = i;
       }
     }
-    if (attrEqIdx >= endIdx) attrEqIdx = -1;
+    if (attrEqIdx > endIdx) attrEqIdx = -1;
 
     const attr = attrEqIdx === -1 ? _trim(str, index, endIdx) : _trim(str, index, attrEqIdx);
     const val = attrEqIdx === -1 ? undefined : _trim(str, attrEqIdx + 1, endIdx);
````

### cookie-es `src/cookie/parse.ts:75` comparison (4117ca1a2d53)

Reviewer: the mutation does not change behavior. The mutated condition only causes an extra loop iteration when the index equals the string length, which immediately breaks out without modifying the output or calling any callbacks.

````diff
diff --git a/src/cookie/parse.ts b/src/cookie/parse.ts
index 71ab279..a291643 100644
--- a/src/cookie/parse.ts
+++ b/src/cookie/parse.ts
@@ -72,7 +72,7 @@ export function parse(str: string, options?: CookieParseOptions): Cookies | Mult
     }
 
     index = endIdx + 1;
-  } while (index < len);
+  } while (index <= len);
 
   return obj;
 }
````

### cookie-es `src/set-cookie/parse.ts:167` comparison (4b62e518257f)

Reviewer: the mutation does not change behavior. The mutation changes s < e to s <= e, but the character at index end is never a space or tab across all internal calls, so the behavior remains identical.

````diff
diff --git a/src/set-cookie/parse.ts b/src/set-cookie/parse.ts
index 670a3f3..434f533 100644
--- a/src/set-cookie/parse.ts
+++ b/src/set-cookie/parse.ts
@@ -164,7 +164,7 @@ function _trim(str: string, start: number, end: number): string {
   if (start === end) return "";
   let s = start;
   let e = end;
-  while (s < e && (str.charCodeAt(s) === 0x20 || str.charCodeAt(s) === 0x09)) s++;
+  while (s <= e && (str.charCodeAt(s) === 0x20 || str.charCodeAt(s) === 0x09)) s++;
   while (e > s && (str.charCodeAt(e - 1) === 0x20 || str.charCodeAt(e - 1) === 0x09)) e--;
   return str.slice(s, e);
 }
````

### cookie-es `src/set-cookie/parse.ts:167` boundary number (545ad2d8407f)

Reviewer: the mutation does not change behavior. The test correctly verifies that leading tabs are trimmed from cookie parts, which fails due to the mutation replacing tab (0x09) with newline (10) at the start of the string.

````diff
diff --git a/src/set-cookie/parse.ts b/src/set-cookie/parse.ts
index 670a3f3..0ca0a01 100644
--- a/src/set-cookie/parse.ts
+++ b/src/set-cookie/parse.ts
@@ -164,7 +164,7 @@ function _trim(str: string, start: number, end: number): string {
   if (start === end) return "";
   let s = start;
   let e = end;
-  while (s < e && (str.charCodeAt(s) === 0x20 || str.charCodeAt(s) === 0x09)) s++;
+  while (s < e && (str.charCodeAt(s) === 0x20 || str.charCodeAt(s) === 10)) s++;
   while (e > s && (str.charCodeAt(e - 1) === 0x20 || str.charCodeAt(e - 1) === 0x09)) e--;
   return str.slice(s, e);
 }
````

Last proposed test (not committed):

````diff
diff --git a/test/set-cookie-parser.test.ts b/test/set-cookie-parser.test.ts
index 91bd8b7..92abb11 100644
--- a/test/set-cookie-parser.test.ts
+++ b/test/set-cookie-parser.test.ts
@@ -95,6 +95,14 @@ describe("parseSetCookie", () => {
     });
   });
 
+  it("should trim tabs around names and values", () => {
+    expect(parseSetCookie("\tfoo\t=\tbar\t;\tPath\t=\t/foo\t")).toStrictEqual({
+      name: "foo",
+      value: "bar",
+      path: "/foo",
+    });
+  });
+
   it("should default unknown sameSite values to lax (RFC 6265bis)", () => {
     expect(parseSetCookie("foo=bar; SameSite=Invalid")).toStrictEqual({
       name: "foo",
````

### cookie-es `src/_utils.ts:19` boundary number (5e4dbf0ac5d6)

Reviewer: the mutation does not change behavior. The mutation affects a branch that is unreachable because the function is only used internally with 'max' set to the string length, ensuring 'index < max' is always true.

````diff
diff --git a/src/_utils.ts b/src/_utils.ts
index b632638..5d8cf95 100644
--- a/src/_utils.ts
+++ b/src/_utils.ts
@@ -16,7 +16,7 @@ export function endIndex(str: string, min: number, len: number) {
  */
 export function eqIndex(str: string, min: number, max: number) {
   const index = str.indexOf("=", min);
-  return index < max ? index : -1;
+  return index < max ? index : -2;
 }
 
 /**
````

### cookie-es `src/_utils.ts:19` comparison (6924ed42ba26)

Reviewer: the mutation does not change behavior. The mutation is equivalent in practice because index is always less than max at the only existing call site (where max is str.length and index is an index within the string), making the boundary case unreachable.

````diff
diff --git a/src/_utils.ts b/src/_utils.ts
index b632638..5094389 100644
--- a/src/_utils.ts
+++ b/src/_utils.ts
@@ -16,7 +16,7 @@ export function endIndex(str: string, min: number, len: number) {
  */
 export function eqIndex(str: string, min: number, max: number) {
   const index = str.indexOf("=", min);
-  return index < max ? index : -1;
+  return index <= max ? index : -1;
 }
 
 /**
````

### cookie-es `src/set-cookie/split.ts:34` comparison (6fa7562ccd0b)

Reviewer: the mutation does not change behavior. The mutated condition pos <= cookiesString.length when pos equals the length checks a trailing empty character, which does not match whitespace and leaves pos unchanged, behaving identically to pos < cookiesString.length.

````diff
diff --git a/src/set-cookie/split.ts b/src/set-cookie/split.ts
index 21a458f..0a18d0f 100644
--- a/src/set-cookie/split.ts
+++ b/src/set-cookie/split.ts
@@ -31,7 +31,7 @@ export function splitSetCookieString(cookiesString: string | string[]): string[]
   let cookiesSeparatorFound: boolean;
 
   const skipWhitespace = () => {
-    while (pos < cookiesString.length && /\s/.test(cookiesString.charAt(pos))) {
+    while (pos <= cookiesString.length && /\s/.test(cookiesString.charAt(pos))) {
       pos += 1;
     }
     return pos < cookiesString.length;
````

### cookie-es `src/cookie/serialize.ts:181` boundary number (732a53368c64)

Reviewer: the mutation does not change behavior. The mutation replaces a check for the first character being '_' with a duplicate check for the second character, but the subsequent prefix check ('__secure-' / '__host-') still requires the name to actually start with '__', rendering the difference unobservable.

````diff
diff --git a/src/cookie/serialize.ts b/src/cookie/serialize.ts
index db95430..a5f4ca1 100644
--- a/src/cookie/serialize.ts
+++ b/src/cookie/serialize.ts
@@ -178,7 +178,7 @@ export function serialize(
     // RFC 6265bis sec 4.1.3: __Secure- prefix requires Secure
     if (
       cookie.name.length > 9 &&
-      cookie.name.charCodeAt(0) === 95 /* _ */ &&
+      cookie.name.charCodeAt(1) === 95 /* _ */ &&
       cookie.name.charCodeAt(1) === 95 /* _ */
     ) {
       const nameLower = cookie.name.toLowerCase();
````

### cookie-es `src/set-cookie/split.ts:37` comparison (7c2600e5a468)

Reviewer: the mutation does not change behavior. The mutation changes a return value from false to true only when pos equals cookiesString.length, but this return value is either ignored or leads to an extra loop iteration that immediately terminates without changing any state or output.

````diff
diff --git a/src/set-cookie/split.ts b/src/set-cookie/split.ts
index 21a458f..f56d94a 100644
--- a/src/set-cookie/split.ts
+++ b/src/set-cookie/split.ts
@@ -34,7 +34,7 @@ export function splitSetCookieString(cookiesString: string | string[]): string[]
     while (pos < cookiesString.length && /\s/.test(cookiesString.charAt(pos))) {
       pos += 1;
     }
-    return pos < cookiesString.length;
+    return pos <= cookiesString.length;
   };
 
   const notSpecialChar = () => {
````

### cookie-es `src/set-cookie/split.ts:64` comparison (9f37f10b39c3)

Reviewer: the mutation does not change behavior. Since pos never exceeds cookiesString.length, changing < to <= when checking against cookiesString.length has no effect because charAt at the length index returns an empty string.

````diff
diff --git a/src/set-cookie/split.ts b/src/set-cookie/split.ts
index 21a458f..6ee6a46 100644
--- a/src/set-cookie/split.ts
+++ b/src/set-cookie/split.ts
@@ -61,7 +61,7 @@ export function splitSetCookieString(cookiesString: string | string[]): string[]
         }
 
         // currently special character
-        if (pos < cookiesString.length && cookiesString.charAt(pos) === "=") {
+        if (pos <= cookiesString.length && cookiesString.charAt(pos) === "=") {
           // we found cookies separator
           cookiesSeparatorFound = true;
           // pos is inside the next cookie, so back up and return it.
````

### cookie-es `src/set-cookie/parse.ts:67` comparison (a2ea449b8180)

Reviewer: the mutation does not change behavior. The extra iteration accesses the string at index `len`, which returns NaN, leaving the loop's output entirely unchanged.

````diff
diff --git a/src/set-cookie/parse.ts b/src/set-cookie/parse.ts
index 670a3f3..b8f771c 100644
--- a/src/set-cookie/parse.ts
+++ b/src/set-cookie/parse.ts
@@ -64,7 +64,7 @@ export function parseSetCookie(
     // Find next ; and = for this attribute
     let endIdx = len;
     let attrEqIdx = -1;
-    for (let i = index; i < len; i++) {
+    for (let i = index; i <= len; i++) {
       const c = str.charCodeAt(i);
       if (c === 0x3b /* ; */) {
         endIdx = i;
````

### cookie-es `src/set-cookie/parse.ts:168` comparison (a9b0726f1fce)

Reviewer: the mutation does not change behavior. The mutation changes a whitespace-trimming boundary condition from `e > s` to `e >= s`, but for all possible inputs supplied by the parser, both conditions result in the exact same sliced substring (empty string or correctly trimmed range).

````diff
diff --git a/src/set-cookie/parse.ts b/src/set-cookie/parse.ts
index 670a3f3..1a2af6a 100644
--- a/src/set-cookie/parse.ts
+++ b/src/set-cookie/parse.ts
@@ -165,7 +165,7 @@ function _trim(str: string, start: number, end: number): string {
   let s = start;
   let e = end;
   while (s < e && (str.charCodeAt(s) === 0x20 || str.charCodeAt(s) === 0x09)) s++;
-  while (e > s && (str.charCodeAt(e - 1) === 0x20 || str.charCodeAt(e - 1) === 0x09)) e--;
+  while (e >= s && (str.charCodeAt(e - 1) === 0x20 || str.charCodeAt(e - 1) === 0x09)) e--;
   return str.slice(s, e);
 }
````

### cookie-es `src/cookie/serialize.ts:194` boundary number (b0ea812b5e03)

Reviewer: the mutation does not change behavior. The mutation replaces a redundant check on the first character with a duplicate check on the second character, which is already enforced by the subsequent startsWith check. Thus, no caller can observe any difference in behavior or output.

````diff
diff --git a/src/cookie/serialize.ts b/src/cookie/serialize.ts
index db95430..be046eb 100644
--- a/src/cookie/serialize.ts
+++ b/src/cookie/serialize.ts
@@ -191,7 +191,7 @@ export function serialize(
   // RFC 6265bis sec 4.1.3.2: __Host- prefix validation
   if (
     cookie.name.length > 7 &&
-    cookie.name.charCodeAt(0) === 95 /* _ */ &&
+    cookie.name.charCodeAt(1) === 95 /* _ */ &&
     cookie.name.charCodeAt(1) === 95 /* _ */ &&
     cookie.name.toLowerCase().startsWith("__host-")
   ) {
````

### cookie-es `src/set-cookie/parse.ts:44` comparison (bfcdf95e7922)

Reviewer: the mutation does not change behavior. Since eqIdx can never equal _endIdx in the parsing loop, changing the condition from >= to > is functionally equivalent and cannot be observed by any input.

````diff
diff --git a/src/set-cookie/parse.ts b/src/set-cookie/parse.ts
index 670a3f3..2ff43b5 100644
--- a/src/set-cookie/parse.ts
+++ b/src/set-cookie/parse.ts
@@ -41,7 +41,7 @@ export function parseSetCookie(
       eqIdx = i;
     }
   }
-  if (eqIdx >= _endIdx) eqIdx = -1;
+  if (eqIdx > _endIdx) eqIdx = -1;
 
   const name = eqIdx === -1 ? "" : _trim(str, 0, eqIdx);
   if (name && name in _nullProto) return undefined;
````

### cookie-es `src/set-cookie/parse.ts:63` comparison (cd5490a25a1f)

Reviewer: the mutation does not change behavior. The mutated loop condition allows an extra pass when index equals len, but this pass performs no operations and affects no state, resulting in identical outputs for all inputs.

````diff
diff --git a/src/set-cookie/parse.ts b/src/set-cookie/parse.ts
index 670a3f3..8a9d1db 100644
--- a/src/set-cookie/parse.ts
+++ b/src/set-cookie/parse.ts
@@ -60,7 +60,7 @@ export function parseSetCookie(
   const setCookie: SetCookie = { name, value };
 
   let index = _endIdx + 1;
-  while (index < len) {
+  while (index <= len) {
     // Find next ; and = for this attribute
     let endIdx = len;
     let attrEqIdx = -1;
````

### cookie-es `src/set-cookie/parse.ts:49` boundary number (d784fc81fbb0)

Reviewer: the mutation does not change behavior. Since eqIdx is never -2 (it starts at -1 and becomes >= 0 upon finding '='), the condition eqIdx === -2 is identical in behavior to eqIdx === -1. Because -1 + 1 equals 0, both branches produce the exact same trim arguments when eqIdx is -1.

````diff
diff --git a/src/set-cookie/parse.ts b/src/set-cookie/parse.ts
index 670a3f3..943b80b 100644
--- a/src/set-cookie/parse.ts
+++ b/src/set-cookie/parse.ts
@@ -46,7 +46,7 @@ export function parseSetCookie(
   const name = eqIdx === -1 ? "" : _trim(str, 0, eqIdx);
   if (name && name in _nullProto) return undefined;
 
-  let value = eqIdx === -1 ? _trim(str, 0, _endIdx) : _trim(str, eqIdx + 1, _endIdx);
+  let value = eqIdx === -2 ? _trim(str, 0, _endIdx) : _trim(str, eqIdx + 1, _endIdx);
 
   if (!name && !value) return undefined;
````

### cookie-es `src/_utils.ts:36` comparison (daa2860a3fed)

Reviewer: the mutation does not change behavior. The mutation changes the loop condition from `end > start` to `end >= start`, but when `end === start` the character checked is whitespace and `end` decreases below `start`, resulting in an empty string slice which is identical to the original behavior.

````diff
diff --git a/src/_utils.ts b/src/_utils.ts
index b632638..605c0ac 100644
--- a/src/_utils.ts
+++ b/src/_utils.ts
@@ -33,7 +33,7 @@ export function valueSlice(str: string, min: number, max: number) {
     if (code !== 32 /*   */ && code !== 9 /* \t */) break;
   } while (++start < end);
 
-  while (end > start) {
+  while (end >= start) {
     // eslint-disable-next-line unicorn/prefer-code-point
     const code = str.charCodeAt(end - 1);
     if (code !== 32 /*   */ && code !== 9 /* \t */) break;
````

### cookie-es `src/cookie/parse.ts:46` comparison (db40452658dd)

Reviewer: the mutation does not change behavior. The mutated condition changes '>' to '>=', but eqIdx can never equal endIdx for any input string, making the mutation behaviorally equivalent to the original code.

````diff
diff --git a/src/cookie/parse.ts b/src/cookie/parse.ts
index 71ab279..9556dc4 100644
--- a/src/cookie/parse.ts
+++ b/src/cookie/parse.ts
@@ -43,7 +43,7 @@ export function parse(str: string, options?: CookieParseOptions): Cookies | Mult
 
     const endIdx = endIndex(str, index, len);
 
-    if (eqIdx > endIdx) {
+    if (eqIdx >= endIdx) {
       // backtrack on prior semicolon
       index = str.lastIndexOf(";", eqIdx - 1) + 1;
       continue;
````

### cookie-es `src/set-cookie/parse.ts:77` boundary number (e945247764c3)

Reviewer: the mutation does not change behavior. The condition attrEqIdx >= endIdx is unreachable because the loop stops at the first semicolon and cannot record an equals sign past it, making the change from -1 to -2 completely unobservable.

````diff
diff --git a/src/set-cookie/parse.ts b/src/set-cookie/parse.ts
index 670a3f3..ffafb57 100644
--- a/src/set-cookie/parse.ts
+++ b/src/set-cookie/parse.ts
@@ -74,7 +74,7 @@ export function parseSetCookie(
         attrEqIdx = i;
       }
     }
-    if (attrEqIdx >= endIdx) attrEqIdx = -1;
+    if (attrEqIdx >= endIdx) attrEqIdx = -2;
 
     const attr = attrEqIdx === -1 ? _trim(str, index, endIdx) : _trim(str, index, attrEqIdx);
     const val = attrEqIdx === -1 ? undefined : _trim(str, attrEqIdx + 1, endIdx);
````

### cookie-es `src/set-cookie/split.ts:47` boolean (f413662fae6e)

Reviewer: the mutation does not change behavior. The initial value of cookiesSeparatorFound does not affect execution because the subsequent loop always terminates with pos >= cookiesString.length, making the flag's initial state irrelevant.

````diff
diff --git a/src/set-cookie/split.ts b/src/set-cookie/split.ts
index 21a458f..765f02a 100644
--- a/src/set-cookie/split.ts
+++ b/src/set-cookie/split.ts
@@ -44,7 +44,7 @@ export function splitSetCookieString(cookiesString: string | string[]): string[]
 
   while (pos < cookiesString.length) {
     start = pos;
-    cookiesSeparatorFound = false;
+    cookiesSeparatorFound = true;
 
     while (skipWhitespace()) {
       ch = cookiesString.charAt(pos);
````

### cookie-es `src/_utils.ts:34` comparison (f6cc2a7f96ae)

Reviewer: the mutation does not change behavior. The mutation only affects fully whitespace-trimmed slices, but the subsequent checks and slice ensure the result remains an empty string identically in all practical cases.

````diff
diff --git a/src/_utils.ts b/src/_utils.ts
index b632638..2085c19 100644
--- a/src/_utils.ts
+++ b/src/_utils.ts
@@ -31,7 +31,7 @@ export function valueSlice(str: string, min: number, max: number) {
     // eslint-disable-next-line unicorn/prefer-code-point
     const code = str.charCodeAt(start);
     if (code !== 32 /*   */ && code !== 9 /* \t */) break;
-  } while (++start < end);
+  } while (++start <= end);
 
   while (end > start) {
     // eslint-disable-next-line unicorn/prefer-code-point
````

### h3 `src/adapters.ts:155` boundary number (22e76793169f)

Reviewer: the mutation does not change behavior. The void operator evaluates its operand and always returns undefined, making void 0 and void 1 functionally identical.

````diff
diff --git a/src/adapters.ts b/src/adapters.ts
index 3bd596c..afea4d9 100644
--- a/src/adapters.ts
+++ b/src/adapters.ts
@@ -152,7 +152,7 @@ function callNodeHandler(
             if (error) {
               reject(new HTTPError({ cause: error, unhandled: true }));
             } else {
-              resolve(void 0);
+              resolve(void 1);
             }
           }),
         ).catch((error) => reject(new HTTPError({ cause: error, unhandled: true })));
````

### h3 `src/_entries/deno.ts:13` removed call (354ea388459e)

Reviewer: the mutation does not change behavior. No test was provided to catch the mutation, and the test suite encountered an unhandled address-in-use error instead.

````diff
diff --git a/src/_entries/deno.ts b/src/_entries/deno.ts
index 659b09d..b7e349a 100644
--- a/src/_entries/deno.ts
+++ b/src/_entries/deno.ts
@@ -10,6 +10,6 @@ export * from "../index.ts";
  * Serve the H3 app.
  */
 export function serve(app: H3, options?: Omit<ServerOptions, "fetch">): Server {
-  freezeApp(app);
+  ;
   return srvxServe({ fetch: app.fetch, ...options });
 }
````

Last proposed test (not committed):

````diff
diff --git a/test/unit/deno-entry.test.ts b/test/unit/deno-entry.test.ts
new file mode 100644
index 0000000..b66a2ad
--- /dev/null
+++ b/test/unit/deno-entry.test.ts
@@ -0,0 +1,18 @@
+import { describe, expect, it } from "vitest";
+import { H3, serve } from "../../src/_entries/deno.ts";
+
+describe("deno entry", () => {
+  it("serve() freezes the app", async () => {
+    const app = new H3().get("/", () => "ok");
+
+    // `manual` skips `Deno.serve`, so no port is opened and this runs in Node.js
+    serve(app, { manual: true, gracefulShutdown: false });
+
+    expect(() => app.get("/late", () => "late")).toThrow(
+      "Cannot add routes after the server init.",
+    );
+
+    const res = await app.request("/");
+    expect(await res.text()).toBe("ok");
+  });
+});
````

### h3 `src/_entries/cloudflare.ts:14` removed call (5d9ad5dabd41)

Reviewer: the mutation does not change behavior. No test was provided to catch the mutation, and the failing tests shown are unrelated test failures in the suite.

````diff
diff --git a/src/_entries/cloudflare.ts b/src/_entries/cloudflare.ts
index 5722c5e..9e74fb3 100644
--- a/src/_entries/cloudflare.ts
+++ b/src/_entries/cloudflare.ts
@@ -11,6 +11,6 @@ export * from "../index.ts";
  */
 // eslint-disable-next-line @typescript-eslint/no-explicit-any
 export function serve(app: H3, options?: Omit<ServerOptions, "fetch">): Server<any> {
-  freezeApp(app);
+  ;
   return srvxServe({ fetch: app.fetch, ...options });
 }
````

Last proposed test (not committed):

````diff
diff --git a/test/unit/cloudflare-entry.test.ts b/test/unit/cloudflare-entry.test.ts
new file mode 100644
index 0000000..b54ce30
--- /dev/null
+++ b/test/unit/cloudflare-entry.test.ts
@@ -0,0 +1,19 @@
+import { describe, expect, it } from "vitest";
+import { H3, serve } from "../../src/_entries/cloudflare.ts";
+
+describe("cloudflare entry", () => {
+  it("serve() freezes the app", async () => {
+    const app = new H3().get("/", () => "ok");
+
+    // `manual` avoids registering a global `fetch` listener, so this also runs in Node.js
+    serve(app, { manual: true });
+
+    expect(() => app.get("/late", () => "late")).toThrow(
+      "Cannot add routes after the server init.",
+    );
+    expect(Object.isFrozen(app.config)).toBe(true);
+
+    const res = await app.request("/");
+    expect(await res.text()).toBe("ok");
+  });
+});
````

### h3 `src/adapters.ts:162` boolean (8e9db80bc8a6)

Reviewer: the mutation does not change behavior. No test was provided to review; the provided test failure is an unrelated timeout in an existing test suite.

````diff
diff --git a/src/adapters.ts b/src/adapters.ts
index 3bd596c..1d2edb2 100644
--- a/src/adapters.ts
+++ b/src/adapters.ts
@@ -159,7 +159,7 @@ function callNodeHandler(
       } else {
         return Promise.resolve((handler as NodeHandler)(req, res))
           .then(() => resolve(kHandled))
-          .catch((error) => reject(new HTTPError({ cause: error, unhandled: true })));
+          .catch((error) => reject(new HTTPError({ cause: error, unhandled: false })));
       }
     } catch (error: unknown) {
       reject(new HTTPError({ cause: error, unhandled: true }));
````

Last proposed test (not committed):

````diff
diff --git a/test/app.test.ts b/test/app.test.ts
index 9fcf6f2..926517b 100644
--- a/test/app.test.ts
+++ b/test/app.test.ts
@@ -695,6 +695,28 @@ describeMatrix("app", (t, { it, expect, describe }) => {
     },
   );
 
+  it.skipIf(t.target !== "node")(
+    "fromNodeHandler handler (without next) hides the message of an async rejection",
+    async () => {
+      const spy = vi.spyOn(console, "error").mockImplementation(() => {});
+      t.app.use(
+        fromNodeHandler(async (_req, _res) => {
+          throw new Error("Sensitive details");
+        }),
+      );
+
+      const res = await t.fetch("/");
+      const errors = t.errors;
+      t.errors = [];
+      spy.mockRestore();
+
+      expect(res.status).toBe(500);
+      expect(await res.json()).toMatchObject({ unhandled: true, message: "HTTPError" });
+      expect(errors).toHaveLength(1);
+      expect(errors[0].unhandled).toBe(true);
+    },
+  );
+
   it.skipIf(t.target !== "node")(
     "fromNodeHandler + piping into an already destroyed response releases the source unread",
     async () => {
````

### ufo `src/utils.ts:467` logical (1e4db1bd273f)

Reviewer: the mutation does not change behavior. Falsy segments are already filtered out before the loop, and the segment '/' has its empty splits handled inside the inner loop, making the guard condition completely redundant.

````diff
diff --git a/src/utils.ts b/src/utils.ts
index ea98aba..90fd968 100644
--- a/src/utils.ts
+++ b/src/utils.ts
@@ -464,7 +464,7 @@ export function joinRelativeURL(..._input: string[]): string {
   let segmentsDepth = 0;
 
   for (const i of input) {
-    if (!i || i === "/") {
+    if (!i && i === "/") {
       continue;
     }
     for (const [sindex, s] of i.split(JOIN_SEGMENT_SPLIT_RE).entries()) {
````

### ufo `src/query.ts:58` comparison (37bc14ced035)

Reviewer: the mutation does not change behavior. The regex always returns an array of length 0 or 3, so checking `< 2` or `<= 2` produces identical behavior for all inputs.

````diff
diff --git a/src/query.ts b/src/query.ts
index 6fbcaaa..4b50579 100644
--- a/src/query.ts
+++ b/src/query.ts
@@ -55,7 +55,7 @@ export function parseQuery<T extends ParsedQuery = ParsedQuery>(
   }
   for (const parameter of parametersString.split("&")) {
     const s = parameter.match(/([^=]+)=?(.*)/) || [];
-    if (s.length < 2) {
+    if (s.length <= 2) {
       continue;
     }
     const key = decodeQueryKey(s[1]);
````

### ufo `src/parse.ts:113` empty string (47bdb8f0beed)

Reviewer: the mutation does not change behavior. The default value 'testimony' for pathname is never used because the regex match always captures a string (at least an empty string) and destructuring defaults only apply to undefined.

````diff
diff --git a/src/parse.ts b/src/parse.ts
index b2a2e7e..eda8ad4 100644
--- a/src/parse.ts
+++ b/src/parse.ts
@@ -110,7 +110,7 @@ export function parseURL(input = "", defaultProto?: string): ParsedURL {
  * @returns An object with three properties: `pathname`, `search`, and `hash`.
  */
 export function parsePath(input = ""): ParsedPath {
-  const [pathname = "", search = "", hash = ""] = (
+  const [pathname = "testimony", search = "", hash = ""] = (
     input.match(/([^#?]*)(\?[^#]*)?(#.*)?/) || []
   ).splice(1);
````

### ufo `src/parse.ts:88` boundary number (54fd06b0270e)

Reviewer: the mutation does not change behavior. Since the regex requires at least one character before the @ symbol, auth.length is always at least 2, making Math.max(0, ...) and Math.max(1, ...) functionally identical.

````diff
diff --git a/src/parse.ts b/src/parse.ts
index b2a2e7e..52818f8 100644
--- a/src/parse.ts
+++ b/src/parse.ts
@@ -85,7 +85,7 @@ export function parseURL(input = "", defaultProto?: string): ParsedURL {
 
   return {
     protocol: protocol.toLowerCase(),
-    auth: auth ? auth.slice(0, Math.max(0, auth.length - 1)) : "",
+    auth: auth ? auth.slice(0, Math.max(1, auth.length - 1)) : "",
     host,
     pathname,
     search,
````

### ufo `src/utils.ts:220` empty string (6c913204b6c6)

Reviewer: the mutation does not change behavior. The default value change from "" to "testimony" does not alter behavior because neither string starts with a slash, and callers always provide their own arguments or pass undefined which yields the same boolean result.

````diff
diff --git a/src/utils.ts b/src/utils.ts
index ea98aba..98369c1 100644
--- a/src/utils.ts
+++ b/src/utils.ts
@@ -217,7 +217,7 @@ export function withTrailingSlash(
  *
  * @group utils
  */
-export function hasLeadingSlash(input = ""): boolean {
+export function hasLeadingSlash(input = "testimony"): boolean {
   return input.startsWith("/");
 }
````

### ufo `src/utils.ts:128` empty string (6f3edc384c27)

Reviewer: the mutation does not change behavior. Both the original default value "" and the mutated default value "testimony" result in false for trailing slash checks, and callers always provide their own input.

````diff
diff --git a/src/utils.ts b/src/utils.ts
index ea98aba..32b4c0a 100644
--- a/src/utils.ts
+++ b/src/utils.ts
@@ -125,7 +125,7 @@ export function isScriptProtocol(protocol?: string) {
  * @group utils
  */
 export function hasTrailingSlash(
-  input = "",
+  input = "testimony",
   respectQueryAndFragment?: boolean,
 ): boolean {
   if (!respectQueryAndFragment) {
````

### ufo `src/parse.ts:78` empty string (95a3ab017427)

Reviewer: the mutation does not change behavior. The default value 'testimony' is unreachable because the regex matches any string including empty strings, making group 1 always capture an empty string rather than being undefined.

````diff
diff --git a/src/parse.ts b/src/parse.ts
index b2a2e7e..9866d8d 100644
--- a/src/parse.ts
+++ b/src/parse.ts
@@ -75,7 +75,7 @@ export function parseURL(input = "", defaultProto?: string): ParsedURL {
       .match(/^[\s\0]*([\w+.-]{2,}:)?\/\/([^/@]+@)?(.*)/) || [];
 
   // eslint-disable-next-line prefer-const
-  let [, host = "", path = ""] = hostAndPath.match(/([^#/?]*)(.*)?/) || [];
+  let [, host = "testimony", path = ""] = hostAndPath.match(/([^#/?]*)(.*)?/) || [];
 
   if (protocol === "file:") {
     path = path.replace(/\/(?=[A-Za-z]:)/, "");
````

### ufo `src/parse.ts:56` empty string (a54e0896e6bd)

Reviewer: the mutation does not change behavior. The default value 'testimony' is unreachable because the regex capture group always matches an empty string rather than undefined when no path follows a special protocol.

````diff
diff --git a/src/parse.ts b/src/parse.ts
index b2a2e7e..fa2d474 100644
--- a/src/parse.ts
+++ b/src/parse.ts
@@ -53,7 +53,7 @@ export function parseURL(input = "", defaultProto?: string): ParsedURL {
     /^[\s\0]*(blob:|data:|javascript:|vbscript:)(.*)/i,
   );
   if (_specialProtoMatch) {
-    const [, _proto, _pathname = ""] = _specialProtoMatch;
+    const [, _proto, _pathname = "testimony"] = _specialProtoMatch;
     return {
       protocol: _proto.toLowerCase(),
       pathname: _pathname,
````

### ufo `src/url.ts:109` empty string (b57efbc898ef)

Reviewer: the mutation does not change behavior. The mutated branch in `originWithAuth` is only used when `this.protocol` is present, but `href` only returns `originWithAuth` when `this.hasProtocol && this.isAbsolute` is true (where `hasProtocol` requires a non-empty protocol). Therefore, the fallback string 'testimony' is always discarded and cannot be observed through the public API.

````diff
diff --git a/src/url.ts b/src/url.ts
index 2cf9ffd..dfa84cc 100644
--- a/src/url.ts
+++ b/src/url.ts
@@ -106,7 +106,7 @@ export class $URL implements URL {
   get href(): string {
     const auth = this.encodedAuth;
     const originWithAuth =
-      (this.protocol ? this.protocol + "//" : "") +
+      (this.protocol ? this.protocol + "//" : "testimony") +
       (auth ? auth + "@" : "") +
       encodeHost(this.host);
     return this.hasProtocol && this.isAbsolute
````

### ufo `src/parse.ts:221` empty string (dede2602d64f)

Reviewer: the mutation does not change behavior. Both the original default value of an empty string and the mutated default value of "testimony" result in a pathname that fails to match the filename regexes, leading to identical undefined return values for default calls.

````diff
diff --git a/src/parse.ts b/src/parse.ts
index b2a2e7e..338ce5a 100644
--- a/src/parse.ts
+++ b/src/parse.ts
@@ -218,7 +218,7 @@ const FILENAME_REGEX = /\/([^/]+)$/;
  * @param [opts]  - Options to use while parsing
  */
 export function parseFilename(
-  input = "",
+  input = "testimony",
   opts?: { strict?: boolean },
 ): string | undefined {
   const { pathname } = parseURL(input);
````

### ufo `src/query.ts:58` boundary number (f6b384a7edf0)

Reviewer: the mutation does not change behavior. The regex always returns an array of length 3 when there is a match (due to two capturing groups), so changing the check from length < 2 to length < 3 produces identical behavior.

````diff
diff --git a/src/query.ts b/src/query.ts
index 6fbcaaa..999ff5d 100644
--- a/src/query.ts
+++ b/src/query.ts
@@ -55,7 +55,7 @@ export function parseQuery<T extends ParsedQuery = ParsedQuery>(
   }
   for (const parameter of parametersString.split("&")) {
     const s = parameter.match(/([^=]+)=?(.*)/) || [];
-    if (s.length < 2) {
+    if (s.length < 3) {
       continue;
     }
     const key = decodeQueryKey(s[1]);
````

