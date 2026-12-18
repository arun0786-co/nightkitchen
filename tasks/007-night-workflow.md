# 007 night workflow (Omega)

One SonarQube issue becomes one Omega workflow run: prepare, fix (Tirion), verify, review (an
Omega agent on the model), publish, gate, merge. A checkpoint is written after every step, so a
killed crew resumes where it stopped; every step checks the job record first, and merges and
rejections are logged once, so a repeated step does nothing twice. A rejection at any step closes
the PR, removes the worktree and is logged. When Tirion cannot reach the model (exit 75) or times
out (exit 124), the run fails instead, the issue stays open and the crew retries it later.
Write each file below with exactly this content. Create no other files.

## files allowed
- src/night.ts
- test/night.test.ts

## src/night.ts
```ts
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  AgentWorkflowRunner,
  OmegaRuntime,
  ProviderRegistry,
  ToolRegistry,
  agentStep,
  defineWorkflow,
  inputStep,
  outputStep,
  tool,
  toolStep,
  type ModelProvider
} from "@future-agi/omega-core";
import type { Exec } from "./exec.ts";
import { fixPrompt, parseUses, runFix } from "./fixer.ts";
import { commitAndPush, prepareWorktree, removeWorktree, resetWorktree, stagedDiff, type Repo } from "./git.ts";
import { actionSha, closePr, mergePr, openPr } from "./github.ts";
import type { Ledger } from "./ledger.ts";
import type { GateStatus, SonarIssue } from "./sonar.ts";
import { judgeDiff, newFailures, parsePytestFailures } from "./verify.ts";

export type Deps = {
  exec: Exec;
  repo: Repo;
  ledger: Ledger;
  gate: (pr: number) => Promise<GateStatus>;
  model: ModelProvider;
  stateDir: string;
  workRoot: string;
  tirion: string;
  python: string;
  env: NodeJS.ProcessEnv;
  baseline: string[];
  gatePollMs: number;
  gateTimeoutMs: number;
  sleep: (ms: number) => Promise<void>;
};

export type Job = {
  issue: SonarIssue;
  branch: string;
  dir: string;
  actionSha?: string;
  fixSummary?: string;
  diff?: string;
  pr?: number;
  rejected?: string;
  merged?: boolean;
};

const safe = (key: string) => key.replace(/[^\w-]/g, "_");

export function jobPath(stateDir: string, key: string): string {
  return join(stateDir, "jobs", `${safe(key)}.json`);
}

export function checkpointPath(stateDir: string, key: string): string {
  return join(stateDir, "checkpoints", `${safe(key)}.json`);
}

function writeAtomic(path: string, value: unknown): void {
  mkdirSync(join(path, ".."), { recursive: true });
  writeFileSync(`${path}.tmp`, JSON.stringify(value, null, 2));
  renameSync(`${path}.tmp`, path);
}

export function loadJob(stateDir: string, key: string): Job {
  return JSON.parse(readFileSync(jobPath(stateDir, key), "utf8")) as Job;
}

export function newJob(d: Deps, issue: SonarIssue): Job {
  const job: Job = { issue, branch: `nk/${safe(issue.key)}`, dir: join(d.workRoot, safe(issue.key)) };
  writeAtomic(jobPath(d.stateDir, issue.key), job);
  return job;
}

function save(d: Deps, job: Job): void {
  writeAtomic(jobPath(d.stateDir, job.issue.key), job);
}

function logOnce(d: Deps, kind: "merged" | "rejected", key: string, detail: Record<string, unknown>): void {
  if (!d.ledger.read().some((e) => e.kind === kind && e.issueKey === key)) d.ledger.append(kind, key, detail);
}

async function reject(d: Deps, job: Job, reason: string): Promise<string> {
  if (job.pr !== undefined) await closePr(d.exec, d.repo, job.pr, `nightkitchen rejected this fix: ${reason}`);
  logOnce(d, "rejected", job.issue.key, { reason, pr: job.pr ?? null });
  job.rejected = reason;
  save(d, job);
  await removeWorktree(d.exec, d.repo, job.dir);
  return `rejected: ${reason}`;
}

export function steps(d: Deps) {
  const step = (name: string, description: string, body: (job: Job, note: string) => Promise<string>) =>
    tool({
      name,
      description,
      inputSchema: { key: "string", note: "string" },
      execute: async ({ key, note }: { key: string; note?: string }): Promise<string> => {
        const job = loadJob(d.stateDir, key);
        if (job.rejected !== undefined) return `skipped: ${job.rejected}`;
        if (job.merged) return "skipped: merged";
        return body(job, note ?? "");
      }
    });

  return [
    step("prepare", "Create the issue's worktree and resolve what the fix needs.", async (job) => {
      await prepareWorktree(d.exec, d.repo, job.dir, job.branch);
      if (job.issue.rule === "githubactions:S7637" && job.actionSha === undefined) {
        const uses = parseUses(readFileSync(join(job.dir, job.issue.file), "utf8"), job.issue.line ?? 0);
        if (!uses) return reject(d, job, "no uses: line to pin");
        job.actionSha = await actionSha(d.exec, d.repo, uses.action, uses.ref);
        save(d, job);
      }
      d.ledger.append("picked", job.issue.key, { rule: job.issue.rule, file: job.issue.file, line: job.issue.line });
      return "prepared";
    }),

    step("fix", "Run Tirion on the issue in its worktree.", async (job) => {
      await resetWorktree(d.exec, job.dir, d.repo.base);
      const prompt = fixPrompt(job.issue, job.actionSha === undefined ? {} : { actionSha: job.actionSha });
      const resultFile = join(d.stateDir, "tirion", `${safe(job.issue.key)}.json`);
      mkdirSync(join(resultFile, ".."), { recursive: true });
      const r = await runFix(d.exec, d.tirion, job.dir, prompt, resultFile, d.env);
      d.ledger.append("fixed", job.issue.key, { exitCode: r.exitCode, summary: r.summary, resultFile });
      if (r.exitCode === 75 || r.exitCode === 124) throw new Error(`tirion could not reach the model (exit ${r.exitCode}); retry later`);
      if (!r.ok) return reject(d, job, `tirion exit ${r.exitCode}: ${r.summary}`);
      job.fixSummary = r.summary;
      save(d, job);
      return "fixed";
    }),

    step("verify", "Check the diff limits and run the test suite against the baseline.", async (job) => {
      const stat = await stagedDiff(d.exec, job.dir);
      const verdict = judgeDiff(stat, job.issue.file);
      if (!verdict.ok) {
        d.ledger.append("verified", job.issue.key, { ok: false, reason: verdict.reason, ...stat });
        return reject(d, job, verdict.reason);
      }
      const t = await d.exec(d.python, ["-m", "pytest", "-q", "-p", "no:cacheprovider"], { cwd: job.dir, timeoutMs: 600_000 });
      const fresh = newFailures(d.baseline, parsePytestFailures(t.stdout));
      d.ledger.append("verified", job.issue.key, { ok: fresh.length === 0, added: stat.added, removed: stat.removed, newFailures: fresh });
      if (fresh.length > 0) return reject(d, job, `new test failures: ${fresh.join(", ")}`);
      job.diff = (await d.exec("git", ["diff", "--cached"], { cwd: job.dir })).stdout.slice(0, 4000);
      save(d, job);
      return job.diff;
    }),

    step("publish", "Commit, push and open the pull request.", async (job, note) => {
      await commitAndPush(d.exec, job.dir, job.branch, `fix ${job.issue.rule} in ${job.issue.file}`);
      const body = [
        `Fixes SonarQube issue \`${job.issue.key}\` (${job.issue.rule}): ${job.issue.message}`,
        "",
        `Reviewer: ${note}`,
        `Tirion: ${job.fixSummary ?? ""}`,
        "",
        "Opened by nightkitchen. The fix was written by Tirion; this PR merges only if the SonarQube quality gate passes."
      ].join("\n");
      job.pr = await openPr(d.exec, d.repo, job.branch, `fix ${job.issue.rule} in ${job.issue.file}`, body);
      save(d, job);
      d.ledger.append("pr_opened", job.issue.key, { pr: job.pr });
      return `pr ${job.pr}`;
    }),

    step("gate", "Wait for the SonarQube quality gate on the pull request.", async (job) => {
      const pr = job.pr ?? 0;
      const deadline = Date.now() + d.gateTimeoutMs;
      let status: GateStatus = "NONE";
      while (Date.now() < deadline) {
        status = await d.gate(pr);
        if (status !== "NONE") break;
        await d.sleep(d.gatePollMs);
      }
      d.ledger.append("gate", job.issue.key, { pr, status });
      if (status !== "OK") return reject(d, job, status === "ERROR" ? "quality gate failed" : "quality gate timed out");
      return "gate OK";
    }),

    step("merge", "Merge the pull request after a passing gate.", async (job) => {
      const pr = job.pr ?? 0;
      await mergePr(d.exec, d.repo, pr);
      logOnce(d, "merged", job.issue.key, { pr });
      job.merged = true;
      save(d, job);
      await removeWorktree(d.exec, d.repo, job.dir);
      return `merged ${pr}`;
    })
  ];
}

