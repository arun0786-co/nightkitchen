import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chatCompletionsModel } from "@future-agi/omega-core";
import { loadConfig } from "./config.ts";
import { realExec } from "./exec.ts";
import { ALLOWED_RULES } from "./fixer.ts";
import { Ledger } from "./ledger.ts";
import { crewLoop } from "./loop.ts";
import { remoteHead } from "./git.ts";
import { giveUp, runIssue, type Deps } from "./night.ts";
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

const sonar = new Sonar({ token: cfg.sonarToken, base: cfg.sonarUrl });
const d: Deps = {
  exec: realExec,
  repo: { slug: cfg.forkSlug, path: cfg.forkPath, base: cfg.base },
  ledger,
  gate: (pr) => sonar.gate(cfg.sonarProject, pr),
  model: chatCompletionsModel({ id: "nvidia", baseUrl: cfg.modelUrl, model: cfg.reviewModel, apiKey: cfg.nvidiaKey }),
  stateDir: cfg.stateDir,
  workRoot: cfg.workRoot,
  tirion: cfg.tirion,
  python: cfg.python,
  env: process.env,
  fixModels: cfg.fixModels,
  baseline: JSON.parse(readFileSync(join(cfg.stateDir, "baseline.json"), "utf8")) as string[],
  gatePollMs: 30_000,
  gateTimeoutMs: 20 * 60_000,
  sleep
};

const result = await crewLoop({
  stateDir: cfg.stateDir,
  ledger,
  listIssues: async () => {
    // after a merge, wait (up to 10 min) for sonar to analyse the new master, so line numbers are current
    const head = await remoteHead(realExec, d.repo);
    for (let i = 0; i < 20 && (await sonar.lastRevision(cfg.sonarProject)) !== head; i++) await sleep(30_000);
    return sonar.issues(cfg.sonarProject, ALLOWED_RULES);
  },
  runIssue: (issue) => runIssue(d, issue),
  giveUp: (issue, reason) => giveUp(d, issue, reason),
  until,
  now: () => new Date(),
  sleep,
  log,
  errorMs: 300_000,
  exitWhenIdle: process.argv.includes("--exit-when-idle")
});
clearInterval(heartbeat);
rmSync(pidFile, { force: true });
log(`done: merged ${result.merged}, rejected ${result.rejected}`);
