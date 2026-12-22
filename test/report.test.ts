import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { LedgerEvent } from "../src/ledger.ts";
import { morningReport } from "../src/report.ts";

const ev = (at: string, kind: LedgerEvent["kind"], issueKey: string, detail: Record<string, unknown> = {}): LedgerEvent => ({ at, kind, issueKey, detail });
const url = (n: number) => `https://github.com/arun0786-co/httpie/pull/${n}`;

describe("morningReport", () => {
  it("says so when nothing was logged", () => {
    expect(morningReport([], url)).toBe("# nightkitchen morning report\n\nNo events were logged.\n");
  });

  it("lists merges, rejections and what went wrong", () => {
    const events = [
      ev("2026-12-20T18:00:00.000Z", "boot", "-"),
      ev("2026-12-20T18:01:00.000Z", "picked", "A", { rule: "python:S8519", file: "httpie/x.py", line: 125 }),
      ev("2026-12-20T18:20:00.000Z", "merged", "A", { pr: 4 }),
      ev("2026-12-20T18:21:00.000Z", "picked", "B", { rule: "docker:S7029", file: "Dockerfile", line: null }),
      ev("2026-12-20T18:30:00.000Z", "rejected", "B", { reason: "new test failures: t1" }),
      ev("2026-12-20T19:00:00.000Z", "boot", "-"),
      ev("2026-12-20T19:30:00.000Z", "rejected", "C", { reason: "gave up after 3 failed attempts" })
    ];
    expect(morningReport(events, url)).toBe(
      [
        "# nightkitchen morning report, 2026-12-20",
        "",
        "Window: 2026-12-20 23:30 to 01:00 IST (90 min).",
        "Merged 1, rejected 2, crew starts 2, duplicate merges 0.",
        "",
        "## the night at a glance",
        "",
        "Grey bars merged, red bars were rejected, diamonds are crew restarts.",
        "",
        "```mermaid",
        "gantt",
        "  dateFormat YYYY-MM-DD HH:mm",
        "  axisFormat %H:%M",
        "  x.py line 125 (S8519) :done, 2026-12-20 23:31, 19m",
        "  Dockerfile (S7029) :crit, 2026-12-20 23:51, 9m",
        "  crew restart :milestone, 2026-12-21 00:30, 0m",
        "  C :crit, 2026-12-21 01:00, 1m",
        "```",
        "",
        "## merged",
        "",
        "- python:S8519 in `httpie/x.py`:125: [PR #4](https://github.com/arun0786-co/httpie/pull/4)",
        "",
        "## rejected",
        "",
        "- docker:S7029 in `Dockerfile`: new test failures: t1",
        "- C: gave up after 3 failed attempts",
        "",
        "## what went wrong",
        "",
        "- The crew started 2 times; each restart resumed the open issue from its last checkpoint.",
        "- 1 rejected: new test failures.",
        "- 1 rejected: gave up after 3 failed attempts.",
        ""
      ].join("\n")
    );
  });

  it("reports duplicate merges", () => {
    const events = [ev("2026-12-20T18:00:00.000Z", "merged", "A", { pr: 1 }), ev("2026-12-20T18:05:00.000Z", "merged", "A", { pr: 2 })];
    const r = morningReport(events, url);
    expect(r).toContain("duplicate merges 1.");
    expect(r).toContain("- 1 issues were merged more than once.");
    expect(r).toContain("## rejected\n\nNone.");
  });
  it("names the fix model, counts failed fixes and points at the biggest merges", () => {
    const events = [
      ev("2026-12-20T18:00:00.000Z", "picked", "A", { rule: "python:S9152", file: "a.py", line: 9 }),
      ev("2026-12-20T18:01:00.000Z", "fixed", "A", { model: "poolside/laguna-xs-2.1", exitCode: 1 }),
      ev("2026-12-20T18:02:00.000Z", "fixed", "A", { model: "poolside/laguna-xs-2.1", exitCode: 0 }),
      ev("2026-12-20T18:03:00.000Z", "verified", "A", { ok: true, added: 7, removed: 5 }),
      ev("2026-12-20T18:04:00.000Z", "merged", "A", { pr: 9 })
    ];
    const r = morningReport(events, url);
    expect(r).toContain("[PR #9](https://github.com/arun0786-co/httpie/pull/9), fixed by laguna-xs-2.1\n");
    expect(r).toContain("- Tirion with laguna-xs-2.1 failed 1 times; each time the issue was retried later.\n");
    expect(r).toContain("## check these first\n\nThe crew's checks can be wrong. These merged PRs changed more than four lines:\n\n- [PR #9](https://github.com/arun0786-co/httpie/pull/9): +7 -5\n");
  });

  it("lists failed attempts and dates the report in IST", () => {
    const events = [
      ev("2026-12-20T19:00:00.000Z", "picked", "A", { rule: "python:S9152", file: "a.py", line: 9 }),
      ev("2026-12-20T19:05:00.000Z", "failed", "A", { attempt: 1, error: "Error: workflow failed for A" }),
      ev("2026-12-20T19:10:00.000Z", "merged", "A", { pr: 3 })
    ];
    const r = morningReport(events, url);
    expect(r).toContain("# nightkitchen morning report, 2026-12-21\n");
    expect(r).toContain("- Attempt 1 on python:S9152 in `a.py`:9 failed: Error: workflow failed for A.\n");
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
    expect(r).toContain("## merged\n\nNone.");
    expect(r).toContain("## what went wrong\n\n- Nothing the crew noticed. Its checks can miss things.\n");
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
    execFileSync(process.execPath, [cli, "2026-12-21", "2026-12-21T03:40:24Z"], { cwd, env: { ...process.env, NK_STATE: state, SONAR_TOKEN: "s", NVIDIA_API_KEY: "k" } });
    const dir = join(cwd, "runs", "2026-12-21", "yarl");
    expect(readFileSync(join(dir, "events.jsonl"), "utf8")).toBe(JSON.stringify(now) + "\n");
    expect(readFileSync(join(dir, "crew.log"), "utf8")).toBe("2026-12-21T03:40:25.387Z crew 1 up\n");
    expect(readFileSync(join(dir, "morning-report.md"), "utf8")).toContain("Merged 0, rejected 0, crew starts 1");
  });
});
