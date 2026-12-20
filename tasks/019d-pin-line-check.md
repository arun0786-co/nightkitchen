# 019d check the fix is on the flagged line, part d

Part d of card 019 (tasks/019-pin-line-check.md has the reasons).

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- test/night.test.ts

### edit 1: test/night.test.ts
find:
```ts
  workflowFile: string;
  prState: string;
};
```
replace:
```ts
  workflowFile: string;
  afterFix: string;
  hunks: string;
  prState: string;
};
```

### edit 2: test/night.test.ts
find:
```ts
    workflowFile: "",
    prState: "OPEN",
```
replace:
```ts
    workflowFile: "",
    afterFix: "",
    hunks: "@@ -3 +3 @@\n",
    prState: "OPEN",
```

### edit 3: test/night.test.ts
find:
```ts
      if (sub === "diff --cached --numstat") return ok({ stdout: w.numstat });
```
replace:
```ts
      if (sub === "diff --cached --numstat") return ok({ stdout: w.numstat });
      if (sub === "diff --cached -U0") return ok({ stdout: w.hunks });
```

### edit 4: test/night.test.ts
find:
```ts
      writeFileSync(resultFile, JSON.stringify({ final_text: "Replaced list(x)[0] with next(iter(x))." }));
```
replace:
```ts
      writeFileSync(resultFile, JSON.stringify({ final_text: "Replaced list(x)[0] with next(iter(x))." }));
      if (w.afterFix !== "") writeFileSync(join(args[args.indexOf("--cd") + 1] ?? "", ".github", "workflows", "tests.yml"), w.afterFix);
```

### edit 5: test/night.test.ts
find:
```ts
    const { d, calls } = setup({ numstat: "1\t1\t.github/workflows/tests.yml\n", workflowFile: "steps:\n  - uses: actions/checkout@v4\n" });
    const job = await runIssue(d, pin);
    expect(job.actionSha).toBe("d".repeat(40));
```
replace:
```ts
    const { d, calls } = setup({
      numstat: "1\t1\t.github/workflows/tests.yml\n",
      workflowFile: "steps:\n  - uses: actions/checkout@v4\n",
      afterFix: `steps:\n  - uses: actions/checkout@${"d".repeat(40)} # v4\n`,
      hunks: "@@ -2 +2 @@\n"
    });
    const job = await runIssue(d, pin);
    expect(job.merged).toBe(true);
    expect(job.pin).toEqual({ action: "actions/checkout", ref: "v4", sha: "d".repeat(40) });
```

### edit 6: test/night.test.ts
find:
```ts
    expect(prompt).toContain("d".repeat(40));
  });
});
```
replace:
```ts
    expect(prompt).toContain("d".repeat(40));
  });

  it("rejects a pin written on another uses line", async () => {
    const pin: SonarIssue = { key: "AZ-3", rule: "githubactions:S7637", file: ".github/workflows/tests.yml", line: 3, message: "pin" };
    const { d } = setup({
      numstat: "1\t1\t.github/workflows/tests.yml\n",
      workflowFile: "steps:\n  - uses: actions/checkout@v4\n  - uses: mislav/bump@v2\n",
      afterFix: `steps:\n  - uses: actions/checkout@${"d".repeat(40)} # v2\n  - uses: mislav/bump@v2\n`,
      hunks: "@@ -3 +3 @@\n"
    });
    const job = await runIssue(d, pin);
    expect(job.rejected).toBe(`line 3 is not mislav/bump@${"d".repeat(40)}`);
  });

  it("rejects a diff that does not change the flagged line", async () => {
    const { d } = setup({ hunks: "@@ -9 +9 @@\n" });
    const job = await runIssue(d, issue);
    expect(job.rejected).toBe("the diff does not change line 3");
  });
});
```

## do not
- do not change any other file.
- do not write a whole file.
- do not run git.

## acceptance
- `npx tsc --noEmit` exits 0
- `npx vitest run` passes (106 tests)