export const reviewerSpec = (model: ModelProvider) => ({
  id: "reviewer",
  name: "Fix reviewer",
  instructions:
    "You review one small code change made to fix a SonarQube issue. Reply with one plain sentence that says what the change does. " +
    "If the input says the job was skipped, reply with the single word skipped.",
  model: model.id,
  tools: []
});

export function nightWorkflow(model: ModelProvider) {
  const call = (id: string, note = "") => toolStep(id, id, { arguments: { key: "{{input.key}}", note } });
  return defineWorkflow({
    id: "night-fix",
    name: "One SonarQube issue, fixed by Tirion, merged only on a green gate",
    steps: [
      inputStep(),
      call("prepare"),
      call("fix"),
      call("verify"),
      agentStep("review", reviewerSpec(model), { input: "{{nodes.verify.content}}", retry: { maxAttempts: 3, backoffMs: 20_000 } }),
      call("publish", "{{nodes.review.content}}"),
      call("gate"),
      call("merge"),
      outputStep("final", { inputFrom: "nodes.merge.content" })
    ]
  }).workflow;
}

export function runner(d: Deps, key: string): AgentWorkflowRunner {
  const tools = new ToolRegistry();
  for (const t of steps(d)) tools.register(t);
  const runtime = new OmegaRuntime({ tools, providers: new ProviderRegistry().register(d.model) });
  return new AgentWorkflowRunner({
    runtime,
    agents: [reviewerSpec(d.model)],
    onEvent: (event) => {
      if (event.kind === "workflow.checkpointed") writeAtomic(checkpointPath(d.stateDir, key), event.checkpoint);
    }
  });
}

