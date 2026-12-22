# 037d tests for card 037c

Tests for the chart and the table.

Create the file below with exactly this content. Change nothing else. Do not commit. Do not create any
other file.

## files allowed
- test/nightwork.test.ts (create)

## test/nightwork.test.ts
```ts
import { describe, expect, it } from "vitest";
import type { LedgerEvent } from "../src/ledger.ts";
import { nightWork } from "../src/nightwork.ts";

const ev = (at: string, kind: LedgerEvent["kind"], issueKey: string, detail: Record<string, unknown> = {}): LedgerEvent => ({ at, kind, issueKey, detail });

describe("nightWork", () => {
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
});
```

acceptance:
- npx tsc --noEmit
