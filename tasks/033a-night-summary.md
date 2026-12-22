# 033a one page for the whole night

A night over several forks leaves one report per fork and no page that says what needs a person. Add
a summary page for the night: totals, what needs you, and a table that links each fork's report.

Create the three files below with exactly this content, ending each with one newline. Touch no other
file. Do not commit.

## src/summary.ts
```ts
import type { LedgerEvent } from "./ledger.ts";
import { ist } from "./report.ts";

export type ForkNight = { name: string; slug: string; events: LedgerEvent[] };

const count = (events: LedgerEvent[], kind: LedgerEvent["kind"]) => events.filter((e) => e.kind === kind).length;

function lengthText(from: string, to: string): string {
  const min = Math.round((Date.parse(to) - Date.parse(from)) / 60_000);
  return `${Math.floor(min / 60)} h ${min % 60} min`;
}

// what a person should look at first: rejected issues, then the merged changes with the most lines
function needsYou(f: ForkNight): string[] {
  const place = new Map<string, string>();
  const size = new Map<string, number>();
  for (const e of f.events) {
    if (e.kind === "picked") place.set(e.issueKey, `${String(e.detail.rule)} in \`${String(e.detail.file)}\``);
    if (e.kind === "verified") size.set(e.issueKey, Number(e.detail.added) + Number(e.detail.removed));
  }
  const at = (e: LedgerEvent) => `${f.name}: ${place.get(e.issueKey) ?? e.issueKey}`;
  const rejected = f.events.filter((e) => e.kind === "rejected").map((e) => `- ${at(e)} was rejected (${String(e.detail.reason)}).`);
  const big = f.events
    .filter((e) => e.kind === "merged" && (size.get(e.issueKey) ?? 0) > 2)
    .map((e) => `- ${at(e)} changed ${size.get(e.issueKey)} lines: read [PR #${String(e.detail.pr)}](https://github.com/${f.slug}/pull/${String(e.detail.pr)}).`);
  return [...rejected, ...big];
}

// one page for the whole night, linking to each fork's own report
export function nightSummary(night: string, forks: ForkNight[]): string {
  const worked = forks.filter((f) => f.events.length > 0);
  const times = worked.flatMap((f) => f.events.map((e) => e.at)).sort((a, b) => a.localeCompare(b));
  const first = times[0];
  const last = times.at(-1);
  if (!first || !last) return `# night of ${night}\n\nNo events were logged.\n`;
  const total = (kind: LedgerEvent["kind"]) => worked.reduce((n, f) => n + count(f.events, kind), 0);
  const rows = worked.map((f) => {
    const n = (kind: LedgerEvent["kind"]) => count(f.events, kind);
    return `| [${f.name}](${f.name}/morning-report.md) | ${n("merged")} | ${n("rejected")} | ${n("failed")} | ${n("boot")} |`;
  });
  const todo = worked.flatMap(needsYou);
  return [
    `# good morning: ${total("merged")} fixes merged, ${total("rejected")} rejected`,
    "",
    `Night of ${night}. First event ${ist(first).slice(11)}, last event ${ist(last).slice(11)} IST (${lengthText(first, last)}).`,
    "",
    "## needs you",
    "",
    ...(todo.length > 0 ? todo : ["Nothing was rejected and no merge changed more than two lines. Spot-check a few anyway: the checks have been wrong before."]),
    "",
    "## by fork",
    "",
    "| fork | merged | rejected | failed attempts | crew starts |",
    "|---|---|---|---|---|",
    ...rows,
    ""
  ].join("\n");
}
```

## src/cli/summary.ts
```ts
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Ledger } from "../ledger.ts";
import { nightSummary, type ForkNight } from "../summary.ts";

const night = process.argv[2] ?? "";
if (!/^\d{4}-\d{2}-\d{2}$/.test(night)) throw new Error(`night must be YYYY-MM-DD, got ${night}`);
const dir = join("runs", night);
const forks: ForkNight[] = [];
for (const name of readdirSync(dir)) {
  const env = join("forks", `${name}.env`);
  if (!existsSync(env)) continue;
  const slug = /^NK_FORK_SLUG=(\S+)$/m.exec(readFileSync(env, "utf8"))?.[1] ?? name;
  forks.push({ name, slug, events: new Ledger(join(dir, name, "events.jsonl")).read() });
}
writeFileSync(join(dir, "README.md"), nightSummary(night, forks));
console.log(`wrote ${join(dir, "README.md")}`);
```

## test/summary.test.ts
```ts
import { describe, expect, it } from "vitest";
import type { LedgerEvent } from "../src/ledger.ts";
import { nightSummary } from "../src/summary.ts";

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
      ev("2026-12-22T23:00:00.000Z", "verified", "C", { ok: true, added: 1, removed: 1 }),
      ev("2026-12-22T23:45:00.000Z", "merged", "C", { pr: 2 })
    ];
    const text = nightSummary("2026-12-22", [{ name: "yarl", slug: "me/yarl", events: yarl }, { name: "rich", slug: "me/rich", events: rich }]);
    expect(text).toContain("# good morning: 2 fixes merged, 1 rejected");
    expect(text).toContain("First event 23:00, last event 05:15 IST (6 h 15 min).");
    expect(text).toContain("- yarl: B was rejected (quality gate failed).\n- yarl: python:S9152 in `a.py` changed 6 lines: read [PR #7](https://github.com/me/yarl/pull/7).");
    expect(text).toContain("| [yarl](yarl/morning-report.md) | 1 | 1 | 1 | 1 |");
    expect(text).toContain("| [rich](rich/morning-report.md) | 1 | 0 | 0 | 0 |");
  });

  it("asks for a spot check when nothing stands out", () => {
    const events = [ev("2026-12-22T17:30:00.000Z", "merged", "C", { pr: 2 })];
    expect(nightSummary("2026-12-22", [{ name: "rich", slug: "me/rich", events }])).toContain("Spot-check a few anyway");
  });
});
```

acceptance:
- npx tsc --noEmit
- npx vitest run
