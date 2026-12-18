# 004 exec and verify

A command runner with a timeout, and the verifier's pure rules: the diff limit and the pytest
baseline comparison. Write each file below with exactly this content. Create no other files.

## files allowed
- src/exec.ts
- src/verify.ts
- test/exec.test.ts
- test/verify.test.ts

## src/exec.ts
```ts
import { spawn } from "node:child_process";

export type ExecResult = { code: number; stdout: string; stderr: string };
export type ExecOptions = { cwd: string; env?: NodeJS.ProcessEnv; timeoutMs?: number };
export type Exec = (cmd: string, args: string[], opts: ExecOptions) => Promise<ExecResult>;

export const realExec: Exec = (cmd, args, opts) =>
  new Promise((resolve) => {
    const child = spawn(cmd, args, { cwd: opts.cwd, env: opts.env ?? process.env, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    child.stdout.on("data", (d: Buffer) => (stdout += d.toString()));
    child.stderr.on("data", (d: Buffer) => (stderr += d.toString()));
    const timer = opts.timeoutMs
      ? setTimeout(() => {
          timedOut = true;
          child.kill("SIGKILL");
        }, opts.timeoutMs)
      : undefined;
    child.on("error", (err) => {
      if (timer) clearTimeout(timer);
      resolve({ code: 127, stdout, stderr: stderr + String(err) });
    });
    child.on("close", (code) => {
      if (timer) clearTimeout(timer);
      resolve({ code: timedOut ? 124 : (code ?? 1), stdout, stderr });
    });
  });
```

## src/verify.ts
```ts
export type DiffStat = { files: string[]; added: number; removed: number };

export function parseNumstat(out: string): DiffStat {
  const files: string[] = [];
  let added = 0;
  let removed = 0;
  for (const line of out.split("\n")) {
    const [a, r, file] = line.split("\t");
    if (!file) continue;
    files.push(file);
    added += Number(a) || 0;
    removed += Number(r) || 0;
  }
  return { files, added, removed };
}

export function judgeDiff(stat: DiffStat, issueFile: string, maxAdded = 19): { ok: boolean; reason: string } {
  if (stat.files.length === 0) return { ok: false, reason: "no change" };
  if (stat.files.length > 1 || stat.files[0] !== issueFile) return { ok: false, reason: `touched ${stat.files.join(", ")}, only ${issueFile} allowed` };
  if (stat.added > maxAdded) return { ok: false, reason: `${stat.added} added lines, limit ${maxAdded}` };
  return { ok: true, reason: "ok" };
}

export function parsePytestFailures(out: string): string[] {
  const ids = new Set<string>();
  for (const line of out.split("\n")) {
    const m = /^(FAILED|ERROR) (\S+)/.exec(line);
    if (m?.[2]) ids.add(m[2]);
  }
  return [...ids].sort();
}

export function newFailures(baseline: string[], now: string[]): string[] {
  const known = new Set(baseline);
  return now.filter((id) => !known.has(id));
}
```

## test/exec.test.ts
```ts
import { tmpdir } from "node:os";
import { describe, expect, it } from "vitest";
import { realExec } from "../src/exec.ts";

describe("realExec", () => {
  it("captures stdout and the exit code", async () => {
    const r = await realExec("node", ["-e", "process.stdout.write('hi'); process.exit(3)"], { cwd: tmpdir() });
    expect(r).toEqual({ code: 3, stdout: "hi", stderr: "" });
  });

  it("captures stderr", async () => {
    const r = await realExec("node", ["-e", "process.stderr.write('oops')"], { cwd: tmpdir() });
    expect(r.code).toBe(0);
    expect(r.stderr).toBe("oops");
  });

  it("kills a command past its timeout and returns 124", async () => {
    const r = await realExec("node", ["-e", "setTimeout(() => {}, 10000)"], { cwd: tmpdir(), timeoutMs: 200 });
    expect(r.code).toBe(124);
  });

  it("returns 127 when the command does not exist", async () => {
    const r = await realExec("nk-no-such-command", [], { cwd: tmpdir() });
    expect(r.code).toBe(127);
  });
});
```

## test/verify.test.ts
```ts
import { describe, expect, it } from "vitest";
import { judgeDiff, newFailures, parseNumstat, parsePytestFailures } from "../src/verify.ts";

describe("parseNumstat", () => {
  it("sums added and removed lines over files", () => {
    expect(parseNumstat("3\t1\ttests/a.py\n2\t0\thttpie/b.py\n")).toEqual({ files: ["tests/a.py", "httpie/b.py"], added: 5, removed: 1 });
  });

  it("counts binary files as zero lines", () => {
    expect(parseNumstat("-\t-\timg.png\n")).toEqual({ files: ["img.png"], added: 0, removed: 0 });
  });

  it("reads empty output as no change", () => {
    expect(parseNumstat("")).toEqual({ files: [], added: 0, removed: 0 });
  });
});

describe("judgeDiff", () => {
  it("accepts a small change to the issue's file", () => {
    expect(judgeDiff({ files: ["a.py"], added: 19, removed: 4 }, "a.py")).toEqual({ ok: true, reason: "ok" });
  });

  it("rejects no change", () => {
    expect(judgeDiff({ files: [], added: 0, removed: 0 }, "a.py").reason).toBe("no change");
  });

  it("rejects another file", () => {
    expect(judgeDiff({ files: ["a.py", "b.py"], added: 2, removed: 0 }, "a.py").reason).toBe("touched a.py, b.py, only a.py allowed");
  });

  it("rejects more than 19 added lines", () => {
    expect(judgeDiff({ files: ["a.py"], added: 20, removed: 0 }, "a.py").reason).toBe("20 added lines, limit 19");
  });
});

describe("pytest failures", () => {
  const out = [
    "tests/test_x.py::test_a PASSED",
    "FAILED tests/test_cli_ui.py::test_naked[args3] - AssertionError",
    "ERROR tests/test_y.py::test_b - fixture missing",
    "FAILED tests/test_cli_ui.py::test_naked[args3] - AssertionError",
    "3 failed, 10 passed"
  ].join("\n");

  it("parses failed and errored test ids once each", () => {
    expect(parsePytestFailures(out)).toEqual(["tests/test_cli_ui.py::test_naked[args3]", "tests/test_y.py::test_b"]);
  });

  it("finds only failures missing from the baseline", () => {
    expect(newFailures(["tests/a.py::t1"], ["tests/a.py::t1", "tests/b.py::t2"])).toEqual(["tests/b.py::t2"]);
  });
});
```

## do not
- do not change any other file. no new dependencies.

## acceptance
- `npx tsc --noEmit` exits 0
- `npx vitest run test/exec.test.ts test/verify.test.ts` shows 13 passed
