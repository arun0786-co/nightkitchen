import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { loadConfig } from "../config.ts";
import { Ledger } from "../ledger.ts";
import { morningReport } from "../report.ts";

const cfg = loadConfig(process.env);
const ledger = new Ledger(join(cfg.stateDir, "events.jsonl"));
const from = process.argv[3] ? Date.parse(process.argv[3]) : 0;
if (Number.isNaN(from)) throw new Error(`since must be an ISO time, got ${process.argv[3]}`);
const events = ledger.read().filter((e) => Date.parse(e.at) >= from);
const night = process.argv[2] ?? (events[0]?.at ?? new Date().toISOString()).slice(0, 10);
if (!/^\d{4}-\d{2}-\d{2}$/.test(night)) throw new Error(`night must be YYYY-MM-DD, got ${night}`);
const dir = cfg.stateDir === "state" ? join("runs", night) : join("runs", night, basename(cfg.stateDir));
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, "morning-report.md"), morningReport(events, (n) => `https://github.com/${cfg.forkSlug}/pull/${n}`));
writeFileSync(join(dir, "events.jsonl"), events.map((e) => JSON.stringify(e) + "\n").join(""));
const log = join(cfg.stateDir, "crew.log");
if (existsSync(log)) {
  const lines = readFileSync(log, "utf8").split("\n");
  const start = lines.findIndex((l) => Date.parse(l.split(" ")[0] ?? "") >= from);
  writeFileSync(join(dir, "crew.log"), start < 0 ? "" : lines.slice(start).join("\n"));
}
console.log(`wrote ${join(dir, "morning-report.md")}`);
