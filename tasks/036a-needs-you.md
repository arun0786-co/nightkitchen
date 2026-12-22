# 036a list only the bigger changes

Fixes for python:S9000 change three lines each, so a limit of two would put most of the night under
"needs you". The limit is now four. The table on the night page also counts fixes sent back.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else. Do not commit.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/report.ts
- src/summary.ts

### edit 1: src/report.ts
find:
```ts
  const big = merged
    .map((e) => ({ pr: Number(e.detail.pr), d: verified.get(e.issueKey) }))
    .filter((x) => Number(x.d?.added) + Number(x.d?.removed) > 2)
    .sort((a, b) => Number(b.d?.added) + Number(b.d?.removed) - Number(a.d?.added) - Number(a.d?.removed));
  if (big.length > 0) {
    lines.push("", "## check these first", "", "The crew's checks can be wrong. These merged PRs changed more than two lines:", "");
    for (const x of big) lines.push(`- [PR #${x.pr}](${prUrl(x.pr)}): +${str(x.d?.added)} -${str(x.d?.removed)}`);
  }
```
replace:
```ts
  const big = merged
    .map((e) => ({ pr: Number(e.detail.pr), d: verified.get(e.issueKey) }))
    .filter((x) => Number(x.d?.added) + Number(x.d?.removed) > 4)
    .sort((a, b) => Number(b.d?.added) + Number(b.d?.removed) - Number(a.d?.added) - Number(a.d?.removed));
  if (big.length > 0) {
    lines.push("", "## check these first", "", "The crew's checks can be wrong. These merged PRs changed more than four lines:", "");
    for (const x of big) lines.push(`- [PR #${x.pr}](${prUrl(x.pr)}): +${str(x.d?.added)} -${str(x.d?.removed)}`);
  }
```

### edit 2: src/summary.ts
find:
```ts
  const rejected = f.events.filter((e) => e.kind === "rejected").map((e) => `- ${at(e)} was rejected (${String(e.detail.reason)}).`);
  const big = f.events
    .filter((e) => e.kind === "merged" && (size.get(e.issueKey) ?? 0) > 2)
    .map((e) => `- ${at(e)} changed ${size.get(e.issueKey)} lines: read [PR #${String(e.detail.pr)}](https://github.com/${f.slug}/pull/${String(e.detail.pr)}).`);
  return [...rejected, ...big];
```
replace:
```ts
  const rejected = f.events.filter((e) => e.kind === "rejected").map((e) => `- ${at(e)} was rejected (${String(e.detail.reason)}).`);
  const big = f.events
    .filter((e) => e.kind === "merged" && (size.get(e.issueKey) ?? 0) > 4)
    .map((e) => `- ${at(e)} changed ${size.get(e.issueKey)} lines: read [PR #${String(e.detail.pr)}](https://github.com/${f.slug}/pull/${String(e.detail.pr)}).`);
  return [...rejected, ...big];
```

### edit 3: src/summary.ts
find:
```ts
  const rows = worked.map((f) => {
    const n = (kind: LedgerEvent["kind"]) => count(f.events, kind);
    return `| [${f.name}](${f.name}/morning-report.md) | ${n("merged")} | ${n("rejected")} | ${n("failed")} | ${n("boot")} |`;
  });
  const todo = worked.flatMap(needsYou);
```
replace:
```ts
  const rows = worked.map((f) => {
    const n = (kind: LedgerEvent["kind"]) => count(f.events, kind);
    return `| [${f.name}](${f.name}/morning-report.md) | ${n("merged")} | ${n("sent_back")} | ${n("rejected")} | ${n("failed")} | ${n("boot")} |`;
  });
  const todo = worked.flatMap(needsYou);
```

### edit 4: src/summary.ts
find:
```ts
    "## needs you",
    "",
    ...(todo.length > 0 ? todo : ["Nothing was rejected and no merge changed more than two lines. Spot-check a few anyway: the checks have been wrong before."]),
    "",
    "## by fork",
    "",
    "| fork | merged | rejected | failed attempts | crew starts |",
    "|---|---|---|---|---|",
    ...rows,
    ""
```
replace:
```ts
    "## needs you",
    "",
    ...(todo.length > 0 ? todo : ["Nothing was rejected and no merge changed more than four lines. Spot-check a few anyway: the checks have been wrong before."]),
    "",
    "## by fork",
    "",
    "| fork | merged | sent back to Tirion | rejected | failed attempts | crew starts |",
    "|---|---|---|---|---|---|",
    ...rows,
    ""
```

acceptance:
- npx tsc --noEmit
