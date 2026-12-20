# 027 declare the steps idempotent, no tool journal

Every restart printed Omega's warning `OMEGA_WORKFLOW_TOOL_JOURNAL_ABSENT` ("tool calls re-run on
resume"). Re-running is what the crew wants: each step reads the job record first and skips work
already done, and a merge or rejection is logged once. An Omega tool journal would replay a finished
step, but it refuses to resume a step that was killed halfway, and the plug test kills the crew
halfway on purpose. So the steps now say what they are (`annotations: { idempotent: true }`) and the
runner turns the journal off on purpose (`journal: false`), which also ends the warning.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/night.ts
- test/night.test.ts

### edit 1: src/night.ts
find:
```ts
      inputSchema: { key: "string", note: "string" },
      execute: async ({ key, note }: { key: string; note?: string }): Promise<string> => {
```
replace:
```ts
      inputSchema: { key: "string", note: "string" },
      annotations: { idempotent: true },
      execute: async ({ key, note }: { key: string; note?: string }): Promise<string> => {
```

### edit 2: src/night.ts
find:
```ts
    agents: [reviewerSpec(d.model)],
    onEvent: (event) => {
```
replace:
```ts
    agents: [reviewerSpec(d.model)],
    // no tool journal: a journal refuses to resume a step that was killed halfway, and the crew is
    // killed halfway on purpose. Each step reads the job record first and skips work already done.
    journal: false,
    onEvent: (event) => {
```

### edit 3: test/night.test.ts
find:
```ts
import { Ledger } from "../src/ledger.ts";
import { checkpointPath, runIssue, type Deps } from "../src/night.ts";
import type { GateStatus, SonarIssue } from "../src/sonar.ts";
```
replace:
```ts
import { Ledger } from "../src/ledger.ts";
import { checkpointPath, runIssue, steps, type Deps } from "../src/night.ts";
import type { GateStatus, SonarIssue } from "../src/sonar.ts";
```

### edit 4: test/night.test.ts
find:
```ts

  it("rejects a diff over the limit before any pr", async () => {
```
replace:
```ts

  it("declares every step idempotent and runs without the tool journal warning", async () => {
    const { d } = setup();
    expect(steps(d).map((t) => t.annotations?.idempotent)).toEqual([true, true, true, true, true, true]);
    const codes: string[] = [];
    const listen = (w: Error & { code?: string }) => codes.push(w.code ?? "");
    process.on("warning", listen);
    await runIssue(d, issue);
    await new Promise((r) => setTimeout(r, 10));
    process.off("warning", listen);
    expect(codes).not.toContain("OMEGA_WORKFLOW_TOOL_JOURNAL_ABSENT");
  });

  it("rejects a diff over the limit before any pr", async () => {
```
