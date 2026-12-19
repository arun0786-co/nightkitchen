# 013 sonar gate fixes

SonarQube fails the gate on main with two kinds of findings. Fix both, nothing else.

1. typescript:S2871 in src/loop.ts, src/verify.ts and src/ledger.ts: a bare `.sort()` on strings.
   In each file replace `.sort()` with `.sort((a, b) => a.localeCompare(b))`. One change per file.
2. tssecurity:S8707 in src/cli/report.ts: the night name from argv goes into a path unchecked.
   Add one line right after the `const night = ...` line that throws unless it is YYYY-MM-DD.

Replace each file below with exactly this content.

## files allowed
- src/loop.ts
- src/verify.ts
- src/ledger.ts
- src/cli/report.ts

## src/loop.ts
```ts
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ALLOWED_RULES } from "./fixer.ts";
import type { Ledger } from "./ledger.ts";
import type { Job } from "./night.ts";
import { pick } from "./picker.ts";
import type { SonarIssue } from "./sonar.ts";

export function inFlight(stateDir: string, finished: Set<string>): SonarIssue | undefined {
  const dir = join(stateDir, "jobs");
  if (!existsSync(dir)) return undefined;
  for (const name of readdirSync(dir).filter((n) => n.endsWith(".json")).sort((a, b) => a.localeCompare(b))) {
    const job = JSON.parse(readFileSync(join(dir, name), "utf8")) as Job;
    if (job.rejected === undefined && !job.merged && !finished.has(job.issue.key)) return job.issue;
  }
  return undefined;
}

export type LoopOptions = {
  stateDir: string;
  ledger: Ledger;
  listIssues: () => Promise<SonarIssue[]>;
  runIssue: (issue: SonarIssue) => Promise<Job>;
  until: Date;
  now: () => Date;
  sleep: (ms: number) => Promise<void>;
  log: (msg: string) => void;
  maxFailures?: number;
  idleMs?: number;
  errorMs?: number;
};

export async function crewLoop(o: LoopOptions): Promise<{ merged: number; rejected: number }> {
  const maxFailures = o.maxFailures ?? 3;
  const failures = new Map<string, number>();
  let merged = 0;
  let rejected = 0;
  while (o.now() < o.until) {
    let issue = inFlight(o.stateDir, o.ledger.finished());
    if (!issue) {
      try {
        issue = pick(await o.listIssues(), o.ledger.finished(), ALLOWED_RULES);
      } catch (err) {
        o.log(`sonar unavailable: ${String(err)}`);
        await o.sleep(o.errorMs ?? 60_000);
        continue;
      }
    }
    if (!issue) {
      o.log("no open issue on the allowlist; waiting");
      await o.sleep(o.idleMs ?? 600_000);
      continue;
    }
    o.log(`working on ${issue.key} (${issue.rule} ${issue.file}:${issue.line ?? "-"})`);
    try {
      const job = await o.runIssue(issue);
      if (job.merged) merged++;
      if (job.rejected !== undefined) rejected++;
      o.log(`${issue.key}: ${job.merged ? `merged pr ${job.pr}` : `rejected: ${job.rejected}`}`);
    } catch (err) {
      const n = (failures.get(issue.key) ?? 0) + 1;
      failures.set(issue.key, n);
      o.log(`${issue.key}: attempt ${n} failed: ${String(err)}`);
      if (n >= maxFailures) {
        o.ledger.append("rejected", issue.key, { reason: `gave up after ${n} failed attempts` });
        rejected++;
      }
      await o.sleep(o.errorMs ?? 60_000);
    }
  }
  return { merged, rejected };
}
```

## src/verify.ts
```ts
export type DiffStat = { files: string[]; added: number; removed: number };

export function parseNumstat(out: string): DiffStat {
  const files: string[] = [];
  let added = 0;
  let removed = 0;
  for (const line of out.split("\n")) {
    const [a, r, file] = line.split("\t");
    if (!file) continue;
    files.push(file);
    added += Number(a) || 0;
    removed += Number(r) || 0;
  }
  return { files, added, removed };
}

export function judgeDiff(stat: DiffStat, issueFile: string, maxAdded = 19): { ok: boolean; reason: string } {
  if (stat.files.length === 0) return { ok: false, reason: "no change" };
  if (stat.files.length > 1 || stat.files[0] !== issueFile) return { ok: false, reason: `touched ${stat.files.join(", ")}, only ${issueFile} allowed` };
  if (stat.added > maxAdded) return { ok: false, reason: `${stat.added} added lines, limit ${maxAdded}` };
  return { ok: true, reason: "ok" };
}

export function parsePytestFailures(out: string): string[] {
  const ids = new Set<string>();
  for (const line of out.split("\n")) {
    const m = /^(FAILED|ERROR) (\S+)/.exec(line);
    if (m?.[2]) ids.add(m[2]);
  }
  return [...ids].sort((a, b) => a.localeCompare(b));
}

export function newFailures(baseline: string[], now: string[]): string[] {
  const known = new Set(baseline);
  return now.filter((id) => !known.has(id));
}
```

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
    return [...counts].filter(([, n]) => n > 1).map(([k]) => k).sort((a, b) => a.localeCompare(b));
  }
}
```

## src/cli/report.ts
```ts
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadConfig } from "../config.ts";
import { Ledger } from "../ledger.ts";
import { morningReport } from "../report.ts";

const cfg = loadConfig(process.env);
const ledger = new Ledger(join(cfg.stateDir, "events.jsonl"));
const events = ledger.read();
const night = process.argv[2] ?? (events[0]?.at ?? new Date().toISOString()).slice(0, 10);
if (!/^\d{4}-\d{2}-\d{2}$/.test(night)) throw new Error(`night must be YYYY-MM-DD, got ${night}`);
const dir = join("runs", night);
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, "morning-report.md"), morningReport(events, (n) => `https://github.com/${cfg.forkSlug}/pull/${n}`));
if (existsSync(ledger.path)) copyFileSync(ledger.path, join(dir, "events.jsonl"));
if (existsSync(join(cfg.stateDir, "crew.log"))) copyFileSync(join(cfg.stateDir, "crew.log"), join(dir, "crew.log"));
console.log(`wrote ${join(dir, "morning-report.md")}`);
```

## do not
- do not change any other file.
- do not run git.

## acceptance
- `npx tsc --noEmit` exits 0
- `npx vitest run` passes
