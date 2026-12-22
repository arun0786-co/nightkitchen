import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { functionModel } from "@future-agi/omega-core/testing";
import { describe, expect, it } from "vitest";
import type { Exec, ExecResult } from "../src/exec.ts";
import { Ledger } from "../src/ledger.ts";
import { checkpointPath, giveUp, jobPath, loadJob, newJob, runIssue, steps, type Deps } from "../src/night.ts";
import type { GateStatus, SonarIssue } from "../src/sonar.ts";

type World = {
  numstat: string;
  pytest: string;
  tirionCode: number;
  failModels: string[];
  gate: GateStatus;
  failMergeOnce: boolean;
  workflowFile: string;
  afterFix: string;
  hunks: string;
  prState: string;
  pytestCode: number;
};
type Call = { cmd: string; args: string[]; model?: string };

function setup(over: Partial<World> = {}) {
  const w: World = {
    numstat: "1\t1\ttests/test_cli.py\n",
    pytest: "FAILED tests/test_cli_ui.py::test_naked[args3] - AssertionError\n1 failed, 1016 passed\n",
    tirionCode: 0,
    failModels: [],
    gate: "OK",
    failMergeOnce: false,
    workflowFile: "",
    afterFix: "",
    hunks: "@@ -3 +3 @@\n",
    prState: "OPEN",
    pytestCode: 1,
    ...over
  };
  const root = mkdtempSync(join(tmpdir(), "nk-night-"));
  const calls: Call[] = [];
  const ok = (r: Partial<ExecResult> = {}): ExecResult => ({ code: 0, stdout: "", stderr: "", ...r });
  const exec: Exec = async (cmd, args, opts) => {
    const model = opts.env?.TIRION_BUILD_BASE_MODEL;
    calls.push(model === undefined ? { cmd, args } : { cmd, args, model });
    const sub = args.join(" ");
    if (cmd === "git") {
      if (args[0] === "worktree" && args[1] === "add") {
        const dir = args[4] ?? "";
        mkdirSync(join(dir, ".github", "workflows"), { recursive: true });
        writeFileSync(join(dir, ".github", "workflows", "tests.yml"), w.workflowFile);
      }
      if (args[0] === "worktree" && args[1] === "remove") rmSync(args[3] ?? "", { recursive: true, force: true });
      if (sub === "diff --cached --numstat") return ok({ stdout: w.numstat });
      if (sub === "diff --cached -U0") return ok({ stdout: w.hunks });
      if (sub === "diff --cached --quiet") return ok({ code: 1 });
      if (sub === "diff --cached") return ok({ stdout: "-a = list(x)[0]\n+a = next(iter(x))\n" });
      return ok();
    }
    if (cmd === "tirion") {
      const resultFile = args[args.indexOf("--result-file") + 1] ?? "";
      mkdirSync(dirname(resultFile), { recursive: true });
      writeFileSync(resultFile, JSON.stringify({ final_text: "Replaced list(x)[0] with next(iter(x))." }));
      if (w.afterFix !== "") writeFileSync(join(args[args.indexOf("--cd") + 1] ?? "", ".github", "workflows", "tests.yml"), w.afterFix);
      return ok({ code: model !== undefined && w.failModels.includes(model) ? 1 : w.tirionCode });
    }
    if (cmd === "python") return ok({ code: w.pytestCode, stdout: w.pytest });
    if (cmd === "gh") {
      if (args[1] === "list") return ok({ stdout: "[]" });
      if (args[1] === "create") return ok({ stdout: "https://github.com/arun0786-co/httpie/pull/5\n" });
      if (args[1] === "view") return ok({ stdout: w.prState });
      if (args[1] === "merge") {
        if (w.failMergeOnce) {
          w.failMergeOnce = false;
          return ok({ code: 1, stderr: "network down" });
        }
        w.prState = "MERGED";
        return ok();
      }
      if (args[1] === "close") {
        w.prState = "CLOSED";
        return ok();
      }
      if (args[0] === "api") return ok({ stdout: "d".repeat(40) + "\n" });
    }
    throw new Error(`unexpected ${cmd} ${sub}`);
  };
  const ledger = new Ledger(join(root, "state", "events.jsonl"));
  const d: Deps = {
    exec,
    repo: { slug: "arun0786-co/httpie", path: join(root, "fork"), base: "master" },
    ledger,
    gate: async () => w.gate,
    model: functionModel({ id: "reviewer-model", respond: () => "OK: Replaces list(x)[0] with next(iter(x))." }),
    stateDir: join(root, "state"),
    workRoot: join(root, "work"),
    tirion: "tirion",
    fixModels: ["m1", "m2"],
    python: "python",
    env: { PATH: "/bin", HOME: "/h", NVIDIA_API_KEY: "k", SONAR_TOKEN: "secret" },
    baseline: ["tests/test_cli_ui.py::test_naked[args3]"],
    gatePollMs: 1,
    gateTimeoutMs: 50,
    sleep: async () => {}
  };
  return { d, w, calls, ledger, root };
}