export async function runIssue(d: Deps, issue: SonarIssue): Promise<Job> {
  const cp = checkpointPath(d.stateDir, issue.key);
  const resuming = existsSync(cp) && existsSync(jobPath(d.stateDir, issue.key));
  if (!resuming) newJob(d, issue);
  const r = runner(d, issue.key);
  const result = resuming
    ? await r.resume(nightWorkflow(d.model), { input: { key: issue.key } }, { checkpoint: JSON.parse(readFileSync(cp, "utf8")) })
    : await r.run(nightWorkflow(d.model), { input: { key: issue.key } });
  if (result.status !== "succeeded") throw new Error(`workflow ${result.status} for ${issue.key}`);
  return loadJob(d.stateDir, issue.key);
}
```

## test/night.test.ts
```ts
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { functionModel } from "@future-agi/omega-core/testing";
import { describe, expect, it } from "vitest";
import type { Exec, ExecResult } from "../src/exec.ts";
import { Ledger } from "../src/ledger.ts";
import { checkpointPath, runIssue, type Deps } from "../src/night.ts";
import type { GateStatus, SonarIssue } from "../src/sonar.ts";

type World = {
  numstat: string;
  pytest: string;
  tirionCode: number;
  gate: GateStatus;
  failMergeOnce: boolean;
  workflowFile: string;
  prState: string;
};

