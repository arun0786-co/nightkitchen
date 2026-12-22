# 035c run the second try

When verify or the reviewer rejects a fix, it goes back to Tirion once with the reason. A second
rejection is final.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else. Do not commit.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/night.ts

### edit 1: src/night.ts
find:
```ts
      if (!verdict.ok) {
        d.ledger.append("verified", job.issue.key, { ok: false, reason: verdict.reason, ...stat });
        return reject(d, job, verdict.reason);
      }
      const line = job.issue.line;
```
replace:
```ts
      if (!verdict.ok) {
        d.ledger.append("verified", job.issue.key, { ok: false, reason: verdict.reason, ...stat });
        return sendBack(d, job, verdict.reason);
      }
      const line = job.issue.line;
```

### edit 2: src/night.ts
find:
```ts
      if (wrong !== "") {
        d.ledger.append("verified", job.issue.key, { ok: false, reason: wrong, ...stat });
        return reject(d, job, wrong);
      }
      const t = await d.exec(d.python, ["-m", "pytest", "-q", "-rfE", "-p", "no:cacheprovider"], { cwd: job.dir, timeoutMs: 600_000 });
```
replace:
```ts
      if (wrong !== "") {
        d.ledger.append("verified", job.issue.key, { ok: false, reason: wrong, ...stat });
        return sendBack(d, job, wrong);
      }
      const t = await d.exec(d.python, ["-m", "pytest", "-q", "-rfE", "-p", "no:cacheprovider"], { cwd: job.dir, timeoutMs: 600_000 });
```

### edit 3: src/night.ts
find:
```ts
      const fresh = newFailures(d.baseline, parsePytestFailures(t.stdout));
      d.ledger.append("verified", job.issue.key, { ok: fresh.length === 0, added: stat.added, removed: stat.removed, newFailures: fresh });
      if (fresh.length > 0) return reject(d, job, `new test failures: ${fresh.join(", ")}`);
      job.diff = (await d.exec("git", ["diff", "--cached"], { cwd: job.dir })).stdout.slice(0, 4000);
      save(d, job);
```
replace:
```ts
      const fresh = newFailures(d.baseline, parsePytestFailures(t.stdout));
      d.ledger.append("verified", job.issue.key, { ok: fresh.length === 0, added: stat.added, removed: stat.removed, newFailures: fresh });
      if (fresh.length > 0) return sendBack(d, job, `new test failures: ${fresh.join(", ")}`);
      job.diff = (await d.exec("git", ["diff", "--cached"], { cwd: job.dir })).stdout.slice(0, 4000);
      save(d, job);
```

### edit 4: src/night.ts
find:
```ts
      if (!verdict) return reject(d, job, "the reviewer gave no verdict");
      note = note.slice(verdict[0].length);
      if (verdict[1]?.toUpperCase() === "REJECT") return reject(d, job, `reviewer: ${note}`);
      await commitAndPush(d.exec, job.dir, job.branch, `fix ${job.issue.rule} in ${job.issue.file}`);
      const body = [
```
replace:
```ts
      if (!verdict) return reject(d, job, "the reviewer gave no verdict");
      note = note.slice(verdict[0].length);
      if (verdict[1]?.toUpperCase() === "REJECT") return sendBack(d, job, `reviewer: ${note}`);
      await commitAndPush(d.exec, job.dir, job.branch, `fix ${job.issue.rule} in ${job.issue.file}`);
      const body = [
```

### edit 5: src/night.ts
find:
```ts

export async function runIssue(d: Deps, issue: SonarIssue): Promise<Job> {
  const cp = checkpointPath(d.stateDir, issue.key);
  const resuming = existsSync(cp) && existsSync(jobPath(d.stateDir, issue.key));
  if (!resuming) newJob(d, issue);
  const r = runner(d, issue.key);
  const result = resuming
```
replace:
```ts

export async function runIssue(d: Deps, issue: SonarIssue): Promise<Job> {
  const job = await runOnce(d, issue);
  if (!job.sentBack) return job;
  // the checkpoint goes first: a crash here starts the issue afresh, never a new job on an old checkpoint
  rmSync(checkpointPath(d.stateDir, issue.key), { force: true });
  return runOnce(d, issue, job.rejected);
}

async function runOnce(d: Deps, issue: SonarIssue, feedback?: string): Promise<Job> {
  const cp = checkpointPath(d.stateDir, issue.key);
  const resuming = existsSync(cp) && existsSync(jobPath(d.stateDir, issue.key));
  if (!resuming) newJob(d, issue, feedback);
  const r = runner(d, issue.key);
  const result = resuming
```

acceptance:
- npx tsc --noEmit
