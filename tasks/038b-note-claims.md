# 038b test the check from 038a

A note that says green or gate is turned down.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else. Do not commit.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- test/editor.test.ts

### edit 1: test/editor.test.ts
find:
```ts
  it("turns down unknown, missing and repeated facts and markup", () => {
```
replace:
```ts
  it("turns down claims about SonarQube that the facts do not cover", () => {
    expect(noteProblem(`${good} SonarQube is green.`, facts)).toBe('it says "green", and the facts do not cover that');
    expect(noteProblem(`${good} The gate passed.`, facts)).toContain('it says "gate"');
  });

  it("turns down unknown, missing and repeated facts and markup", () => {
```

acceptance:
- npx tsc --noEmit
- npx vitest run test/editor.test.ts
