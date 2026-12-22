import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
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
import { fixPrompt, parseUses, runFix, type FixContext, type FixResult, type Pin } from "./fixer.ts";
import { commitAndPush, prepareWorktree, removeWorktree, resetWorktree, stagedDiff, type Repo } from "./git.ts";
import { actionSha, closePr, mergePr, openPr } from "./github.ts";
import type { Ledger } from "./ledger.ts";
import type { GateStatus, SonarIssue } from "./sonar.ts";
import { judgeDiff, newFailures, parsePytestFailures, strayEdit, touchesLine } from "./verify.ts";

export type Deps = {
  exec: Exec;
  repo: Repo;
  ledger: Ledger;
  gate: (pr: number) => Promise<GateStatus>;
  model: ModelProvider;
  stateDir: string;
  workRoot: string;
  tirion: string;
  fixModels: string[];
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
  pin?: Pin;
  fixSummary?: string;
  diff?: string;
  pr?: number;
  rejected?: string;
  sentBack?: boolean;
  feedback?: string;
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

export function newJob(d: Deps, issue: SonarIssue, feedback?: string): Job {
  const job: Job = { issue, branch: `nk/${safe(issue.key)}`, dir: join(d.workRoot, safe(issue.key)) };
  if (feedback !== undefined) job.feedback = feedback;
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

// verify and the reviewer hand a bad fix back to tirion once, with the reason. a second bad fix is rejected.
async function sendBack(d: Deps, job: Job, reason: string): Promise<string> {
  if (job.feedback !== undefined) return reject(d, job, reason);
  d.ledger.append("sent_back", job.issue.key, { reason });
  job.rejected = reason;
  job.sentBack = true;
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
      annotations: { idempotent: true },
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
      if (job.issue.rule === "githubactions:S7637" && job.pin === undefined) {
        const uses = parseUses(readFileSync(join(job.dir, job.issue.file), "utf8"), job.issue.line ?? 0);
        if (!uses) return reject(d, job, "no uses: line to pin");
        job.pin = { ...uses, sha: await actionSha(d.exec, d.repo, uses.action, uses.ref) };
        save(d, job);
      }
      d.ledger.append("picked", job.issue.key, { rule: job.issue.rule, file: job.issue.file, line: job.issue.line });
      return "prepared";
    }),

    step("fix", "Run Tirion on the issue in its worktree.", async (job) => {
      if (job.fixSummary !== undefined) return "fixed";
      await resetWorktree(d.exec, job.dir, d.repo.base);
      const ctx: FixContext = {};
      if (job.pin !== undefined) ctx.pin = job.pin;
      if (job.feedback !== undefined) ctx.feedback = job.feedback;
      const prompt = fixPrompt(job.issue, ctx);
      const resultFile = resolve(d.stateDir, "tirion", `${safe(job.issue.key)}.json`);
      mkdirSync(dirname(resultFile), { recursive: true });
      let r: FixResult = { ok: false, exitCode: 1, summary: "no fix model" };
      let model = "";
      for (const m of d.fixModels) {
        model = m;
        r = await runFix(d.exec, d.tirion, job.dir, prompt, resultFile, { ...d.env, TIRION_BUILD_BASE_MODEL: m });
        if (r.ok) break;
        await resetWorktree(d.exec, job.dir, d.repo.base);
      }
      d.ledger.append("fixed", job.issue.key, { model, exitCode: r.exitCode, summary: r.summary, resultFile });
      if (!r.ok) throw new Error(`tirion exit ${r.exitCode}: ${r.summary}; retry later`);
      job.fixSummary = r.summary;
      save(d, job);
      return "fixed";
    }),

    step("verify", "Check the diff limits and run the test suite against the baseline.", async (job) => {
      const stat = await stagedDiff(d.exec, job.dir);
      const verdict = judgeDiff(stat, job.issue.file);
      if (!verdict.ok) {
        d.ledger.append("verified", job.issue.key, { ok: false, reason: verdict.reason, ...stat });
        return sendBack(d, job, verdict.reason);
      }
      const line = job.issue.line;
      const diffU0 = (await d.exec("git", ["diff", "--cached", "-U0"], { cwd: job.dir })).stdout;
      let wrong = strayEdit(diffU0, job.issue.rule);
      if (line !== null && !touchesLine(diffU0, line)) {
        wrong = `the diff does not change line ${line}`;
      } else if (job.pin !== undefined) {
        const now = parseUses(readFileSync(join(job.dir, job.issue.file), "utf8"), line ?? 0);
        if (now?.action !== job.pin.action || now.ref !== job.pin.sha) wrong = `line ${line} is not ${job.pin.action}@${job.pin.sha}`;
      }
      if (wrong !== "") {
        d.ledger.append("verified", job.issue.key, { ok: false, reason: wrong, ...stat });
        return sendBack(d, job, wrong);
      }
      const t = await d.exec(d.python, ["-m", "pytest", "-q", "-rfE", "-p", "no:cacheprovider"], { cwd: job.dir, timeoutMs: 600_000 });
      if (t.code !== 0 && t.code !== 1) {
        d.ledger.append("verified", job.issue.key, { ok: false, reason: `tests did not finish (exit ${t.code})`, ...stat });
        return reject(d, job, `tests did not finish (exit ${t.code})`);
      }
      const fresh = newFailures(d.baseline, parsePytestFailures(t.stdout));
      d.ledger.append("verified", job.issue.key, { ok: fresh.length === 0, added: stat.added, removed: stat.removed, newFailures: fresh });
      if (fresh.length > 0) return sendBack(d, job, `new test failures: ${fresh.join(", ")}`);
      job.diff = (await d.exec("git", ["diff", "--cached"], { cwd: job.dir })).stdout.slice(0, 4000);
      save(d, job);
      return `SonarQube issue ${job.issue.rule} on line ${line ?? "?"} of ${job.issue.file}: ${job.issue.message}\n\n${job.diff}`;
    }),

    step("publish", "Commit, push and open the pull request.", async (job, note) => {
      const verdict = /^\W*(OK|REJECT)\b\W*/i.exec(note);
      if (!verdict) return reject(d, job, "the reviewer gave no verdict");
      note = note.slice(verdict[0].length);
      if (verdict[1]?.toUpperCase() === "REJECT") return sendBack(d, job, `reviewer: ${note}`);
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
    "You review one small code change made to fix the SonarQube issue named at the top of the input. " +
    "If the change fixes that issue and changes nothing else, reply OK: and one plain sentence that says what the change does. " +
    "If it does not fix the issue, or also changes something else, reply REJECT: and one plain sentence that says why. " +
    "If the input starts with skipped or rejected, reply with the single word skipped.",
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
    // no tool journal: a journal refuses to resume a step that was killed halfway, and the crew is
    // killed halfway on purpose. Each step reads the job record first and skips work already done.
    journal: false,
    onEvent: (event) => {
      if (event.kind === "workflow.checkpointed") writeAtomic(checkpointPath(d.stateDir, key), event.checkpoint);
    }
  });
}

