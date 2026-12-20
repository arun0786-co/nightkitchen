# 019b check the fix is on the flagged line, part b

Part b of card 019 (tasks/019-pin-line-check.md has the reasons).

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/night.ts

### edit 1: src/night.ts
find:
```ts
import { fixPrompt, parseUses, runFix, type FixResult } from "./fixer.ts";
```
replace:
```ts
import { fixPrompt, parseUses, runFix, type FixResult, type Pin } from "./fixer.ts";
```

### edit 2: src/night.ts
find:
```ts
import { judgeDiff, newFailures, parsePytestFailures } from "./verify.ts";
```
replace:
```ts
import { judgeDiff, newFailures, parsePytestFailures, touchesLine } from "./verify.ts";
```

### edit 3: src/night.ts
find:
```ts
  actionSha?: string;
```
replace:
```ts
  pin?: Pin;
```

### edit 4: src/night.ts
find:
```ts
      if (job.issue.rule === "githubactions:S7637" && job.actionSha === undefined) {
        const uses = parseUses(readFileSync(join(job.dir, job.issue.file), "utf8"), job.issue.line ?? 0);
        if (!uses) return reject(d, job, "no uses: line to pin");
        job.actionSha = await actionSha(d.exec, d.repo, uses.action, uses.ref);
```
replace:
```ts
      if (job.issue.rule === "githubactions:S7637" && job.pin === undefined) {
        const uses = parseUses(readFileSync(join(job.dir, job.issue.file), "utf8"), job.issue.line ?? 0);
        if (!uses) return reject(d, job, "no uses: line to pin");
        job.pin = { ...uses, sha: await actionSha(d.exec, d.repo, uses.action, uses.ref) };
```

### edit 5: src/night.ts
find:
```ts
      const prompt = fixPrompt(job.issue, job.actionSha === undefined ? {} : { actionSha: job.actionSha });
```
replace:
```ts
      const prompt = fixPrompt(job.issue, job.pin === undefined ? {} : { pin: job.pin });
```

### edit 6: src/night.ts
find:
```ts
      const verdict = judgeDiff(stat, job.issue.file);
      if (!verdict.ok) {
        d.ledger.append("verified", job.issue.key, { ok: false, reason: verdict.reason, ...stat });
        return reject(d, job, verdict.reason);
      }
```
replace:
```ts
      const verdict = judgeDiff(stat, job.issue.file);
      if (!verdict.ok) {
        d.ledger.append("verified", job.issue.key, { ok: false, reason: verdict.reason, ...stat });
        return reject(d, job, verdict.reason);
      }
      const line = job.issue.line;
      let wrong = "";
      if (line !== null && !touchesLine((await d.exec("git", ["diff", "--cached", "-U0"], { cwd: job.dir })).stdout, line)) {
        wrong = `the diff does not change line ${line}`;
      } else if (job.pin !== undefined) {
        const now = parseUses(readFileSync(join(job.dir, job.issue.file), "utf8"), line ?? 0);
        if (now?.action !== job.pin.action || now.ref !== job.pin.sha) wrong = `line ${line} is not ${job.pin.action}@${job.pin.sha}`;
      }
      if (wrong !== "") {
        d.ledger.append("verified", job.issue.key, { ok: false, reason: wrong, ...stat });
        return reject(d, job, wrong);
      }
```

## do not
- do not change any other file.
- do not write a whole file.
- do not run git.

## acceptance
- the files above contain the replace blocks exactly; other files may not typecheck until card 019d is done, that is expected.
