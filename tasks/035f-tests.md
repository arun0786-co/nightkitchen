# 035f tests for the send-back

When verify or the reviewer rejects a fix, it goes back to Tirion once with the reason. A second
rejection is final.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else. Do not commit.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- test/night.test.ts
- test/loop.test.ts
- test/report.test.ts

### edit 1: test/night.test.ts
find:
```ts
import type { Exec, ExecResult } from "../src/exec.ts";
import { Ledger } from "../src/ledger.ts";
import { checkpointPath, giveUp, loadJob, newJob, runIssue, steps, type Deps } from "../src/night.ts";
import type { GateStatus, SonarIssue } from "../src/sonar.ts";

```
replace:
```ts
import type { Exec, ExecResult } from "../src/exec.ts";
import { Ledger } from "../src/ledger.ts";
import { checkpointPath, giveUp, jobPath, loadJob, newJob, runIssue, steps, type Deps } from "../src/night.ts";
import type { GateStatus, SonarIssue } from "../src/sonar.ts";

```

### edit 2: test/night.test.ts
find:
```ts
  });

  it("gives the reviewer the issue and drops OK from the pr note", async () => {
    const { d, calls } = setup();
```
replace:
```ts
  });

  it("sends a rejected fix back to tirion once with the reason and merges the second one", async () => {
    const { d, calls, ledger } = setup();
    let n = 0;
    d.model = functionModel({ id: "reviewer-model", respond: () => (n++ === 0 ? "REJECT: it also changes line 9." : "OK: Good.") });
    const job = await runIssue(d, issue);
    expect(job.merged).toBe(true);
    const prompts = calls.filter((c) => c.cmd === "tirion").map((c) => c.args[c.args.indexOf("--prompt") + 1]);
    expect(prompts).toHaveLength(2);
    expect(prompts[0]).not.toContain("sent back");
    expect(prompts[1]).toContain("your last fix for this issue was sent back: reviewer: it also changes line 9.");
    const kinds = ledger.read().map((e) => e.kind);
    expect(kinds).toEqual(["picked", "fixed", "verified", "sent_back", "picked", "fixed", "verified", "pr_opened", "gate", "merged"]);
    expect(count(calls, "gh", "create")).toBe(1);
  });

  it("rejects the second bad fix for good", async () => {
    const { d, calls, ledger } = setup({ numstat: "25\t0\ttests/test_cli.py\n" });
    expect((await runIssue(d, issue)).rejected).toBe("25 added lines, limit 19");
    expect(calls.filter((c) => c.cmd === "tirion")).toHaveLength(2);
    expect(ledger.read().filter((e) => e.kind === "sent_back")).toHaveLength(1);
    expect(ledger.finished().has(issue.key)).toBe(true);
  });

  it("starts afresh when the crew died between dropping the checkpoint and the second try", async () => {
    const { d, ledger } = setup();
    const job = newJob(d, issue);
    writeFileSync(jobPath(d.stateDir, issue.key), JSON.stringify({ ...job, rejected: "too big", sentBack: true }));
    expect((await runIssue(d, issue)).merged).toBe(true);
    expect(ledger.read().filter((e) => e.kind === "merged")).toHaveLength(1);
  });

  it("gives the reviewer the issue and drops OK from the pr note", async () => {
    const { d, calls } = setup();
```

### edit 3: test/loop.test.ts
find:
```ts

describe("crewLoop", () => {
  it("never sleeps past the deadline", async () => {
    const { stateDir, ledger } = setup();
```
replace:
```ts

describe("crewLoop", () => {
  it("logs why a merged fix needed a second try", async () => {
    const { stateDir, ledger } = setup();
    const lines: string[] = [];
    const runIssue = async (i: SonarIssue): Promise<Job> => {
      ledger.append("merged", i.key, { pr: 7 });
      return { issue: i, branch: "b", dir: "/w", merged: true, pr: 7, feedback: "too big" };
    };
    await crewLoop(opts({ stateDir, ledger, listIssues: async () => [issue("A")], runIssue, exitWhenIdle: true, log: (m) => lines.push(m) }));
    expect(lines).toContain("A: merged pr 7, on the second try (sent back: too big)");
  });

  it("never sleeps past the deadline", async () => {
    const { stateDir, ledger } = setup();
```

### edit 4: test/report.test.ts
find:
```ts
  });

  it("says nothing went wrong on a clean night", () => {
    const r = morningReport([ev("2026-12-20T18:00:00.000Z", "boot", "-")], url);
```
replace:
```ts
  });

  it("says when a fix went back to tirion", () => {
    const r = morningReport(
      [
        ev("2026-12-20T18:00:00.000Z", "picked", "A", { rule: "python:S9152", file: "a.py", line: 9 }),
        ev("2026-12-20T18:01:00.000Z", "sent_back", "A", { reason: "the file lost its final newline" })
      ],
      url
    );
    expect(r).toContain("- The first fix for python:S9152 in `a.py`:9 went back to Tirion: the file lost its final newline.\n");
  });

  it("says nothing went wrong on a clean night", () => {
    const r = morningReport([ev("2026-12-20T18:00:00.000Z", "boot", "-")], url);
```

acceptance:
- npx tsc --noEmit
