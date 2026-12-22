# 034b no verdict means no pull request

A reviewer answer without OK or REJECT counted as approval. Now it rejects. Verify also calls the
stray edit check from card 034a.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else. Do not commit.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/night.ts

### edit 1: src/night.ts
find:
```ts
import type { Ledger } from "./ledger.ts";
import type { GateStatus, SonarIssue } from "./sonar.ts";
import { judgeDiff, newFailures, parsePytestFailures, touchesLine } from "./verify.ts";

export type Deps = {
```
replace:
```ts
import type { Ledger } from "./ledger.ts";
import type { GateStatus, SonarIssue } from "./sonar.ts";
import { judgeDiff, newFailures, parsePytestFailures, strayEdit, touchesLine } from "./verify.ts";

export type Deps = {
```

### edit 2: src/night.ts
find:
```ts
      }
      const line = job.issue.line;
      let wrong = "";
      if (line !== null && !touchesLine((await d.exec("git", ["diff", "--cached", "-U0"], { cwd: job.dir })).stdout, line)) {
        wrong = `the diff does not change line ${line}`;
      } else if (job.pin !== undefined) {
```
replace:
```ts
      }
      const line = job.issue.line;
      const diffU0 = (await d.exec("git", ["diff", "--cached", "-U0"], { cwd: job.dir })).stdout;
      let wrong = strayEdit(diffU0, job.issue.rule);
      if (line !== null && !touchesLine(diffU0, line)) {
        wrong = `the diff does not change line ${line}`;
      } else if (job.pin !== undefined) {
```

### edit 3: src/night.ts
find:
```ts

    step("publish", "Commit, push and open the pull request.", async (job, note) => {
      const verdict = /^\s*(OK|REJECT)\b:?\s*/i.exec(note);
      if (verdict?.[1]?.toUpperCase() === "REJECT") return reject(d, job, `reviewer: ${note.slice(verdict[0].length)}`);
      if (verdict) note = note.slice(verdict[0].length);
      await commitAndPush(d.exec, job.dir, job.branch, `fix ${job.issue.rule} in ${job.issue.file}`);
      const body = [
```
replace:
```ts

    step("publish", "Commit, push and open the pull request.", async (job, note) => {
      const verdict = /^[\s*_`"]*(OK|REJECT)\b[\s*_`":.]*/i.exec(note);
      if (!verdict) return reject(d, job, "the reviewer gave no verdict");
      note = note.slice(verdict[0].length);
      if (verdict[1]?.toUpperCase() === "REJECT") return reject(d, job, `reviewer: ${note}`);
      await commitAndPush(d.exec, job.dir, job.branch, `fix ${job.issue.rule} in ${job.issue.file}`);
      const body = [
```

acceptance:
- npx tsc --noEmit
