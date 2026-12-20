# 019a check the fix is on the flagged line, part a

Part a of card 019 (tasks/019-pin-line-check.md has the reasons).

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/fixer.ts
- src/verify.ts

### edit 1: src/fixer.ts
find:
```ts
export type FixContext = { actionSha?: string };
```
replace:
```ts
export type Pin = { action: string; ref: string; sha: string };

export type FixContext = { pin?: Pin };
```

### edit 2: src/fixer.ts
find:
```ts
    case "githubactions:S7637":
      if (!ctx.actionSha) throw new Error("githubactions:S7637 needs the resolved action sha");
      return `On the \`uses:\` line${at}, replace the part after \`@\` with \`${ctx.actionSha}\` and add a trailing comment with the old ref, for example \`uses: actions/checkout@${ctx.actionSha} # v4\`.`;
```
replace:
```ts
    case "githubactions:S7637": {
      const p = ctx.pin;
      if (!p) throw new Error("githubactions:S7637 needs the resolved action sha");
      return `On the \`uses:\` line for \`${p.action}\`${at}, replace \`@${p.ref}\` with \`@${p.sha} # ${p.ref}\`. Leave every other \`uses:\` line as it is.`;
    }
```

### edit 3: src/verify.ts
find:
```ts
export function parsePytestFailures(out: string): string[] {
```
replace:
```ts
export function touchesLine(diffU0: string, line: number): boolean {
  for (const m of diffU0.matchAll(/^@@ -(\d+)(?:,(\d+))? /gm)) {
    const start = Number(m[1]);
    const count = m[2] === undefined ? 1 : Number(m[2]);
    if (count === 0 ? start === line : line >= start && line < start + count) return true;
  }
  return false;
}

export function parsePytestFailures(out: string): string[] {
```

## do not
- do not change any other file.
- do not write a whole file.
- do not run git.

## acceptance
- the files above contain the replace blocks exactly; other files may not typecheck until card 019d is done, that is expected.
