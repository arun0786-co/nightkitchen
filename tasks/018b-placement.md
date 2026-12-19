# 018b placement fix

Card 018 was applied with two differences from the card. Fix exactly these, change nothing else.

1. src/git.ts: the function `remoteHead` is at the end of the file. Move it, unchanged, to just before
   `export async function prepareWorktree(`, followed by one blank line. Remove it (and the blank line
   before it) from the end of the file, so the file ends with the closing `}` of the previous function
   and a newline.
2. test/sonar.test.ts: the file does not end with a newline. Add one newline after the final `});`.

## files allowed
- src/git.ts
- test/sonar.test.ts

## do not
- do not change any other file.
- do not run git.

## acceptance
- `npx tsc --noEmit` exits 0
- `npx vitest run` passes (100 tests)
