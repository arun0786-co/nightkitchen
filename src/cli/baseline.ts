import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadConfig } from "../config.ts";
import { realExec } from "../exec.ts";
import { parsePytestFailures } from "../verify.ts";

const cfg = loadConfig(process.env);
const r = await realExec(cfg.python, ["-m", "pytest", "-q", "-rfE", "-p", "no:cacheprovider"], { cwd: cfg.forkPath, timeoutMs: 900_000 });
const failures = parsePytestFailures(r.stdout);
mkdirSync(cfg.stateDir, { recursive: true });
writeFileSync(join(cfg.stateDir, "baseline.json"), JSON.stringify(failures, null, 2) + "\n");
console.log(`baseline: pytest exit ${r.code}, ${failures.length} known failures`);
console.log(r.stdout.trim().split("\n").pop());
