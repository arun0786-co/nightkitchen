# 037c merges per hour, kinds of fixes and the note

The morning page gets a bar chart of merges per hour, a table of what the fixes were, and room for the
editor's note.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else. Do not commit.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/summary.ts

### edit 1: src/summary.ts
find:
```ts
}

// one page for the whole night, linking to each fork's own report
export function nightSummary(night: string, forks: ForkNight[]): string {
  const worked = forks.filter((f) => f.events.length > 0);
  const times = worked.flatMap((f) => f.events.map((e) => e.at)).sort((a, b) => a.localeCompare(b));
```
replace:
```ts
}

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

// what the editor agent may use in its note; the counts come from the ledger
export function nightFacts(forks: ForkNight[]): Record<string, string> {
  const worked = forks.filter((f) => f.events.length > 0);
  const total = (kind: LedgerEvent["kind"]) => String(worked.reduce((n, f) => n + count(f.events, kind), 0));
  const todo = worked.flatMap(needsYou).length;
  return {
    merged: total("merged"),
    rejected: total("rejected"),
    sent_back: total("sent_back"),
    retries: total("failed"),
    projects: worked.map((f) => f.name).join(", "),
    first_look: todo === 0 ? "a few merges picked at random" : `the ${todo} ${todo === 1 ? "item" : "items"} under "needs you"`
  };
}

// one page for the whole night, linking to each fork's own report
export function nightSummary(night: string, forks: ForkNight[], note = ""): string {
  const worked = forks.filter((f) => f.events.length > 0);
  const times = worked.flatMap((f) => f.events.map((e) => e.at)).sort((a, b) => a.localeCompare(b));
```

### edit 2: src/summary.ts
find:
```ts
    `Night of ${night}. First event ${ist(first).slice(11)}, last event ${ist(last).slice(11)} IST (${lengthText(first, last)}).`,
    "",
    "## needs you",
    "",
    ...(todo.length > 0 ? todo : ["Nothing was rejected and no merge changed more than four lines. Spot-check a few anyway: the checks have been wrong before."]),
    "",
    "## by fork",
    "",
```
replace:
```ts
    `Night of ${night}. First event ${ist(first).slice(11)}, last event ${ist(last).slice(11)} IST (${lengthText(first, last)}).`,
    "",
    ...(note === "" ? [] : [`> ${note}`, ">", "> *The editor agent wrote this note. The counts in it were filled in from the ledger.*", ""]),
    "## needs you",
    "",
    ...(todo.length > 0 ? todo : ["Nothing was rejected and no merge changed more than four lines. Spot-check a few anyway: the checks have been wrong before."]),
    "",
    ...nightWork(worked),
    "## by fork",
    "",
```

### edit 3: src/summary.ts
find:
```ts
    ""
  ].join("\n");
}```
replace:
```ts
    ""
  ].join("\n");
}
```

acceptance:
- npx tsc --noEmit
