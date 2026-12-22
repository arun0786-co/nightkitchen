# 035b add the send-back step

When verify or the reviewer rejects a fix, it goes back to Tirion once with the reason. A second
rejection is final. This card adds the job fields and the function; card 035c uses them.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else. Do not commit.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/night.ts

### edit 1: src/night.ts
find:
```ts
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import {
```
replace:
```ts
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import {
```

### edit 2: src/night.ts
find:
```ts
} from "@future-agi/omega-core";
import type { Exec } from "./exec.ts";
import { fixPrompt, parseUses, runFix, type FixResult, type Pin } from "./fixer.ts";
import { commitAndPush, prepareWorktree, removeWorktree, resetWorktree, stagedDiff, type Repo } from "./git.ts";
import { actionSha, closePr, mergePr, openPr } from "./github.ts";
```
replace:
```ts
} from "@future-agi/omega-core";
import type { Exec } from "./exec.ts";
import { fixPrompt, parseUses, runFix, type FixContext, type FixResult, type Pin } from "./fixer.ts";
import { commitAndPush, prepareWorktree, removeWorktree, resetWorktree, stagedDiff, type Repo } from "./git.ts";
import { actionSha, closePr, mergePr, openPr } from "./github.ts";
```

### edit 3: src/night.ts
find:
```ts
  pr?: number;
  rejected?: string;
  merged?: boolean;
};
```
replace:
```ts
  pr?: number;
  rejected?: string;
  sentBack?: boolean;
  feedback?: string;
  merged?: boolean;
};
```

### edit 4: src/night.ts
find:
```ts
}

export function newJob(d: Deps, issue: SonarIssue): Job {
  const job: Job = { issue, branch: `nk/${safe(issue.key)}`, dir: join(d.workRoot, safe(issue.key)) };
  writeAtomic(jobPath(d.stateDir, issue.key), job);
  return job;
```
replace:
```ts
}

export function newJob(d: Deps, issue: SonarIssue, feedback?: string): Job {
  const job: Job = { issue, branch: `nk/${safe(issue.key)}`, dir: join(d.workRoot, safe(issue.key)) };
  if (feedback !== undefined) job.feedback = feedback;
  writeAtomic(jobPath(d.stateDir, issue.key), job);
  return job;
```

### edit 5: src/night.ts
find:
```ts
  logOnce(d, "rejected", job.issue.key, { reason, pr: job.pr ?? null });
  job.rejected = reason;
  save(d, job);
  await removeWorktree(d.exec, d.repo, job.dir);
```
replace:
```ts
  logOnce(d, "rejected", job.issue.key, { reason, pr: job.pr ?? null });
  job.rejected = reason;
  save(d, job);
  await removeWorktree(d.exec, d.repo, job.dir);
  return `rejected: ${reason}`;
}

// verify and the reviewer hand a bad fix back to tirion once, with the reason. a second bad fix is rejected.
async function sendBack(d: Deps, job: Job, reason: string): Promise<string> {
  if (job.feedback !== undefined) return reject(d, job, reason);
  d.ledger.append("sent_back", job.issue.key, { reason });
  job.rejected = reason;
  job.sentBack = true;
  save(d, job);
  await removeWorktree(d.exec, d.repo, job.dir);
```

### edit 6: src/night.ts
find:
```ts
      if (job.fixSummary !== undefined) return "fixed";
      await resetWorktree(d.exec, job.dir, d.repo.base);
      const prompt = fixPrompt(job.issue, job.pin === undefined ? {} : { pin: job.pin });
      const resultFile = resolve(d.stateDir, "tirion", `${safe(job.issue.key)}.json`);
      mkdirSync(dirname(resultFile), { recursive: true });
```
replace:
```ts
      if (job.fixSummary !== undefined) return "fixed";
      await resetWorktree(d.exec, job.dir, d.repo.base);
      const ctx: FixContext = {};
      if (job.pin !== undefined) ctx.pin = job.pin;
      if (job.feedback !== undefined) ctx.feedback = job.feedback;
      const prompt = fixPrompt(job.issue, ctx);
      const resultFile = resolve(d.stateDir, "tirion", `${safe(job.issue.key)}.json`);
      mkdirSync(dirname(resultFile), { recursive: true });
```

acceptance:
- npx tsc --noEmit
