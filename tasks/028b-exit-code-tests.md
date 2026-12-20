# 028b tests for card 028a

The fake python now returns an exit code taken from the test world (default 1, as before). New
tests: a test run that exits 2 or 124 is rejected before any pull request, and running the fix step
twice calls Tirion once.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- test/night.test.ts

### edit 1: test/night.test.ts
find:
```ts
import { Ledger } from "../src/ledger.ts";
import { checkpointPath, runIssue, steps, type Deps } from "../src/night.ts";
import type { GateStatus, SonarIssue } from "../src/sonar.ts";
```
replace:
```ts
import { Ledger } from "../src/ledger.ts";
import { checkpointPath, newJob, runIssue, steps, type Deps } from "../src/night.ts";
import type { GateStatus, SonarIssue } from "../src/sonar.ts";
```

### edit 2: test/night.test.ts
find:
```ts
  prState: string;
};
```
replace:
```ts
  prState: string;
  pytestCode: number;
};
```

### edit 3: test/night.test.ts
find:
```ts
    prState: "OPEN",
    ...over
```
replace:
```ts
    prState: "OPEN",
    pytestCode: 1,
    ...over
```

### edit 4: test/night.test.ts
find:
```ts
    }
    if (cmd === "python") return ok({ code: 1, stdout: w.pytest });
    if (cmd === "gh") {
```
replace:
```ts
    }
    if (cmd === "python") return ok({ code: w.pytestCode, stdout: w.pytest });
    if (cmd === "gh") {
```

### edit 5: test/night.test.ts
find:
```ts

  it("tries the next model when tirion fails on one", async () => {
```
replace:
```ts

  it.each([2, 124])("rejects when the test run exits %i", async (code) => {
    const { d, calls } = setup({ pytestCode: code, pytest: "" });
    expect((await runIssue(d, issue)).rejected).toBe(`tests did not finish (exit ${code})`);
    expect(count(calls, "gh", "create")).toBe(0);
  });

  it("does not run tirion again when the fix step reruns after a kill", async () => {
    const { d, calls } = setup();
    newJob(d, issue);
    const [prepare, fix] = steps(d);
    await prepare?.execute({ key: issue.key, note: "" }, {} as never);
    await fix?.execute({ key: issue.key, note: "" }, {} as never);
    expect(await fix?.execute({ key: issue.key, note: "" }, {} as never)).toBe("fixed");
    expect(calls.filter((c) => c.cmd === "tirion")).toHaveLength(1);
  });

  it("tries the next model when tirion fails on one", async () => {
```

