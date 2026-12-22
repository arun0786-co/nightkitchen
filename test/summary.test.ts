import { describe, expect, it } from "vitest";
import type { LedgerEvent } from "../src/ledger.ts";
import { nightFacts, nightSummary } from "../src/summary.ts";

const ev = (at: string, kind: LedgerEvent["kind"], issueKey: string, detail: Record<string, unknown> = {}): LedgerEvent => ({ at, kind, issueKey, detail });

describe("nightSummary", () => {
  it("says so when nothing was logged", () => {
    expect(nightSummary("2026-12-22", [{ name: "yarl", slug: "me/yarl", events: [] }])).toBe("# night of 2026-12-22\n\nNo events were logged.\n");
  });

  it("puts rejections and big merges first and counts each fork", () => {
    const yarl = [
      ev("2026-12-22T17:30:00.000Z", "boot", "-"),
      ev("2026-12-22T17:31:00.000Z", "picked", "A", { rule: "python:S9152", file: "a.py", line: 3 }),
      ev("2026-12-22T17:35:00.000Z", "verified", "A", { ok: true, added: 4, removed: 2 }),
      ev("2026-12-22T17:40:00.000Z", "merged", "A", { pr: 7 }),
      ev("2026-12-22T17:41:00.000Z", "failed", "B", { attempt: 1, error: "timeout" }),
      ev("2026-12-22T17:50:00.000Z", "rejected", "B", { reason: "quality gate failed" })
    ];
    const rich = [
      ev("2026-12-22T22:58:00.000Z", "sent_back", "C", { reason: "too big" }),
      ev("2026-12-22T23:00:00.000Z", "verified", "C", { ok: true, added: 1, removed: 1 }),
      ev("2026-12-22T23:45:00.000Z", "merged", "C", { pr: 2 })
    ];
    const text = nightSummary("2026-12-22", [{ name: "yarl", slug: "me/yarl", events: yarl }, { name: "rich", slug: "me/rich", events: rich }]);
    expect(text).toContain("# good morning: 2 fixes merged, 1 rejected");
    expect(text).toContain("First event 23:00, last event 05:15 IST (6 h 15 min).");
    expect(text).toContain("- yarl: B was rejected (quality gate failed).\n- yarl: python:S9152 in `a.py` changed 6 lines: read [PR #7](https://github.com/me/yarl/pull/7).");
    expect(text).toContain("| [yarl](yarl/morning-report.md) | 1 | 0 | 1 | 1 | 1 |");
    expect(text).toContain("| [rich](rich/morning-report.md) | 1 | 1 | 0 | 0 | 0 |");
  });

  it("asks for a spot check when nothing stands out", () => {
    const events = [ev("2026-12-22T17:30:00.000Z", "merged", "C", { pr: 2 })];
    expect(nightSummary("2026-12-22", [{ name: "rich", slug: "me/rich", events }])).toContain("Spot-check a few anyway");
  });

  it("gives the editor its facts and quotes its note", () => {
    const forks = [{ name: "rich", slug: "me/rich", events: [ev("2026-12-22T17:30:00.000Z", "rejected", "C", { reason: "gate" })] }];
    expect(nightFacts(forks)).toEqual({ merged: "0", rejected: "1", sent_back: "0", retries: "0", projects: "rich", first_look: "the 1 item listed under needs you" });
    expect(nightFacts([]).first_look).toBe("a few merges picked at random");
    expect(nightSummary("2026-12-22", forks, "Start here.")).toContain("> Start here.\n>\n> *The editor agent wrote this note.");
  });
});
