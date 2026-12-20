# 024b tests for the new morning report

Card 024a changed the window line to IST and added the timeline, the fix model, failed fixes and
"check these first". Update the expected report and add one test for the new parts.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- test/report.test.ts

### edit 1: test/report.test.ts
find:
```ts
        "",
        "Window: 2026-12-20T18:00:00.000Z to 2026-12-20T19:30:00.000Z (90 min).",
        "Merged 1, rejected 2, crew starts 2, duplicate merges 0.",
        "",
```
replace:
```ts
        "",
        "Window: 2026-12-20 23:30 to 01:00 IST (90 min).",
        "Merged 1, rejected 2, crew starts 2, duplicate merges 0.",
        "",
        "## the night at a glance",
        "",
        "Green bars merged, red bars were rejected, diamonds are crew restarts.",
        "",
        "```mermaid",
        "gantt",
        "  dateFormat YYYY-MM-DD HH:mm",
        "  axisFormat %H:%M",
        "  x.py line 125 (S8519) :done, 2026-12-20 23:31, 19m",
        "  Dockerfile (S7029) :crit, 2026-12-20 23:51, 9m",
        "  crew restart :milestone, 2026-12-21 00:30, 0m",
        "  C :crit, 2026-12-21 01:00, 1m",
        "```",
        "",
```

### edit 2: test/report.test.ts
find:
```ts

  it("says nothing went wrong on a clean night", () => {
```
replace:
```ts

  it("names the fix model, counts failed fixes and points at the biggest merges", () => {
    const events = [
      ev("2026-12-20T18:00:00.000Z", "picked", "A", { rule: "python:S9152", file: "a.py", line: 9 }),
      ev("2026-12-20T18:01:00.000Z", "fixed", "A", { model: "poolside/laguna-xs-2.1", exitCode: 1 }),
      ev("2026-12-20T18:02:00.000Z", "fixed", "A", { model: "poolside/laguna-xs-2.1", exitCode: 0 }),
      ev("2026-12-20T18:03:00.000Z", "verified", "A", { ok: true, added: 7, removed: 5 }),
      ev("2026-12-20T18:04:00.000Z", "merged", "A", { pr: 9 })
    ];
    const r = morningReport(events, url);
    expect(r).toContain("[PR #9](https://github.com/arun0786-co/httpie/pull/9), fixed by laguna-xs-2.1\n");
    expect(r).toContain("- Tirion with laguna-xs-2.1 failed 1 times; each time the issue was retried later.\n");
    expect(r).toContain("## check these first\n\nThe crew's checks can be wrong. These merged PRs changed more than two lines:\n\n- [PR #9](https://github.com/arun0786-co/httpie/pull/9): +7 -5\n");
  });

  it("says nothing went wrong on a clean night", () => {
```

