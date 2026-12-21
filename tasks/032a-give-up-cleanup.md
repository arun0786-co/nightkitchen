# 032a close the job when the crew gives up

After three failed attempts the loop only wrote "rejected" to the ledger: an open PR stayed open and
the worktree stayed on disk. The loop now calls giveUp, which rejects the job the same way every step
does (close the PR, save the job, remove the worktree, log once). If that cleanup fails, the loop
logs it and still writes the rejection once.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/night.ts
- src/loop.ts
- src/crew.ts

### edit 1: src/night.ts
find:
```ts
  return loadJob(d.stateDir, issue.key);
}
```
replace:
```ts
  return loadJob(d.stateDir, issue.key);
}

export async function giveUp(d: Deps, issue: SonarIssue, reason: string): Promise<void> {
  if (!existsSync(jobPath(d.stateDir, issue.key))) newJob(d, issue);
  await reject(d, loadJob(d.stateDir, issue.key), reason);
}
```

### edit 2: src/loop.ts
find:
```ts
  runIssue: (issue: SonarIssue) => Promise<Job>;
  until: Date;
```
replace:
```ts
  runIssue: (issue: SonarIssue) => Promise<Job>;
  giveUp: (issue: SonarIssue, reason: string) => Promise<void>;
  until: Date;
```

### edit 3: src/loop.ts
find:
```ts
      if (n >= maxFailures) {
        o.ledger.append("rejected", issue.key, { reason: `gave up after ${n} failed attempts` });
        rejected++;
```
replace:
```ts
      if (n >= maxFailures) {
        const reason = `gave up after ${n} failed attempts`;
        await o.giveUp(issue, reason).catch((e) => o.log(`${issue.key}: could not close the rejected job: ${String(e)}`));
        if (!o.ledger.finished().has(issue.key)) o.ledger.append("rejected", issue.key, { reason });
        rejected++;
```

### edit 4: src/crew.ts
find:
```ts
import { remoteHead } from "./git.ts";
import { runIssue, type Deps } from "./night.ts";
import { Sonar } from "./sonar.ts";
```
replace:
```ts
import { remoteHead } from "./git.ts";
import { giveUp, runIssue, type Deps } from "./night.ts";
import { Sonar } from "./sonar.ts";
```

### edit 5: src/crew.ts
find:
```ts
  runIssue: (issue) => runIssue(d, issue),
  until,
```
replace:
```ts
  runIssue: (issue) => runIssue(d, issue),
  giveUp: (issue, reason) => giveUp(d, issue, reason),
  until,
```
