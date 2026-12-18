# 012 report without events

`npm run report` crashes when the night logged no events: it copies `events.jsonl`, which does not
exist yet. Copy it only when it exists. This is the whole change, one line in one file. Replace
src/cli/report.ts with exactly this content.

## files allowed
- src/cli/report.ts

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
const dir = join("runs", night);
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, "morning-report.md"), morningReport(events, (n) => `https://github.com/${cfg.forkSlug}/pull/${n}`));
if (existsSync(ledger.path)) copyFileSync(ledger.path, join(dir, "events.jsonl"));
if (existsSync(join(cfg.stateDir, "crew.log"))) copyFileSync(join(cfg.stateDir, "crew.log"), join(dir, "crew.log"));
console.log(`wrote ${join(dir, "morning-report.md")}`);
```

## do not
- do not change any other file.

## acceptance
- `npx tsc --noEmit` exits 0
