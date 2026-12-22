# 034d say what the report cannot know

The report said nothing went wrong on a night with a flawed merge, and listed only three merges to check.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else. Do not commit.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/report.ts

### edit 1: src/report.ts
find:
```ts
    if (e.kind === "failed") wrong.push(`Attempt ${str(e.detail.attempt)} on ${where(e.issueKey)} failed: ${str(e.detail.error)}.`);
  }
  if (wrong.length === 0) wrong.push("Nothing.");
  for (const w of wrong) lines.push(`- ${w}`);

```
replace:
```ts
    if (e.kind === "failed") wrong.push(`Attempt ${str(e.detail.attempt)} on ${where(e.issueKey)} failed: ${str(e.detail.error)}.`);
  }
  if (wrong.length === 0) wrong.push("Nothing the crew noticed. Its checks can miss things.");
  for (const w of wrong) lines.push(`- ${w}`);

```

### edit 2: src/report.ts
find:
```ts
    .map((e) => ({ pr: Number(e.detail.pr), d: verified.get(e.issueKey) }))
    .filter((x) => Number(x.d?.added) + Number(x.d?.removed) > 2)
    .sort((a, b) => Number(b.d?.added) + Number(b.d?.removed) - Number(a.d?.added) - Number(a.d?.removed))
    .slice(0, 3);
  if (big.length > 0) {
    lines.push("", "## check these first", "", "The crew's checks can be wrong. These merged PRs changed more than two lines:", "");
```
replace:
```ts
    .map((e) => ({ pr: Number(e.detail.pr), d: verified.get(e.issueKey) }))
    .filter((x) => Number(x.d?.added) + Number(x.d?.removed) > 2)
    .sort((a, b) => Number(b.d?.added) + Number(b.d?.removed) - Number(a.d?.added) - Number(a.d?.removed));
  if (big.length > 0) {
    lines.push("", "## check these first", "", "The crew's checks can be wrong. These merged PRs changed more than two lines:", "");
```

acceptance:
- npx tsc --noEmit
