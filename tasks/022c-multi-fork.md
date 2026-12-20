# 022c several forks in one night, part c: test

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- test/loop.test.ts

### edit 1: test/loop.test.ts
find:
```ts
    expect(logs).toEqual(["no open issue on the allowlist; waiting"]);
  });
```
replace:
```ts
    expect(logs).toEqual(["no open issue on the allowlist; waiting"]);
  });

  it("exits when nothing is left and exitWhenIdle is set", async () => {
    const { stateDir, ledger } = setup();
    const logs: string[] = [];
    let slept = 0;
    await crewLoop(opts({ stateDir, ledger, log: (m) => logs.push(m), sleep: async () => { slept++; }, exitWhenIdle: true }));
    expect(logs).toEqual(["no open issue on the allowlist; done"]);
    expect(slept).toBe(0);
  });
```

## do not
- do not change any other file.
- do not write a whole file.
- do not run git.

## acceptance
- `npx tsc --noEmit` exits 0
- `npx vitest run` passes (108 tests)
