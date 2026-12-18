import { appendFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { Ledger } from "../src/ledger.ts";

const fresh = () => new Ledger(join(mkdtempSync(join(tmpdir(), "nk-ledger-")), "sub", "events.jsonl"));

describe("Ledger", () => {
  it("reads nothing before the first append", () => {
    expect(fresh().read()).toEqual([]);
  });

  it("appends and reads events in order", () => {
    const l = fresh();
    l.append("picked", "A", { rule: "python:S9000" }, new Date("2026-12-20T18:00:00Z"));
    l.append("merged", "A", { pr: 3 });
    const events = l.read();
    expect(events.map((e) => e.kind)).toEqual(["picked", "merged"]);
    expect(events[0]?.at).toBe("2026-12-20T18:00:00.000Z");
    expect(events[0]?.detail).toEqual({ rule: "python:S9000" });
  });

  it("skips a torn last line", () => {
    const l = fresh();
    l.append("picked", "A");
    appendFileSync(l.path, '{"at":"2026-12-20T18:00:00Z","kind":"mer');
    expect(l.read()).toHaveLength(1);
  });

  it("finished holds merged and rejected keys only", () => {
    const l = fresh();
    l.append("picked", "A");
    l.append("merged", "B");
    l.append("rejected", "C", { reason: "tests" });
    expect([...l.finished()].sort()).toEqual(["B", "C"]);
  });

  it("duplicates lists keys merged more than once", () => {
    const l = fresh();
    l.append("merged", "A");
    l.append("merged", "B");
    l.append("merged", "A");
    expect(l.duplicates()).toEqual(["A"]);
  });
});
