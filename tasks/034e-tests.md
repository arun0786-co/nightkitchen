# 034e tests for cards 034a and 034b

Tests for the stray edit check and the missing verdict.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else. Do not commit.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- test/verify.test.ts
- test/night.test.ts

### edit 1: test/verify.test.ts
find:
```ts
import { describe, expect, it } from "vitest";
import { judgeDiff, newFailures, parseNumstat, parsePytestFailures, touchesLine } from "../src/verify.ts";

describe("touchesLine", () => {
```
replace:
```ts
import { describe, expect, it } from "vitest";
import { judgeDiff, newFailures, parseNumstat, parsePytestFailures, strayEdit, touchesLine } from "../src/verify.ts";

describe("strayEdit", () => {
  const head = "--- a/x.py\n+++ b/x.py\n@@ -65 +65 @@\n";

  it("catches a number the change brought in", () => {
    expect(strayEdit(`${head}-print(f"{x:.1f} ms")\n+    print(f"{x:.2f} ms")\n`, "python:S9152")).toBe("the fix introduces the number .2f");
  });

  it("catches a lost final newline", () => {
    expect(strayEdit(`${head}-a\n+b\n\\ No newline at end of file\n`, "docker:S6500")).toBe("the file lost its final newline");
  });

  it("allows a dropped number, digits inside names and pins", () => {
    expect(strayEdit(`${head}-y = list(x)[0]\n+y2 = next(iter(x))\n`, "python:S8519")).toBe("");
    expect(strayEdit(`${head}-uses: a/b@v3\n+uses: a/b@25dd0e # v3\n`, "githubactions:S7637")).toBe("");
  });
});

describe("touchesLine", () => {
```

### edit 2: test/night.test.ts
find:
```ts
    ledger,
    gate: async () => w.gate,
    model: functionModel({ id: "reviewer-model", respond: () => "Replaces list(x)[0] with next(iter(x))." }),
    stateDir: join(root, "state"),
    workRoot: join(root, "work"),
```
replace:
```ts
    ledger,
    gate: async () => w.gate,
    model: functionModel({ id: "reviewer-model", respond: () => "OK: Replaces list(x)[0] with next(iter(x))." }),
    stateDir: join(root, "state"),
    workRoot: join(root, "work"),
```

### edit 3: test/night.test.ts
find:
```ts
    expect(await fix?.execute({ key: issue.key, note: "" }, {} as never)).toBe("fixed");
    expect(calls.filter((c) => c.cmd === "tirion")).toHaveLength(1);
  });

```
replace:
```ts
    expect(await fix?.execute({ key: issue.key, note: "" }, {} as never)).toBe("fixed");
    expect(calls.filter((c) => c.cmd === "tirion")).toHaveLength(1);
  });

  it("rejects before any pr when the reviewer gives no verdict", async () => {
    const { d, calls } = setup();
    d.model = functionModel({ id: "reviewer-model", respond: () => "Looks good to me." });
    expect((await runIssue(d, issue)).rejected).toBe("the reviewer gave no verdict");
    expect(count(calls, "gh", "create")).toBe(0);
  });

```

acceptance:
- npx tsc --noEmit