type Call = { cmd: string; args: string[] };

function setup(over: Partial<World> = {}) {
  const w: World = {
    numstat: "1\t1\ttests/test_cli.py\n",
    pytest: "FAILED tests/test_cli_ui.py::test_naked[args3] - AssertionError\n1 failed, 1016 passed\n",
    tirionCode: 0,
    gate: "OK",
    failMergeOnce: false,
    workflowFile: "",
    prState: "OPEN",
    ...over
  };
  const root = mkdtempSync(join(tmpdir(), "nk-night-"));
  const calls: Call[] = [];
  const ok = (r: Partial<ExecResult> = {}): ExecResult => ({ code: 0, stdout: "", stderr: "", ...r });
  const exec: Exec = async (cmd, args) => {
    calls.push({ cmd, args });
    const sub = args.join(" ");
    if (cmd === "git") {
      if (args[0] === "worktree" && args[1] === "add") {
        const dir = args[4] ?? "";
        mkdirSync(join(dir, ".github", "workflows"), { recursive: true });
        writeFileSync(join(dir, ".github", "workflows", "tests.yml"), w.workflowFile);
      }
      if (args[0] === "worktree" && args[1] === "remove") rmSync(args[3] ?? "", { recursive: true, force: true });
      if (sub === "diff --cached --numstat") return ok({ stdout: w.numstat });
      if (sub === "diff --cached --quiet") return ok({ code: 1 });
      if (sub === "diff --cached") return ok({ stdout: "-a = list(x)[0]\n+a = next(iter(x))\n" });
      return ok();
    }
    if (cmd === "tirion") {
      const resultFile = args[args.indexOf("--result-file") + 1] ?? "";
      mkdirSync(dirname(resultFile), { recursive: true });
      writeFileSync(resultFile, JSON.stringify({ final_text: "Replaced list(x)[0] with next(iter(x))." }));
      return ok({ code: w.tirionCode });
    }
    if (cmd === "python") return ok({ code: 1, stdout: w.pytest });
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
    model: functionModel({ id: "reviewer-model", respond: () => "Replaces list(x)[0] with next(iter(x))." }),
    stateDir: join(root, "state"),
    workRoot: join(root, "work"),
    tirion: "tirion",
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

  it("rejects when tirion fails", async () => {
    const { d, calls } = setup({ tirionCode: 1 });
    const job = await runIssue(d, issue);
    expect(job.rejected).toBe("tirion exit 1: Replaced list(x)[0] with next(iter(x)).");
    expect(calls.some((c) => c.cmd === "python")).toBe(false);
  });

  it.each([75, 124])("leaves the issue open when tirion exits %i (model unreachable or timed out)", async (code) => {
    const { d, w, ledger } = setup({ tirionCode: code });
    await expect(runIssue(d, issue)).rejects.toThrow("workflow failed");
    expect(ledger.finished().has(issue.key)).toBe(false);
    w.tirionCode = 0;
    expect((await runIssue(d, issue)).merged).toBe(true);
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
    const { d, calls } = setup({ numstat: "1\t1\t.github/workflows/tests.yml\n", workflowFile: "steps:\n  - uses: actions/checkout@v4\n" });
    const job = await runIssue(d, pin);
    expect(job.actionSha).toBe("d".repeat(40));
    expect(calls.find((c) => c.cmd === "gh" && c.args[0] === "api")?.args[1]).toBe("repos/actions/checkout/commits/v4");
    const prompt = calls.find((c) => c.cmd === "tirion")?.args[1] ?? "";
    expect(prompt).toContain("d".repeat(40));
  });
});
```

## do not
- do not change any other file. no new dependencies.

## acceptance
- `npx tsc --noEmit` exits 0
- `npx vitest run test/night.test.ts` shows 12 passed
