# 009 crew entry point, command-line tools, night and plug-pull scripts

The process that runs all night (pid file, heartbeat every 15 s, boot event), the baseline,
report and audit commands, the supervisor script that restarts the crew until the deadline, and
the pull-the-plug test. These files are wiring only; the logic they call is tested in 002 to 008.
Write each file below with exactly this content. Create no other files.

## files allowed
- src/crew.ts
- src/cli/baseline.ts
- src/cli/report.ts
- src/cli/audit.ts
- scripts/night.sh
- scripts/plugtest.sh

## src/crew.ts
```ts
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chatCompletionsModel } from "@future-agi/omega-core";
import { loadConfig } from "./config.ts";
import { realExec } from "./exec.ts";
import { ALLOWED_RULES } from "./fixer.ts";
import { Ledger } from "./ledger.ts";
import { crewLoop } from "./loop.ts";
import { runIssue, type Deps } from "./night.ts";
import { Sonar } from "./sonar.ts";

function deadline(argv: string[]): Date {
  const arg = (name: string) => {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const minutes = arg("--minutes");
  if (minutes) return new Date(Date.now() + Number(minutes) * 60_000);
  const [h, m] = (arg("--until") ?? "06:00").split(":").map(Number);
  const d = new Date();
  d.setHours(h ?? 6, m ?? 0, 0, 0);
  if (d <= new Date()) d.setDate(d.getDate() + 1);
  return d;
}

const cfg = loadConfig(process.env);
const until = deadline(process.argv);
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const log = (msg: string) => console.log(`${new Date().toISOString()} ${msg}`);

mkdirSync(cfg.stateDir, { recursive: true });
const pidFile = join(cfg.stateDir, "crew.pid");
writeFileSync(pidFile, String(process.pid));
const ledger = new Ledger(join(cfg.stateDir, "events.jsonl"));
ledger.append("boot", "-", { pid: process.pid, until: until.toISOString(), model: cfg.model });
log(`crew ${process.pid} up until ${until.toISOString()}`);

const beat = () => writeFileSync(join(cfg.stateDir, "heartbeat.json"), JSON.stringify({ at: new Date().toISOString(), pid: process.pid }));
beat();
const heartbeat = setInterval(beat, 15_000);

const sonar = new Sonar({ token: cfg.sonarToken });
const d: Deps = {
  exec: realExec,
  repo: { slug: cfg.forkSlug, path: cfg.forkPath, base: cfg.base },
  ledger,
  gate: (pr) => sonar.gate(cfg.sonarProject, pr),
  model: chatCompletionsModel({ id: "nvidia", baseUrl: "https://integrate.api.nvidia.com/v1", model: cfg.model, apiKey: cfg.nvidiaKey }),
  stateDir: cfg.stateDir,
  workRoot: cfg.workRoot,
  tirion: cfg.tirion,
  python: cfg.python,
  env: process.env,
  baseline: JSON.parse(readFileSync(join(cfg.stateDir, "baseline.json"), "utf8")) as string[],
  gatePollMs: 30_000,
  gateTimeoutMs: 20 * 60_000,
  sleep
};

const result = await crewLoop({
  stateDir: cfg.stateDir,
  ledger,
  listIssues: () => sonar.issues(cfg.sonarProject, ALLOWED_RULES),
  runIssue: (issue) => runIssue(d, issue),
  until,
  now: () => new Date(),
  sleep,
  log,
  errorMs: 300_000
});
clearInterval(heartbeat);
rmSync(pidFile, { force: true });
log(`done: merged ${result.merged}, rejected ${result.rejected}`);
```

