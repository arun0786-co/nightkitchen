# 023 pin only the flagged copy of a repeated line

In the 2026-12-20 tqdm run, `.github/workflows/test.yml` had `uses: docker/login-action@v4` on lines
128 and 133. For the issue on line 128 the model's edit did not land on that line, verify found no
change, and the issue was rejected. The yarl fork repeats several flagged lines up to three times.
The playbook now says other lines may hold the same text and shows how to change line N only.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/fixer.ts
- test/fixer.test.ts

### edit 1: src/fixer.ts
find:
```ts
      return `On the \`uses:\` line for \`${p.action}\`${at}, replace \`@${p.ref}\` with \`@${p.sha} # ${p.ref}\`. Leave every other \`uses:\` line as it is.`;
```
replace:
```ts
      const only = issue.line === null ? "" : ` Other lines may hold the same text; change line ${issue.line} only, for example with \`sed -i '' '${issue.line}s|@${p.ref}|@${p.sha} # ${p.ref}|' ${issue.file}\`.`;
      return `On the \`uses:\` line for \`${p.action}\`${at}, replace \`@${p.ref}\` with \`@${p.sha} # ${p.ref}\`.${only} Leave every other \`uses:\` line as it is.`;
```

### edit 2: test/fixer.test.ts
find:
```ts
    expect(text).toBe(`On the \`uses:\` line for \`mislav/bump-homebrew-formula-action\` at line 21, replace \`@v2\` with \`@${"c".repeat(40)} # v2\`. Leave every other \`uses:\` line as it is.`);
```
replace:
```ts
    const sha = "c".repeat(40);
    expect(text).toBe(`On the \`uses:\` line for \`mislav/bump-homebrew-formula-action\` at line 21, replace \`@v2\` with \`@${sha} # v2\`. Other lines may hold the same text; change line 21 only, for example with \`sed -i '' '21s|@v2|@${sha} # v2|' tests/test_cli.py\`. Leave every other \`uses:\` line as it is.`);
```

## do not
- do not change any other file.
- do not write a whole file.
- do not run git.

## acceptance
- `npx tsc --noEmit` exits 0
- `npx vitest run` passes (108 tests)
