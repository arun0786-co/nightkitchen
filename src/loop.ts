import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ALLOWED_RULES } from "./fixer.ts";
import type { Ledger } from "./ledger.ts";
import type { Job } from "./night.ts";
import { pick } from "./picker.ts";
import type { SonarIssue } from "./sonar.ts";

export function inFlight(stateDir: string, finished: Set<string>): SonarIssue | undefined {
  const dir = join(stateDir, "jobs");
  if (!existsSync(dir)) return undefined;
  for (const name of readdirSync(dir).filter((n) => n.endsWith(".json")).sort((a, b) => a.localeCompare(b))) {
    const job = JSON.parse(readFileSync(join(dir, name), "utf8")) as Job;
    if (job.rejected === undefined && !job.merged && !finished.has(job.issue.key)) return job.issue;
  }
  return undefined;
}

export type LoopOptions = {
  stateDir: string;
  ledger: Ledger;
  listIssues: () => Promise<SonarIssue[]>;
  runIssue: (issue: SonarIssue) => Promise<Job>;
  giveUp: (issue: SonarIssue, reason: string) => Promise<void>;
  until: Date;
  now: () => Date;
  sleep: (ms: number) => Promise<void>;
  log: (msg: string) => void;
  maxFailures?: number;
  idleMs?: number;
  exitWhenIdle?: boolean;
  errorMs?: number;
};

export async function crewLoop(o: LoopOptions): Promise<{ merged: number; rejected: number }> {
  const maxFailures = o.maxFailures ?? 3;
  const failures = new Map<string, number>();
  // count attempts that failed before a restart too, so a crash does not reset the limit
  for (const e of o.ledger.read()) if (e.kind === "failed") failures.set(e.issueKey, (failures.get(e.issueKey) ?? 0) + 1);
  const pause = (ms: number) => o.sleep(Math.min(ms, Math.max(0, o.until.getTime() - o.now().getTime())));
  let merged = 0;
  let rejected = 0;
  while (o.now() < o.until) {
    let issue = inFlight(o.stateDir, o.ledger.finished());
    if (!issue) {
      try {
        issue = pick(await o.listIssues(), o.ledger.finished(), ALLOWED_RULES);
      } catch (err) {
        o.log(`sonar unavailable: ${String(err)}`);
        await pause(o.errorMs ?? 60_000);
        continue;
      }
    }
    if (!issue && o.exitWhenIdle) {
      o.log("no open issue on the allowlist; done");
      break;
    }
    if (!issue) {
      o.log("no open issue on the allowlist; waiting");
      await pause(o.idleMs ?? 600_000);
      continue;
    }
    o.log(`working on ${issue.key} (${issue.rule} ${issue.file}:${issue.line ?? "-"})`);
    try {
      const job = await o.runIssue(issue);
      if (job.merged) merged++;
      if (job.rejected !== undefined) rejected++;
      const again = job.feedback === undefined ? "" : `, on the second try (sent back: ${job.feedback})`;
      o.log(`${issue.key}: ${job.merged ? `merged pr ${job.pr}` : `rejected: ${job.rejected}`}${again}`);
    } catch (err) {
      const n = (failures.get(issue.key) ?? 0) + 1;
      failures.set(issue.key, n);
      o.ledger.append("failed", issue.key, { attempt: n, error: String(err).slice(0, 200) });
      o.log(`${issue.key}: attempt ${n} failed: ${String(err)}`);
      if (n >= maxFailures) {
        const reason = `gave up after ${n} failed attempts`;
        await o.giveUp(issue, reason).catch((e) => o.log(`${issue.key}: could not close the rejected job: ${String(e)}`));
        if (!o.ledger.finished().has(issue.key)) o.ledger.append("rejected", issue.key, { reason });
        rejected++;
      }
      await pause(o.errorMs ?? 60_000);
    }
  }
  return { merged, rejected };
}
