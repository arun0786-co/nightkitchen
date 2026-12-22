# 037d tests for card 037c

Tests for the chart, the table, the facts and the note.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else. Do not commit.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- test/summary.test.ts

### edit 1: test/summary.test.ts
find:
```ts
import { describe, expect, it } from "vitest";
import type { LedgerEvent } from "../src/ledger.ts";
import { nightSummary } from "../src/summary.ts";

const ev = (at: string, kind: LedgerEvent["kind"], issueKey: string, detail: Record<string, unknown> = {}): LedgerEvent => ({ at, kind, issueKey, detail });
```
replace:
```ts
import { describe, expect, it } from "vitest";
import type { LedgerEvent } from "../src/ledger.ts";
import { nightFacts, nightSummary, nightWork } from "../src/summary.ts";

const ev = (at: string, kind: LedgerEvent["kind"], issueKey: string, detail: Record<string, unknown> = {}): LedgerEvent => ({ at, kind, issueKey, detail });
```

### edit 2: test/summary.test.ts
find:
```ts
    expect(nightSummary("2026-12-22", [{ name: "rich", slug: "me/rich", events }])).toContain("Spot-check a few anyway");
  });
});```
replace:
```ts
    expect(nightSummary("2026-12-22", [{ name: "rich", slug: "me/rich", events }])).toContain("Spot-check a few anyway");
  });

  it("draws merges per hour, idle hours included, and names the fixes", () => {
    const events = [
      ev("2026-12-22T17:30:00.000Z", "picked", "A", { rule: "python:S9000" }),
      ev("2026-12-22T17:35:00.000Z", "merged", "A", { pr: 1 }),
      ev("2026-12-22T19:40:00.000Z", "merged", "B", { pr: 2 })
    ];
    const text = nightWork([{ name: "rich", slug: "me/rich", events }]).join("\n");
    expect(text).toContain('x-axis ["23h", "00h", "01h"]');
    expect(text).toContain("bar [1, 0, 1]");
    expect(text).toContain("| 1 | `pytest.raises` call turned into a `with` block | python:S9000 |");
    expect(nightWork([{ name: "rich", slug: "me/rich", events: [] }])).toEqual([]);
  });

  it("gives the editor its facts and quotes its note", () => {
    const forks = [{ name: "rich", slug: "me/rich", events: [ev("2026-12-22T17:30:00.000Z", "rejected", "C", { reason: "gate" })] }];
    expect(nightFacts(forks)).toEqual({ merged: "0", rejected: "1", sent_back: "0", retries: "0", projects: "rich", first_look: 'the 1 item under "needs you"' });
    expect(nightFacts([]).first_look).toBe("a few merges picked at random");
    expect(nightSummary("2026-12-22", forks, "Start here.")).toContain("> Start here.\n>\n> *The editor agent wrote this note.");
  });
});
```

acceptance:
- npx tsc --noEmit
