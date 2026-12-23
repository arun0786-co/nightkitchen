# 038a a note may not claim what the facts do not say

Night 3's note said SonarQube was green on three projects. The editor was never told that, and their main
branches fail the gate on coverage.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else. Do not commit.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/editor.ts

### edit 1: src/editor.ts
find:
```ts
  if (word) return `it says "${word[0]}", use a placeholder or leave it out`;
```
replace:
```ts
  if (word) return `it says "${word[0]}", use a placeholder or leave it out`;
  const state = /\b(green|gates?|pass(?:ed|es|ing)?|healthy|coverage)\b/i.exec(text);
  if (state) return `it says "${state[0]}", and the facts do not cover that`;
```

acceptance:
- npx tsc --noEmit
- npx vitest run test/editor.test.ts
