# 029a the reviewer decides

The reviewer agent only wrote a sentence for the PR description and could not stop anything. Now
verify hands it the SonarQube issue (rule, line, file, message) above the diff, and the reviewer
answers `OK:` or `REJECT:` with one sentence. Publish rejects the job on `REJECT` before anything is
pushed, and drops the `OK:` from the note it puts in the PR body. Any other answer goes through as
before, so a reviewer model that ignores the format cannot block good fixes.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/night.ts

### edit 1: src/night.ts
find:
```ts
      save(d, job);
      return job.diff;
    }),
```
replace:
```ts
      save(d, job);
      return `SonarQube issue ${job.issue.rule} on line ${line ?? "?"} of ${job.issue.file}: ${job.issue.message}\n\n${job.diff}`;
    }),
```

### edit 2: src/night.ts
find:
```ts
    step("publish", "Commit, push and open the pull request.", async (job, note) => {
      await commitAndPush(d.exec, job.dir, job.branch, `fix ${job.issue.rule} in ${job.issue.file}`);
```
replace:
```ts
    step("publish", "Commit, push and open the pull request.", async (job, note) => {
      const verdict = /^\s*(OK|REJECT)\b:?\s*/i.exec(note);
      if (verdict?.[1]?.toUpperCase() === "REJECT") return reject(d, job, `reviewer: ${note.slice(verdict[0].length)}`);
      if (verdict) note = note.slice(verdict[0].length);
      await commitAndPush(d.exec, job.dir, job.branch, `fix ${job.issue.rule} in ${job.issue.file}`);
```

### edit 3: src/night.ts
find:
```ts
  instructions:
    "You review one small code change made to fix a SonarQube issue. Reply with one plain sentence that says what the change does. " +
    "If the input starts with skipped or rejected, reply with the single word skipped.",
```
replace:
```ts
  instructions:
    "You review one small code change made to fix the SonarQube issue named at the top of the input. " +
    "If the change fixes that issue and changes nothing else, reply OK: and one plain sentence that says what the change does. " +
    "If it does not fix the issue, or also changes something else, reply REJECT: and one plain sentence that says why. " +
    "If the input starts with skipped or rejected, reply with the single word skipped.",
```

