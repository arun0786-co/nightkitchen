# 018c whitespace

Two whitespace fixes, nothing else.

1. test/sonar.test.ts lines 10, 11 and 12 are three empty lines between the closing `}` of
   `fakeFetch` and `describe("Sonar.issues", () => {`. Delete lines 11 and 12 so exactly one empty
   line is left there.
2. src/git.ts does not end with a newline. Add one newline after the final `}`.

## files allowed
- test/sonar.test.ts
- src/git.ts

## do not
- do not change any other file or any other line.
- do not run git.
