# 002 ledger

An append-only JSONL event log. A crash can tear the last line; reading must skip it.
Write each file below with exactly this content. Create no other files.

## files allowed
- src/ledger.ts
- test/ledger.test.ts

## src/ledger.ts
```ts
import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";

export type EventKind =
  | "boot"
  | "picked"
  | "fixed"
  | "verified"
  | "pr_opened"
  | "gate"
  | "merged"
  | "rejected";

export type LedgerEvent = {
  at: string;
  kind: EventKind;
  issueKey: string;
  detail: Record<string, unknown>;
};

export class Ledger {
  readonly path: string;

  constructor(path: string) {
    this.path = path;
    mkdirSync(dirname(path), { recursive: true });
  }

  append(kind: EventKind, issueKey: string, detail: Record<string, unknown> = {}, now: Date = new Date()): LedgerEvent {
    const event: LedgerEvent = { at: now.toISOString(), kind, issueKey, detail };
    appendFileSync(this.path, JSON.stringify(event) + "\n");
    return event;
  }

  read(): LedgerEvent[] {
    if (!existsSync(this.path)) return [];
    const events: LedgerEvent[] = [];
    for (const line of readFileSync(this.path, "utf8").split("\n")) {
      if (line.trim() === "") continue;
      try {
        events.push(JSON.parse(line) as LedgerEvent);
      } catch {
        // a line torn by a crash mid-write
      }
    }
    return events;
  }

  finished(): Set<string> {
    const keys = new Set<string>();
    for (const e of this.read()) if (e.kind === "merged" || e.kind === "rejected") keys.add(e.issueKey);
    return keys;
  }

  duplicates(): string[] {
    const counts = new Map<string, number>();
    for (const e of this.read()) if (e.kind === "merged") counts.set(e.issueKey, (counts.get(e.issueKey) ?? 0) + 1);
    return [...counts].filter(([, n]) => n > 1).map(([k]) => k).sort();
  }
}
```

## test/ledger.test.ts
```ts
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
```

## do not
- do not change any other file. no new dependencies.

## acceptance
- `npx tsc --noEmit` exits 0
- `npx vitest run test/ledger.test.ts` shows 5 passed
