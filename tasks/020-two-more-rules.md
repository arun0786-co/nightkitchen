# 020 two more rules for night 2

Night 1 finished the allowlist by 02:01. Two of the fork's open issues have a fix of one or two
mechanical lines:

- python:S9152 in extras/scripts/generate_man_pages.py: a `@contextmanager` generator runs cleanup
  after `yield`, which is skipped if the body raises. Fix: try/finally around the yield.
- python:S4830 in httpie/internal/update_warnings.py: `requests.get(..., verify=False)`. Fix: drop
  `verify=False`.

docker:S7029 leaves the allowlist: its only open issue is `ADD . /app`, and night 1 showed that
`COPY . /app` raises a new critical issue (docker:S6470), so the gate rejects every fix.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/fixer.ts
- test/fixer.test.ts
- test/loop.test.ts

### edit 1: src/fixer.ts
find:
```ts
  "python:S6903",
  "docker:S7029",
  "docker:S6500",
  "githubactions:S7637"
];
```
replace:
```ts
  "python:S6903",
  "docker:S6500",
  "githubactions:S7637",
  "python:S9152",
  "python:S4830"
];
```

### edit 2: src/fixer.ts
find:
```ts
    default:
      throw new Error(`no playbook for ${issue.rule}`);
```
replace:
```ts
    case "python:S9152":
      return `The generator's cleanup after \`yield\`${at} is skipped when the caller's code raises. Put the \`yield\` in a \`try:\` block and move the statements after it, in the same function, into a \`finally:\` block. Keep the statements themselves unchanged.`;
    case "python:S4830":
      return `Remove the \`verify=False\` argument from the call${at}, so the default certificate check is used. Change nothing else on the line.`;
    default:
      throw new Error(`no playbook for ${issue.rule}`);
```

### edit 3: test/fixer.test.ts
find:
```ts
    expect(() => playbook(issue("python:S4830"))).toThrow("no playbook for python:S4830");
```
replace:
```ts
    expect(() => playbook(issue("python:S930"))).toThrow("no playbook for python:S930");
```

### edit 4: test/fixer.test.ts
find:
```ts
  it("refuses an unknown rule", () => {
```
replace:
```ts
  it("tells the model to drop verify=False", () => {
    expect(playbook(issue("python:S4830", 44))).toBe("Remove the `verify=False` argument from the call at line 44, so the default certificate check is used. Change nothing else on the line.");
  });

  it("refuses an unknown rule", () => {
```

### edit 5: test/loop.test.ts
find:
```ts
        listIssues: async () => [issue("B"), issue("X", "python:S4830"), issue("A")],
```
replace:
```ts
        listIssues: async () => [issue("B"), issue("X", "python:S930"), issue("A")],
```

## do not
- do not change any other file.
- do not write a whole file. make each edit as one find-and-replace of exactly the find text, so every other line stays byte for byte as it was (indentation, final newline).
- do not leave out or reorder any line of a replace block.
- do not run git.

## acceptance
- `npx tsc --noEmit` exits 0
- `npx vitest run` passes (107 tests)
