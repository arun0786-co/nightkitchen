import { join } from "node:path";
import { loadConfig } from "../config.ts";
import { realExec } from "../exec.ts";
import { Ledger } from "../ledger.ts";

const cfg = loadConfig(process.env);
const ledger = new Ledger(join(cfg.stateDir, "events.jsonl"));
const ledgerMerged = new Set(ledger.read().filter((e) => e.kind === "merged").map((e) => e.issueKey)).size;
const since = ledger.read()[0]?.at ?? "";
const r = await realExec("gh", ["pr", "list", "--repo", cfg.forkSlug, "--state", "merged", "--limit", "500", "--json", "number,headRefName,createdAt"], { cwd: "." });
if (r.code !== 0) throw new Error(`gh pr list: ${r.stderr.trim()}`);
const prs = (JSON.parse(r.stdout) as { number: number; headRefName: string; createdAt: string }[]).filter((p) => p.headRefName.startsWith("nk/") && p.createdAt >= since);
const perBranch = new Map<string, number>();
for (const p of prs) perBranch.set(p.headRefName, (perBranch.get(p.headRefName) ?? 0) + 1);
const dups = [...perBranch].filter(([, n]) => n > 1).map(([b]) => b);
console.log(`ledger merged ${ledgerMerged}, github merged ${prs.length}, duplicate merges ${dups.length}, ledger duplicates ${ledger.duplicates().length}`);
if (dups.length > 0) console.log(`duplicates: ${dups.join(", ")}`);
process.exitCode = dups.length === 0 && ledger.duplicates().length === 0 && ledgerMerged === prs.length ? 0 : 1;
