# 031a report only this launch

The report command dated its folder by the first event in the ledger, so a run that reuses a ledger
wrote over the older run's report (day 3 wrote into runs/2026-12-20/yarl). night.sh now passes the
launch date and start time, and the report, the copied ledger and the copied crew log keep only
events and lines from that start on.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/cli/report.ts
- scripts/night.sh

### edit 1: src/cli/report.ts
find:
```ts
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
```
replace:
```ts
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
```

### edit 2: src/cli/report.ts
find:
```ts
const ledger = new Ledger(join(cfg.stateDir, "events.jsonl"));
const events = ledger.read();
const night = process.argv[2] ?? (events[0]?.at ?? new Date().toISOString()).slice(0, 10);
```
replace:
```ts
const ledger = new Ledger(join(cfg.stateDir, "events.jsonl"));
const from = process.argv[3] ? Date.parse(process.argv[3]) : 0;
if (Number.isNaN(from)) throw new Error(`since must be an ISO time, got ${process.argv[3]}`);
const events = ledger.read().filter((e) => Date.parse(e.at) >= from);
const night = process.argv[2] ?? (events[0]?.at ?? new Date().toISOString()).slice(0, 10);
```

### edit 3: src/cli/report.ts
find:
```ts
writeFileSync(join(dir, "morning-report.md"), morningReport(events, (n) => `https://github.com/${cfg.forkSlug}/pull/${n}`));
if (existsSync(ledger.path)) copyFileSync(ledger.path, join(dir, "events.jsonl"));
if (existsSync(join(cfg.stateDir, "crew.log"))) copyFileSync(join(cfg.stateDir, "crew.log"), join(dir, "crew.log"));
console.log(`wrote ${join(dir, "morning-report.md")}`);
```
replace:
```ts
writeFileSync(join(dir, "morning-report.md"), morningReport(events, (n) => `https://github.com/${cfg.forkSlug}/pull/${n}`));
writeFileSync(join(dir, "events.jsonl"), events.map((e) => JSON.stringify(e) + "\n").join(""));
const log = join(cfg.stateDir, "crew.log");
if (existsSync(log)) {
  const lines = readFileSync(log, "utf8").split("\n");
  const start = lines.findIndex((l) => Date.parse(l.split(" ")[0] ?? "") >= from);
  writeFileSync(join(dir, "crew.log"), start < 0 ? "" : lines.slice(start).join("\n"));
}
console.log(`wrote ${join(dir, "morning-report.md")}`);
```

### edit 4: scripts/night.sh
find:
```sh
# allowlist hands over to the next fork; a crew that dies is restarted on the same fork.
# when a fork is done, its morning report goes to runs/<date>/.
set -u
```
replace:
```sh
# allowlist hands over to the next fork; a crew that dies is restarted on the same fork.
# when a fork is done, its morning report goes to runs/<start date>/, with only the events and log
# lines from this launch.
set -u
```

### edit 5: scripts/night.sh
find:
```sh
end=$(node -e 'const [h, m] = process.argv[1].split(":").map(Number); const d = new Date(); d.setHours(h, m, 0, 0); if (d <= new Date()) d.setDate(d.getDate() + 1); console.log(Math.floor(d / 1000))' $until_hhmm)
awake=$(command -v caffeinate >/dev/null && echo "caffeinate -i")
```
replace:
```sh
end=$(node -e 'const [h, m] = process.argv[1].split(":").map(Number); const d = new Date(); d.setHours(h, m, 0, 0); if (d <= new Date()) d.setDate(d.getDate() + 1); console.log(Math.floor(d / 1000))' $until_hhmm)
night=$(date +%F)
since=$(date -u +%FT%TZ)
awake=$(command -v caffeinate >/dev/null && echo "caffeinate -i")
```

### edit 6: scripts/night.sh
find:
```sh
  done
  node src/cli/report.ts >> $state/crew.log 2>&1
done
```
replace:
```sh
  done
  node src/cli/report.ts $night $since >> $state/crew.log 2>&1
done
```
