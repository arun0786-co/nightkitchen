# 032b tests for card 032a

A night test kills a job after its PR is open, gives up on it, and checks that the PR is closed, the
worktree removed and one rejection logged with the PR. The loop's give-up test checks that giveUp is
called once with the reason.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- test/night.test.ts
- test/loop.test.ts

### edit 1: test/night.test.ts
find:
```ts
import { Ledger } from "../src/ledger.ts";
import { checkpointPath, newJob, runIssue, steps, type Deps } from "../src/night.ts";
import type { GateStatus, SonarIssue } from "../src/sonar.ts";
```
replace:
```ts
import { Ledger } from "../src/ledger.ts";
import { checkpointPath, giveUp, loadJob, newJob, runIssue, steps, type Deps } from "../src/night.ts";
import type { GateStatus, SonarIssue } from "../src/sonar.ts";
```

### edit 2: test/night.test.ts
find:
```ts

  it("closes the pr when the gate fails", async () => {
```
replace:
```ts

  it("closes the pr and removes the worktree when the crew gives up", async () => {
    const { d, calls, ledger } = setup({ failMergeOnce: true });
    await expect(runIssue(d, issue)).rejects.toThrow();
    await giveUp(d, issue, "gave up after 3 failed attempts");
    expect(count(calls, "gh", "close")).toBe(1);
    expect(loadJob(d.stateDir, issue.key).rejected).toBe("gave up after 3 failed attempts");
    expect(existsSync(loadJob(d.stateDir, issue.key).dir)).toBe(false);
    expect(ledger.read().filter((e) => e.kind === "rejected").map((e) => e.detail)).toEqual([{ reason: "gave up after 3 failed attempts", pr: 5 }]);
  });

  it("closes the pr when the gate fails", async () => {
```

### edit 3: test/loop.test.ts
find:
```ts
    },
    until: c.until,
```
replace:
```ts
    },
    giveUp: async () => {},
    until: c.until,
```

### edit 4: test/loop.test.ts
find:
```ts
    let calls = 0;
    const r = await crewLoop(
```
replace:
```ts
    let calls = 0;
    const gaveUp: string[] = [];
    const r = await crewLoop(
```

### edit 5: test/loop.test.ts
find:
```ts
          throw new Error("model 503");
        }
      })
```
replace:
```ts
          throw new Error("model 503");
        },
        giveUp: async (i, reason) => void gaveUp.push(`${i.key}: ${reason}`)
      })
```

### edit 6: test/loop.test.ts
find:
```ts
    expect(calls).toBe(3);
    expect(r.rejected).toBe(1);
```
replace:
```ts
    expect(calls).toBe(3);
    expect(gaveUp).toEqual(["A: gave up after 3 failed attempts"]);
    expect(r.rejected).toBe(1);
```
