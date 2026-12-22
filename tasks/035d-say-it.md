# 035d show a second try in the log and the report

When verify or the reviewer rejects a fix, it goes back to Tirion once with the reason. A second
rejection is final.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else. Do not commit.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/loop.ts
- src/report.ts

### edit 1: src/loop.ts
find:
```ts
      if (job.merged) merged++;
      if (job.rejected !== undefined) rejected++;
      o.log(`${issue.key}: ${job.merged ? `merged pr ${job.pr}` : `rejected: ${job.rejected}`}`);
    } catch (err) {
      const n = (failures.get(issue.key) ?? 0) + 1;
```
replace:
```ts
      if (job.merged) merged++;
      if (job.rejected !== undefined) rejected++;
      const again = job.feedback === undefined ? "" : `, on the second try (sent back: ${job.feedback})`;
      o.log(`${issue.key}: ${job.merged ? `merged pr ${job.pr}` : `rejected: ${job.rejected}`}${again}`);
    } catch (err) {
      const n = (failures.get(issue.key) ?? 0) + 1;
```

### edit 2: src/report.ts
find:
```ts
    if (e.kind === "failed") wrong.push(`Attempt ${str(e.detail.attempt)} on ${where(e.issueKey)} failed: ${str(e.detail.error)}.`);
  }
  if (wrong.length === 0) wrong.push("Nothing the crew noticed. Its checks can miss things.");
  for (const w of wrong) lines.push(`- ${w}`);
```
replace:
```ts
    if (e.kind === "failed") wrong.push(`Attempt ${str(e.detail.attempt)} on ${where(e.issueKey)} failed: ${str(e.detail.error)}.`);
  }
  for (const e of events) {
    if (e.kind === "sent_back") wrong.push(`The first fix for ${where(e.issueKey)} went back to Tirion: ${str(e.detail.reason)}.`);
  }
  if (wrong.length === 0) wrong.push("Nothing the crew noticed. Its checks can miss things.");
  for (const w of wrong) lines.push(`- ${w}`);
```

acceptance:
- npx tsc --noEmit
