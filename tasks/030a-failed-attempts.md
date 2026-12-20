# 030a failed attempts in the ledger, report dated in IST

On night 2 three yarl workflows failed once and merged on the next attempt. The crew log has these,
but the ledger did not, so the morning report said "Nothing" under what went wrong. The crew now
writes a `failed` event (attempt number and error) for each failed attempt, and the report lists
them. The report title also used the UTC date, so a fork that ran after midnight IST was dated the
day before; it now uses the IST date like the rest of the report.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/ledger.ts
- src/loop.ts
- src/report.ts

### edit 1: src/ledger.ts
find:
```ts
  | "merged"
  | "rejected";

```
replace:
```ts
  | "merged"
  | "rejected"
  | "failed";

```

### edit 2: src/loop.ts
find:
```ts
      failures.set(issue.key, n);
      o.log(`${issue.key}: attempt ${n} failed: ${String(err)}`);
```
replace:
```ts
      failures.set(issue.key, n);
      o.ledger.append("failed", issue.key, { attempt: n, error: String(err).slice(0, 200) });
      o.log(`${issue.key}: attempt ${n} failed: ${String(err)}`);
```

### edit 3: src/report.ts
find:
```ts
  const lines = [
    `# nightkitchen morning report, ${first.slice(0, 10)}`,
    "",
```
replace:
```ts
  const lines = [
    `# nightkitchen morning report, ${ist(first).slice(0, 10)}`,
    "",
```

### edit 4: src/report.ts
find:
```ts
  for (const [m, n] of failed) wrong.push(`Tirion with ${m} failed ${n} times; each time the issue was retried later.`);
  if (wrong.length === 0) wrong.push("Nothing.");
```
replace:
```ts
  for (const [m, n] of failed) wrong.push(`Tirion with ${m} failed ${n} times; each time the issue was retried later.`);
  for (const e of events) {
    if (e.kind === "failed") wrong.push(`Attempt ${str(e.detail.attempt)} on ${where(e.issueKey)} failed: ${str(e.detail.error)}.`);
  }
  if (wrong.length === 0) wrong.push("Nothing.");
```

