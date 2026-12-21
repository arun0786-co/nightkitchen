# 031b test for card 031a

A new test runs the report command on a ledger and crew log that hold an older run, and checks that
only this launch's events and log lines are written, under the launch date.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- test/report.test.ts

### edit 1: test/report.test.ts
find:
```ts
import { describe, expect, it } from "vitest";
```
replace:
```ts
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
```

### edit 2: test/report.test.ts
find:
```ts
    expect(r).toContain("## what went wrong\n\n- Nothing.\n");
  });
});
```
replace:
```ts
    expect(r).toContain("## what went wrong\n\n- Nothing.\n");
  });
});

const cli = resolve("src/cli/report.ts");

describe("report cli", () => {
  it("writes only this launch's events and log lines to the launch date", () => {
    const cwd = mkdtempSync(join(tmpdir(), "nk-report-"));
    const state = join(cwd, "state", "yarl");
    mkdirSync(state, { recursive: true });
    const old = { at: "2026-12-20T17:30:00.000Z", kind: "merged", issueKey: "A", detail: { pr: 1 } };
    const now = { at: "2026-12-21T03:40:25.387Z", kind: "boot", issueKey: "-", detail: {} };
    writeFileSync(join(state, "events.jsonl"), [old, now].map((e) => JSON.stringify(e) + "\n").join(""));
    writeFileSync(join(state, "crew.log"), "2026-12-20T17:30:00Z merged pr 1\nwrote runs/2026-12-20/yarl/morning-report.md\n2026-12-21T03:40:25.387Z crew 1 up\n");
    execFileSync(process.execPath, [cli, "2026-12-21", "2026-12-21T03:40:24Z"], { cwd, env: { ...process.env, NK_STATE: state } });
    const dir = join(cwd, "runs", "2026-12-21", "yarl");
    expect(readFileSync(join(dir, "events.jsonl"), "utf8")).toBe(JSON.stringify(now) + "\n");
    expect(readFileSync(join(dir, "crew.log"), "utf8")).toBe("2026-12-21T03:40:25.387Z crew 1 up\n");
    expect(readFileSync(join(dir, "morning-report.md"), "utf8")).toContain("Merged 0, rejected 0, crew starts 1");
  });
});
```