const issue: SonarIssue = { key: "AZ-1", rule: "python:S8519", file: "tests/test_cli.py", line: 3, message: "use next(iter())" };
const count = (calls: Call[], cmd: string, sub: string) => calls.filter((c) => c.cmd === cmd && c.args[1] === sub).length;

describe("night workflow", () => {
  it("fixes, verifies, opens a pr and merges on a green gate", async () => {
    const { d, calls, ledger } = setup();
    const job = await runIssue(d, issue);
    expect(job.merged).toBe(true);
    expect(job.pr).toBe(5);
    expect(ledger.read().map((e) => e.kind)).toEqual(["picked", "fixed", "verified", "pr_opened", "gate", "merged"]);
    const create = calls.find((c) => c.cmd === "gh" && c.args[1] === "create");
    expect(create?.args.join(" ")).toContain("Reviewer: Replaces list(x)[0] with next(iter(x)).");
    const tirion = calls.find((c) => c.cmd === "tirion");
    expect(tirion?.args).toContain("--cd");
    expect(existsSync(job.dir)).toBe(false);
  });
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
    const { d, calls, ledger } = setup({ numstat: "25\t0\ttests/test_cli.py\n" });
    const job = await runIssue(d, issue);
    expect(job.rejected).toBe("25 added lines, limit 19");
    expect(count(calls, "gh", "create")).toBe(0);
    expect(ledger.read().at(-1)?.kind).toBe("rejected");
  });

  it("rejects a change to another file", async () => {
    const { d } = setup({ numstat: "1\t0\thttpie/core.py\n" });
    expect((await runIssue(d, issue)).rejected).toBe("touched httpie/core.py, only tests/test_cli.py allowed");
  });

  it("rejects new test failures but not the baseline ones", async () => {
    const { d } = setup({ pytest: "FAILED tests/test_cli_ui.py::test_naked[args3] - x\nFAILED tests/test_new.py::test_b - y\n" });
    expect((await runIssue(d, issue)).rejected).toBe("new test failures: tests/test_new.py::test_b");
  });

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

  it("rejects before any pr when the reviewer gives no verdict", async () => {
    const { d, calls } = setup();
    d.model = functionModel({ id: "reviewer-model", respond: () => "Looks good to me." });
    expect((await runIssue(d, issue)).rejected).toBe("the reviewer gave no verdict");
    expect(count(calls, "gh", "create")).toBe(0);
  });

  it("rejects before any pr when the reviewer says REJECT", async () => {
    const { d, calls } = setup();
    d.model = functionModel({ id: "reviewer-model", respond: () => "REJECT: it also changes line 9." });
    expect((await runIssue(d, issue)).rejected).toBe("reviewer: it also changes line 9.");
    expect(count(calls, "gh", "create")).toBe(0);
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
    const model = functionModel({ id: "reviewer-model", respond: () => "OK: Uses next(iter(x))." });
    d.model = model;
    expect((await runIssue(d, issue)).merged).toBe(true);
    expect(JSON.stringify(model.requests[0]?.messages)).toContain("SonarQube issue python:S8519 on line 3 of tests/test_cli.py: use next(iter())");
    const create = calls.find((c) => c.cmd === "gh" && c.args[1] === "create");
    expect(create?.args.join(" ")).toContain("Reviewer: Uses next(iter(x)).");
  });

  it("tries the next model when tirion fails on one", async () => {
    const { d, calls } = setup({ failModels: ["m1"] });
    expect((await runIssue(d, issue)).merged).toBe(true);
    expect(calls.filter((c) => c.cmd === "tirion").map((c) => c.model)).toEqual(["m1", "m2"]);
  });

  it.each([1, 75, 124, 143])("leaves the issue open when tirion exits %i", async (code) => {
    const { d, w, ledger, calls } = setup({ tirionCode: code });
    await expect(runIssue(d, issue)).rejects.toThrow("workflow failed");
    expect(ledger.finished().has(issue.key)).toBe(false);
    expect(calls.some((c) => c.cmd === "python")).toBe(false);
    w.tirionCode = 0;
    expect((await runIssue(d, issue)).merged).toBe(true);
  });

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
    const { d, calls } = setup({ gate: "ERROR" });
    const job = await runIssue(d, issue);
    expect(job.rejected).toBe("quality gate failed");
    expect(count(calls, "gh", "close")).toBe(1);
    expect(count(calls, "gh", "merge")).toBe(0);
  });

  it("rejects when the gate never reports", async () => {
    const { d } = setup({ gate: "NONE" });
    expect((await runIssue(d, issue)).rejected).toBe("quality gate timed out");
  });

  it("resumes from the checkpoint after a failed merge without redoing earlier steps", async () => {
    const { d, calls, ledger } = setup({ failMergeOnce: true });
    await expect(runIssue(d, issue)).rejects.toThrow();
    expect(existsSync(checkpointPath(d.stateDir, issue.key))).toBe(true);
    const job = await runIssue(d, issue);
    expect(job.merged).toBe(true);
    expect(calls.filter((c) => c.cmd === "tirion")).toHaveLength(1);
    expect(count(calls, "gh", "create")).toBe(1);
    expect(ledger.read().filter((e) => e.kind === "merged")).toHaveLength(1);
  });

  it("logs a merge once when the process died between the merge and saving the job", async () => {
    const { d, w, calls, ledger } = setup({ failMergeOnce: true });
    await expect(runIssue(d, issue)).rejects.toThrow();
    w.prState = "MERGED";
    ledger.append("merged", issue.key, { pr: 5 });
    const job = await runIssue(d, issue);
    expect(job.merged).toBe(true);
    expect(ledger.read().filter((e) => e.kind === "merged")).toHaveLength(1);
    expect(count(calls, "gh", "merge")).toBe(1);
  });

  it("pins an action to the sha it resolved", async () => {
    const pin: SonarIssue = { key: "AZ-2", rule: "githubactions:S7637", file: ".github/workflows/tests.yml", line: 2, message: "pin" };
    const { d, calls } = setup({
      numstat: "1\t1\t.github/workflows/tests.yml\n",
      workflowFile: "steps:\n  - uses: actions/checkout@v4\n",
      afterFix: `steps:\n  - uses: actions/checkout@${"d".repeat(40)} # v4\n`,
      hunks: "@@ -2 +2 @@\n"
    });
    const job = await runIssue(d, pin);
    expect(job.merged).toBe(true);
    expect(job.pin).toEqual({ action: "actions/checkout", ref: "v4", sha: "d".repeat(40) });
    expect(calls.find((c) => c.cmd === "gh" && c.args[0] === "api")?.args[1]).toBe("repos/actions/checkout/commits/v4");
    const prompt = calls.find((c) => c.cmd === "tirion")?.args[1] ?? "";
    expect(prompt).toContain("d".repeat(40));
  });

  it("rejects a pin written on another uses line", async () => {
    const pin: SonarIssue = { key: "AZ-3", rule: "githubactions:S7637", file: ".github/workflows/tests.yml", line: 3, message: "pin" };
    const { d } = setup({
      numstat: "1\t1\t.github/workflows/tests.yml\n",
      workflowFile: "steps:\n  - uses: actions/checkout@v4\n  - uses: mislav/bump@v2\n",
      afterFix: `steps:\n  - uses: actions/checkout@${"d".repeat(40)} # v2\n  - uses: mislav/bump@v2\n`,
      hunks: "@@ -3 +3 @@\n"
    });
    const job = await runIssue(d, pin);
    expect(job.rejected).toBe(`line 3 is not mislav/bump@${"d".repeat(40)}`);
  });

  it("rejects a diff that does not change the flagged line", async () => {
    const { d } = setup({ hunks: "@@ -9 +9 @@\n" });
    const job = await runIssue(d, issue);
    expect(job.rejected).toBe("the diff does not change line 3");
  });
});
