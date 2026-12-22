# 034c count failed attempts across restarts

The limit of three failed attempts was kept in memory, so a crash reset it. It now starts from the ledger.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else. Do not commit.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/loop.ts

### edit 1: src/loop.ts
find:
```ts
  const maxFailures = o.maxFailures ?? 3;
  const failures = new Map<string, number>();
  const pause = (ms: number) => o.sleep(Math.min(ms, Math.max(0, o.until.getTime() - o.now().getTime())));
  let merged = 0;
```
replace:
```ts
  const maxFailures = o.maxFailures ?? 3;
  const failures = new Map<string, number>();
  // count attempts that failed before a restart too, so a crash does not reset the limit
  for (const e of o.ledger.read()) if (e.kind === "failed") failures.set(e.issueKey, (failures.get(e.issueKey) ?? 0) + 1);
  const pause = (ms: number) => o.sleep(Math.min(ms, Math.max(0, o.until.getTime() - o.now().getTime())));
  let merged = 0;
```

acceptance:
- npx tsc --noEmit
