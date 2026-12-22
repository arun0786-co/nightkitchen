import { appendFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";

export type EventKind =
  | "boot"
  | "picked"
  | "fixed"
  | "verified"
  | "sent_back"
  | "pr_opened"
  | "gate"
  | "merged"
  | "rejected"
  | "failed";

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
    return [...counts].filter(([, n]) => n > 1).map(([k]) => k).sort((a, b) => a.localeCompare(b));
  }
}
