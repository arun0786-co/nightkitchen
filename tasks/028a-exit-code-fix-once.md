# 028a verify checks the test exit code, fix runs tirion once

Three gaps found in review. Verify read only pytest's output, so a run that timed out (exit 124) or
stopped on a collection error (exit 2) printed no FAILED line and passed; now any exit other than
0 (all passed) or 1 (some failed) rejects the change. The fix step ran Tirion again when the crew was
killed after the fix was saved but before Omega's checkpoint; now it returns at once when the job
already has a fix summary. The reviewer was told to answer "skipped" for skipped jobs, but a rejected
job reaches it as "rejected: ..."; it now answers "skipped" for both.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/night.ts

### edit 1: src/night.ts
find:
```ts
    step("fix", "Run Tirion on the issue in its worktree.", async (job) => {
      await resetWorktree(d.exec, job.dir, d.repo.base);
```
replace:
```ts
    step("fix", "Run Tirion on the issue in its worktree.", async (job) => {
      if (job.fixSummary !== undefined) return "fixed";
      await resetWorktree(d.exec, job.dir, d.repo.base);
```

### edit 2: src/night.ts
find:
```ts
      const t = await d.exec(d.python, ["-m", "pytest", "-q", "-rfE", "-p", "no:cacheprovider"], { cwd: job.dir, timeoutMs: 600_000 });
      const fresh = newFailures(d.baseline, parsePytestFailures(t.stdout));
```
replace:
```ts
      const t = await d.exec(d.python, ["-m", "pytest", "-q", "-rfE", "-p", "no:cacheprovider"], { cwd: job.dir, timeoutMs: 600_000 });
      if (t.code !== 0 && t.code !== 1) {
        d.ledger.append("verified", job.issue.key, { ok: false, reason: `tests did not finish (exit ${t.code})`, ...stat });
        return reject(d, job, `tests did not finish (exit ${t.code})`);
      }
      const fresh = newFailures(d.baseline, parsePytestFailures(t.stdout));
```

### edit 3: src/night.ts
find:
```ts
    "You review one small code change made to fix a SonarQube issue. Reply with one plain sentence that says what the change does. " +
    "If the input says the job was skipped, reply with the single word skipped.",
  model: model.id,
```
replace:
```ts
    "You review one small code change made to fix a SonarQube issue. Reply with one plain sentence that says what the change does. " +
    "If the input starts with skipped or rejected, reply with the single word skipped.",
  model: model.id,
```

