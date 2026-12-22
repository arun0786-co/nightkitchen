# 037c merges per hour and kinds of fixes

The morning page gets a bar chart of merges per hour and a table of what the fixes were.

Create the file below with exactly this content. Change nothing else. Do not commit. Do not create any
other file.

## files allowed
- src/nightwork.ts (create)

## src/nightwork.ts
```ts
import { ist } from "./report.ts";
import type { ForkNight } from "./summary.ts";

const RULES: Record<string, string> = {
  "githubactions:S7637": "GitHub Action pinned to a full commit SHA",
  "python:S9000": "`pytest.raises` call turned into a `with` block",
  "python:S8519": "`list(x)[0]` turned into `next(iter(x))`",
  "python:S8510": "inner loop variable that hid the outer one renamed",
  "python:S9152": "cleanup after `yield` moved into `finally`",
  "python:S6903": "`utcnow()` replaced by a time with a zone",
  "python:S4830": "certificate check turned back on",
  "python:S3699": "use of a call that returns nothing removed",
  "docker:S6500": "`apt-get install` without the extra packages"
};

// merges per hour of the night as a mermaid bar chart, and what kind of fixes they were
export function nightWork(forks: ForkNight[]): string[] {
  const hours = new Map<string, number>();
  const rules = new Map<string, number>();
  const events = forks.flatMap((f) => f.events).sort((a, b) => a.at.localeCompare(b.at));
  const lastAt = Date.parse(events.at(-1)?.at ?? "");
  for (let t = Date.parse(events[0]?.at ?? ""); t <= lastAt; t += 600_000) hours.set(ist(new Date(t).toISOString()).slice(11, 13), 0);
  const rule = new Map(events.filter((e) => e.kind === "picked").map((e) => [e.issueKey, String(e.detail.rule)]));
  for (const e of events) {
    const hour = ist(e.at).slice(11, 13);
    hours.set(hour, (hours.get(hour) ?? 0) + (e.kind === "merged" ? 1 : 0));
    if (e.kind !== "merged") continue;
    const r = rule.get(e.issueKey) ?? "unknown";
    rules.set(r, (rules.get(r) ?? 0) + 1);
  }
  if (rules.size === 0) return [];
  const bars = [...hours.values()];
  return [
    "## fixes merged per hour (IST)",
    "",
    "```mermaid",
    "xychart-beta",
    `  x-axis [${[...hours.keys()].map((h) => `"${h}h"`).join(", ")}]`,
    `  y-axis "merged" 0 --> ${Math.max(...bars) + 1}`,
    `  bar [${bars.join(", ")}]`,
    "```",
    "",
    "| fixes | what changed | rule |",
    "|---|---|---|",
    ...[...rules].sort((a, b) => b[1] - a[1]).map(([r, n]) => `| ${n} | ${RULES[r] ?? "see the rule"} | ${r} |`),
    ""
  ];
}
```

acceptance:
- npx tsc --noEmit