## src/cli/baseline.ts
```ts
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadConfig } from "../config.ts";
import { realExec } from "../exec.ts";
import { parsePytestFailures } from "../verify.ts";

const cfg = loadConfig(process.env);
const r = await realExec(cfg.python, ["-m", "pytest", "-q", "-p", "no:cacheprovider"], { cwd: cfg.forkPath, timeoutMs: 900_000 });
const failures = parsePytestFailures(r.stdout);
mkdirSync(cfg.stateDir, { recursive: true });
writeFileSync(join(cfg.stateDir, "baseline.json"), JSON.stringify(failures, null, 2) + "\n");
console.log(`baseline: pytest exit ${r.code}, ${failures.length} known failures`);
console.log(r.stdout.trim().split("\n").pop());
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
const dir = join("runs", night);
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, "morning-report.md"), morningReport(events, (n) => `https://github.com/${cfg.forkSlug}/pull/${n}`));
copyFileSync(ledger.path, join(dir, "events.jsonl"));
if (existsSync(join(cfg.stateDir, "crew.log"))) copyFileSync(join(cfg.stateDir, "crew.log"), join(dir, "crew.log"));
console.log(`wrote ${join(dir, "morning-report.md")}`);
```

## src/cli/audit.ts
```ts
import { join } from "node:path";
import { loadConfig } from "../config.ts";
import { realExec } from "../exec.ts";
import { Ledger } from "../ledger.ts";

const cfg = loadConfig(process.env);
const ledger = new Ledger(join(cfg.stateDir, "events.jsonl"));
const ledgerMerged = new Set(ledger.read().filter((e) => e.kind === "merged").map((e) => e.issueKey)).size;
const r = await realExec("gh", ["pr", "list", "--repo", cfg.forkSlug, "--state", "merged", "--limit", "500", "--json", "number,headRefName"], { cwd: "." });
if (r.code !== 0) throw new Error(`gh pr list: ${r.stderr.trim()}`);
const prs = (JSON.parse(r.stdout) as { number: number; headRefName: string }[]).filter((p) => p.headRefName.startsWith("nk/"));
const perBranch = new Map<string, number>();
for (const p of prs) perBranch.set(p.headRefName, (perBranch.get(p.headRefName) ?? 0) + 1);
const dups = [...perBranch].filter(([, n]) => n > 1).map(([b]) => b);
console.log(`ledger merged ${ledgerMerged}, github merged ${prs.length}, duplicate merges ${dups.length}, ledger duplicates ${ledger.duplicates().length}`);
if (dups.length > 0) console.log(`duplicates: ${dups.join(", ")}`);
process.exitCode = dups.length === 0 && ledger.duplicates().length === 0 && ledgerMerged === prs.length ? 0 : 1;
```

## scripts/night.sh
```sh
#!/bin/zsh
# one unattended night: keep the mac awake and restart the crew if it dies, until the deadline.
# usage: scripts/night.sh [HH:MM]   (default 06:00)
set -u
cd "${0:A:h}/.."
mkdir -p state
until_hhmm=${1:-06:00}
end=$(date -j -f "%H:%M" "$until_hhmm" +%s)
[ $end -le $(date +%s) ] && end=$(( end + 86400 ))
while [ $(date +%s) -lt $end ]; do
  caffeinate -i node src/crew.ts --until $until_hhmm >> state/crew.log 2>&1
  echo "$(date -u +%FT%TZ) crew exited with $?" >> state/crew.log
  sleep 5
done
```

## scripts/plugtest.sh
```sh
#!/bin/zsh
# pull-the-plug test: run the crew under scripts/night.sh, kill -9 the crew process KILLS times at
# random moments, let it finish, then check GitHub and the ledger for duplicate merges.
# usage: KILLS=3 MINUTES=30 scripts/plugtest.sh
set -u
cd "${0:A:h}/.."
kills=${KILLS:-3}
minutes=${MINUTES:-30}
mkdir -p state
echo "before:"; node src/cli/audit.ts
zsh scripts/night.sh $(date -v+${minutes}M +%H:%M) &
supervisor=$!
for i in $(seq 1 $kills); do
  sleep $(( 120 + RANDOM % 240 ))
  pid=$(cat state/crew.pid 2>/dev/null) && kill -9 $pid && echo "$(date +%T) kill -9 crew $pid ($i/$kills)"
done
wait $supervisor
echo "after:"; node src/cli/audit.ts
```

## do not
- do not change any other file. no new dependencies. do not run the scripts.

## acceptance
- `npx tsc --noEmit` exits 0
- `npx vitest run` still passes
