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
        "Window: 2026-12-20T18:00:00.000Z to 2026-12-20T19:30:00.000Z (90 min).",
        "Merged 1, rejected 2, crew starts 2, duplicate merges 0.",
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

  it("says nothing went wrong on a clean night", () => {
    const r = morningReport([ev("2026-12-20T18:00:00.000Z", "boot", "-")], url);
    expect(r).toContain("## merged\n\nNone.");
    expect(r).toContain("## what went wrong\n\n- Nothing.\n");
  });
});
