# 030b tests for card 030a

The give-up test also checks the three `failed` events. A new report test checks that a failed
attempt is listed and that a night starting after midnight IST gets the IST date.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- test/loop.test.ts
- test/report.test.ts

### edit 1: test/loop.test.ts
find:
```ts
    expect(ledger.read().at(-1)?.detail).toEqual({ reason: "gave up after 3 failed attempts" });
  });
```
replace:
```ts
    expect(ledger.read().at(-1)?.detail).toEqual({ reason: "gave up after 3 failed attempts" });
    expect(ledger.read().filter((e) => e.kind === "failed").map((e) => e.detail)).toEqual([1, 2, 3].map((attempt) => ({ attempt, error: "Error: model 503" })));
  });
```

### edit 2: test/report.test.ts
find:
```ts

  it("says nothing went wrong on a clean night", () => {
```
replace:
```ts

  it("lists failed attempts and dates the report in IST", () => {
    const events = [
      ev("2026-12-20T19:00:00.000Z", "picked", "A", { rule: "python:S9152", file: "a.py", line: 9 }),
      ev("2026-12-20T19:05:00.000Z", "failed", "A", { attempt: 1, error: "Error: workflow failed for A" }),
      ev("2026-12-20T19:10:00.000Z", "merged", "A", { pr: 3 })
    ];
    const r = morningReport(events, url);
    expect(r).toContain("# nightkitchen morning report, 2026-12-21\n");
    expect(r).toContain("- Attempt 1 on python:S9152 in `a.py`:9 failed: Error: workflow failed for A.\n");
  });

  it("says nothing went wrong on a clean night", () => {
```

