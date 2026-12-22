# 035a tell tirion why its last fix was sent back

When verify or the reviewer rejects a fix, it goes back to Tirion once with the reason. A second
rejection is final. This card adds the ledger event and the line in the prompt.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else. Do not commit.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/ledger.ts
- src/fixer.ts

### edit 1: src/ledger.ts
find:
```ts
  | "fixed"
  | "verified"
  | "pr_opened"
  | "gate"
```
replace:
```ts
  | "fixed"
  | "verified"
  | "sent_back"
  | "pr_opened"
  | "gate"
```

### edit 2: src/fixer.ts
find:
```ts
export type Pin = { action: string; ref: string; sha: string };

export type FixContext = { pin?: Pin };

export function playbook(issue: SonarIssue, ctx: FixContext = {}): string {
```
replace:
```ts
export type Pin = { action: string; ref: string; sha: string };

export type FixContext = { pin?: Pin; feedback?: string };

export function playbook(issue: SonarIssue, ctx: FixContext = {}): string {
```

### edit 3: src/fixer.ts
find:
```ts
    `what to do: ${playbook(issue, ctx)}`,
    "",
    "rules:",
    `- edit only ${issue.file}. do not create, delete or rename files.`,
```
replace:
```ts
    `what to do: ${playbook(issue, ctx)}`,
    "",
    ...(ctx.feedback === undefined ? [] : [`your last fix for this issue was sent back: ${ctx.feedback.slice(0, 300)}. do not repeat that.`, ""]),
    "rules:",
    `- edit only ${issue.file}. do not create, delete or rename files.`,
```

acceptance:
- npx tsc --noEmit
