# 036b tests for card 036a

Fixes for python:S9000 change three lines each, so a limit of two would put most of the night under
"needs you". The limit is now four.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else. Do not commit.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- test/report.test.ts
- test/summary.test.ts

### edit 1: test/report.test.ts
find:
```ts
    expect(r).toContain("[PR #9](https://github.com/arun0786-co/httpie/pull/9), fixed by laguna-xs-2.1\n");
    expect(r).toContain("- Tirion with laguna-xs-2.1 failed 1 times; each time the issue was retried later.\n");
    expect(r).toContain("## check these first\n\nThe crew's checks can be wrong. These merged PRs changed more than two lines:\n\n- [PR #9](https://github.com/arun0786-co/httpie/pull/9): +7 -5\n");
  });

```
replace:
```ts
    expect(r).toContain("[PR #9](https://github.com/arun0786-co/httpie/pull/9), fixed by laguna-xs-2.1\n");
    expect(r).toContain("- Tirion with laguna-xs-2.1 failed 1 times; each time the issue was retried later.\n");
    expect(r).toContain("## check these first\n\nThe crew's checks can be wrong. These merged PRs changed more than four lines:\n\n- [PR #9](https://github.com/arun0786-co/httpie/pull/9): +7 -5\n");
  });

```

### edit 2: test/summary.test.ts
find:
```ts
    ];
    const rich = [
      ev("2026-12-22T23:00:00.000Z", "verified", "C", { ok: true, added: 1, removed: 1 }),
      ev("2026-12-22T23:45:00.000Z", "merged", "C", { pr: 2 })
```
replace:
```ts
    ];
    const rich = [
      ev("2026-12-22T22:58:00.000Z", "sent_back", "C", { reason: "too big" }),
      ev("2026-12-22T23:00:00.000Z", "verified", "C", { ok: true, added: 1, removed: 1 }),
      ev("2026-12-22T23:45:00.000Z", "merged", "C", { pr: 2 })
```

### edit 3: test/summary.test.ts
find:
```ts
    expect(text).toContain("First event 23:00, last event 05:15 IST (6 h 15 min).");
    expect(text).toContain("- yarl: B was rejected (quality gate failed).\n- yarl: python:S9152 in `a.py` changed 6 lines: read [PR #7](https://github.com/me/yarl/pull/7).");
    expect(text).toContain("| [yarl](yarl/morning-report.md) | 1 | 1 | 1 | 1 |");
    expect(text).toContain("| [rich](rich/morning-report.md) | 1 | 0 | 0 | 0 |");
  });

```
replace:
```ts
    expect(text).toContain("First event 23:00, last event 05:15 IST (6 h 15 min).");
    expect(text).toContain("- yarl: B was rejected (quality gate failed).\n- yarl: python:S9152 in `a.py` changed 6 lines: read [PR #7](https://github.com/me/yarl/pull/7).");
    expect(text).toContain("| [yarl](yarl/morning-report.md) | 1 | 0 | 1 | 1 | 1 |");
    expect(text).toContain("| [rich](rich/morning-report.md) | 1 | 1 | 0 | 0 | 0 |");
  });

```

acceptance:
- npx tsc --noEmit