export async function runIssue(d: Deps, issue: SonarIssue): Promise<Job> {
  const job = await runOnce(d, issue);
  if (!job.sentBack) return job;
  // the checkpoint goes first: a crash here starts the issue afresh, never a new job on an old checkpoint
  rmSync(checkpointPath(d.stateDir, issue.key), { force: true });
  return runOnce(d, issue, job.rejected);
}

async function runOnce(d: Deps, issue: SonarIssue, feedback?: string): Promise<Job> {
  const cp = checkpointPath(d.stateDir, issue.key);
  const resuming = existsSync(cp) && existsSync(jobPath(d.stateDir, issue.key));
  if (!resuming) newJob(d, issue, feedback);
  const r = runner(d, issue.key);
  const result = resuming
    ? await r.resume(nightWorkflow(d.model), { input: { key: issue.key } }, { checkpoint: JSON.parse(readFileSync(cp, "utf8")) })
    : await r.run(nightWorkflow(d.model), { input: { key: issue.key } });
  if (result.status !== "succeeded") throw new Error(`workflow ${result.status} for ${issue.key}`);
  return loadJob(d.stateDir, issue.key);
}

export async function giveUp(d: Deps, issue: SonarIssue, reason: string): Promise<void> {
  if (!existsSync(jobPath(d.stateDir, issue.key))) newJob(d, issue);
  await reject(d, loadJob(d.stateDir, issue.key), reason);
}
