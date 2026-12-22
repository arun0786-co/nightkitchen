# 034a reject edits the rule did not ask for

rich PR #10 changed a print format and dropped the final newline, and no check caught it. Verify now
rejects a change that loses the final newline or, for python rules, brings in a new number.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else. Do not commit.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/verify.ts

### edit 1: src/verify.ts
find:
```ts
}

export function parsePytestFailures(out: string): string[] {
  const ids = new Set<string>();
```
replace:
```ts
}

// an edit the rule did not ask for: a lost final newline, or (python rules) a number that was not on the changed lines
export function strayEdit(diffU0: string, rule: string): string {
  if (/^\+.*\n\\ No newline/m.test(diffU0) && !/^-.*\n\\ No newline/m.test(diffU0)) return "the file lost its final newline";
  if (!rule.startsWith("python:")) return "";
  const numbers = (sign: string) => {
    const lines = diffU0.split("\n").filter((l) => l.startsWith(sign) && !l.startsWith(sign.repeat(3)));
    return lines.flatMap((l) => l.slice(1).match(/(?<![\w.])\d[\w.]*|\.\d+\w*/g) ?? []);
  };
  const before = new Set(numbers("-"));
  const added = numbers("+").find((n) => !before.has(n));
  return added === undefined ? "" : `the fix introduces the number ${added}`;
}

export function parsePytestFailures(out: string): string[] {
  const ids = new Set<string>();
```

acceptance:
- npx tsc --noEmit
