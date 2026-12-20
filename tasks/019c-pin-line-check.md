# 019c check the fix is on the flagged line, part c

Part c of card 019 (tasks/019-pin-line-check.md has the reasons).

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- test/fixer.test.ts
- test/verify.test.ts

### edit 1: test/fixer.test.ts
find:
```ts
    for (const rule of ALLOWED_RULES) expect(playbook(issue(rule), { actionSha: "b".repeat(40) }).length).toBeGreaterThan(20);
```
replace:
```ts
    for (const rule of ALLOWED_RULES) expect(playbook(issue(rule), { pin: { action: "a/b", ref: "v1", sha: "b".repeat(40) } }).length).toBeGreaterThan(20);
```

### edit 2: test/fixer.test.ts
find:
```ts
    expect(playbook(issue("githubactions:S7637"), { actionSha: "c".repeat(40) })).toContain("c".repeat(40));
```
replace:
```ts
    const text = playbook(issue("githubactions:S7637", 21), { pin: { action: "mislav/bump-homebrew-formula-action", ref: "v2", sha: "c".repeat(40) } });
    expect(text).toBe(`On the \`uses:\` line for \`mislav/bump-homebrew-formula-action\` at line 21, replace \`@v2\` with \`@${"c".repeat(40)} # v2\`. Leave every other \`uses:\` line as it is.`);
    expect(text).not.toContain("actions/checkout");
```

### edit 3: test/verify.test.ts
find:
```ts
import { judgeDiff, newFailures, parseNumstat, parsePytestFailures } from "../src/verify.ts";
```
replace:
```ts
import { judgeDiff, newFailures, parseNumstat, parsePytestFailures, touchesLine } from "../src/verify.ts";

describe("touchesLine", () => {
  const diff = "diff --git a/x b/x\n@@ -15 +15 @@ jobs:\n-a\n+b\n@@ -40,3 +40,4 @@\n@@ -60,0 +62,2 @@\n";

  it("finds a changed single line", () => {
    expect(touchesLine(diff, 15)).toBe(true);
  });

  it("finds a line inside a changed range", () => {
    expect(touchesLine(diff, 42)).toBe(true);
    expect(touchesLine(diff, 43)).toBe(false);
  });

  it("counts an insertion after the line", () => {
    expect(touchesLine(diff, 60)).toBe(true);
  });

  it("misses a line the diff does not change", () => {
    expect(touchesLine(diff, 21)).toBe(false);
  });
});
```

## do not
- do not change any other file.
- do not write a whole file.
- do not run git.

## acceptance
- the files above contain the replace blocks exactly; other files may not typecheck until card 019d is done, that is expected.
