# 034f tests for cards 034c and 034d

Tests for failed attempts across a restart and the new report wording.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else. Do not commit.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- test/loop.test.ts
- test/report.test.ts

### edit 1: test/loop.test.ts
find:
```ts
  });

  it("gives up on an issue after three failed attempts", async () => {
    const { stateDir, ledger } = setup();
```
replace:
```ts
  });

  it("counts attempts that failed before a restart", async () => {
    const { stateDir, ledger } = setup();
    ledger.append("failed", "A", { attempt: 1 });
    ledger.append("failed", "A", { attempt: 2 });
    const gaveUp: string[] = [];
    const giveUp = async (i: SonarIssue) => void gaveUp.push(i.key);
    const runIssue = async () => {
      throw new Error("still broken");
    };
    await crewLoop(opts({ stateDir, ledger, listIssues: async () => [issue("A")], runIssue, giveUp }));
    expect(gaveUp).toEqual(["A"]);
  });

  it("gives up on an issue after three failed attempts", async () => {
    const { stateDir, ledger } = setup();
```

### edit 2: test/report.test.ts
find:
```ts
    const r = morningReport([ev("2026-12-20T18:00:00.000Z", "boot", "-")], url);
    expect(r).toContain("## merged\n\nNone.");
    expect(r).toContain("## what went wrong\n\n- Nothing.\n");
  });
});
```
replace:
```ts
    const r = morningReport([ev("2026-12-20T18:00:00.000Z", "boot", "-")], url);
    expect(r).toContain("## merged\n\nNone.");
    expect(r).toContain("## what went wrong\n\n- Nothing the crew noticed. Its checks can miss things.\n");
  });
});
```

acceptance:
- npx tsc --noEmit
