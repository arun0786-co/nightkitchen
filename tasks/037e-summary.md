# 037e put the chart and the note on the page

The morning page shows the chart, the table and the editor's note, and hands the editor its facts.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else. Do not commit.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/summary.ts

### edit 1: src/summary.ts
find:
```ts
import type { LedgerEvent } from "./ledger.ts";
import { ist } from "./report.ts";

```
replace:
```ts
import type { LedgerEvent } from "./ledger.ts";
import { nightWork } from "./nightwork.ts";
import { ist } from "./report.ts";

```

### edit 2: src/summary.ts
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
    first_look: todo === 0 ? "a few merges picked at random" : `the ${todo} ${todo === 1 ? "item" : "items"} listed under needs you`
  };
}

// one page for the whole night, linking to each fork's own report
export function nightSummary(night: string, forks: ForkNight[], note = ""): string {
  const worked = forks.filter((f) => f.events.length > 0);
  const times = worked.flatMap((f) => f.events.map((e) => e.at)).sort((a, b) => a.localeCompare(b));
```

### edit 3: src/summary.ts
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

acceptance:
- npx tsc --noEmit
