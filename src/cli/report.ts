import { copyFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { loadConfig } from "../config.ts";
import { Ledger } from "../ledger.ts";
import { morningReport } from "../report.ts";

const cfg = loadConfig(process.env);
const ledger = new Ledger(join(cfg.stateDir, "events.jsonl"));
const events = ledger.read();
const night = process.argv[2] ?? (events[0]?.at ?? new Date().toISOString()).slice(0, 10);
if (!/^\d{4}-\d{2}-\d{2}$/.test(night)) throw new Error(`night must be YYYY-MM-DD, got ${night}`);
const dir = cfg.stateDir === "state" ? join("runs", night) : join("runs", night, basename(cfg.stateDir));
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, "morning-report.md"), morningReport(events, (n) => `https://github.com/${cfg.forkSlug}/pull/${n}`));
if (existsSync(ledger.path)) copyFileSync(ledger.path, join(dir, "events.jsonl"));
if (existsSync(join(cfg.stateDir, "crew.log"))) copyFileSync(join(cfg.stateDir, "crew.log"), join(dir, "crew.log"));
console.log(`wrote ${join(dir, "morning-report.md")}`);
