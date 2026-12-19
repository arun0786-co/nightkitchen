# 015 faster model

On 2026-12-19 evening NVIDIA's free z-ai/glm-5.3-flash endpoint held requests open for 300 s, so one
fix ran into tirion's 900 s limit with no edit. A one-call timing of eight free NVIDIA models: glm,
kimi, minimax and step gave no answer in 150 s; nvidia/nemotron-3-ultra-550b-a55b, qwen4-35b-a3b,
poolside laguna-xs-2.1 and nemotron-3.5-lightning answered a tool call in 2 s. Tirion with
nemotron-3-ultra made the correct S8519 fix in 48 s.

Changes:
1. src/config.ts: default model is nvidia/nemotron-3-ultra-550b-a55b (still overridable with NK_MODEL).
2. src/crew.ts: tirion gets the same model through TIRION_BUILD_BASE_MODEL in its env.
3. src/fixer.ts: fixEnv passes TIRION_BUILD_BASE_MODEL through when it is set.
4. tests: config default, and a fixEnv test for the new variable.

Replace each file below with exactly this content.

## files allowed
- src/fixer.ts
- src/crew.ts
- src/config.ts
- test/config.test.ts
- test/fixer.test.ts

## src/fixer.ts
```ts
import { readFileSync } from "node:fs";
import type { Exec } from "./exec.ts";
import type { SonarIssue } from "./sonar.ts";

export const ALLOWED_RULES = [
  "python:S8519",
  "python:S9000",
  "python:S8510",
  "python:S3699",
  "python:S6903",
  "docker:S7029",
  "docker:S6500",
  "githubactions:S7637"
];

export type FixContext = { actionSha?: string };

export function playbook(issue: SonarIssue, ctx: FixContext = {}): string {
  const at = issue.line === null ? "" : ` at line ${issue.line}`;
  switch (issue.rule) {
    case "python:S8519":
      return `Replace \`list(X)[0]\`${at} with \`next(iter(X))\`, keeping X exactly as written.`;
    case "python:S9000":
      return `Rewrite the call form \`pytest.raises(Exc, func, *args)\`${at} into the context manager form:\n\n    with pytest.raises(Exc):\n        func(*args)\n\nKeep any \`match=\` argument on \`pytest.raises\`. Keep the indentation of the surrounding code.`;
    case "python:S8510":
      return `The inner loop${at} reuses a variable name from the outer loop. Rename the inner loop variable named in the message to a name not used anywhere else in the function, and update its uses inside the inner loop only.`;
    case "python:S3699":
      return `The return value of a call that returns None is used${at}. Keep the call as its own statement and remove the use of its value.`;
    case "python:S6903":
      return `Replace \`datetime.utcnow()\`${at} with \`datetime.now(timezone.utc)\`, written to match how this file already imports datetime; add \`timezone\` to that import if it is missing.`;
    case "docker:S7029":
      return `Replace the \`ADD\` instruction${at} with \`COPY\`, leaving its arguments unchanged.`;
    case "docker:S6500":
      return `Add \`--no-install-recommends\` right after \`install\` in the \`apt-get install\` command${at}.`;
    case "githubactions:S7637":
      if (!ctx.actionSha) throw new Error("githubactions:S7637 needs the resolved action sha");
      return `On the \`uses:\` line${at}, replace the part after \`@\` with \`${ctx.actionSha}\` and add a trailing comment with the old ref, for example \`uses: actions/checkout@${ctx.actionSha} # v4\`.`;
    default:
      throw new Error(`no playbook for ${issue.rule}`);
  }
}

export function fixPrompt(issue: SonarIssue, ctx: FixContext = {}): string {
  return [
    "Fix exactly one SonarQube issue in this repository with the smallest correct change.",
    "",
    `issue: ${issue.rule} in ${issue.file}${issue.line === null ? "" : ` line ${issue.line}`}`,
    `sonar message: ${issue.message}`,
    "",
    `what to do: ${playbook(issue, ctx)}`,
    "",
    "rules:",
    `- edit only ${issue.file}. do not create, delete or rename files.`,
    "- change at most 19 lines.",
    "- do not run git, do not commit, do not run the test suite; the operator does that.",
    "- when done, reply with one sentence saying what you changed."
  ].join("\n");
}

export function parseUses(fileText: string, line: number): { action: string; ref: string } | null {
  const text = fileText.split("\n")[line - 1] ?? "";
  const m = /uses:\s*([\w.-]+\/[\w.-]+)(?:\/[\w./-]+)?@([\w.\/-]+)/.exec(text);
  if (!m?.[1] || !m[2]) return null;
  return { action: m[1], ref: m[2] };
}

export type FixResult = { ok: boolean; exitCode: number; summary: string };

export function fixEnv(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const out: NodeJS.ProcessEnv = { PATH: env.PATH ?? "", HOME: env.HOME ?? "", NVIDIA_API_KEY: env.NVIDIA_API_KEY ?? "" };
  if (env.TIRION_BUILD_BASE_MODEL) out.TIRION_BUILD_BASE_MODEL = env.TIRION_BUILD_BASE_MODEL;
  return out;
}

export async function runFix(exec: Exec, tirion: string, dir: string, prompt: string, resultFile: string, env: NodeJS.ProcessEnv): Promise<FixResult> {
  const r = await exec(
    tirion,
    [
      "--prompt", prompt,
      "--cd", dir,
      "--mode", "build",
      "--access", "workspace",
      "--prompt-permission-mode", "auto-approve-ask",
      "--format", "result-json",
      "--result-file", resultFile,
      "--timeout", "900",
      "--max-model-requests", "40"
    ],
    { cwd: dir, env: fixEnv(env), timeoutMs: 960_000 }
  );
  let summary = "";
  try {
    summary = String((JSON.parse(readFileSync(resultFile, "utf8")) as { final_text?: unknown }).final_text ?? "");
  } catch {
    summary = r.stderr.trim().split("\n").pop() ?? "";
  }
  return { ok: r.code === 0, exitCode: r.code, summary };
}
```

## src/crew.ts
```ts
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chatCompletionsModel } from "@future-agi/omega-core";
import { loadConfig } from "./config.ts";
import { realExec } from "./exec.ts";
import { ALLOWED_RULES } from "./fixer.ts";
import { Ledger } from "./ledger.ts";
import { crewLoop } from "./loop.ts";
import { runIssue, type Deps } from "./night.ts";
import { Sonar } from "./sonar.ts";

function deadline(argv: string[]): Date {
  const arg = (name: string) => {
    const i = argv.indexOf(name);
    return i >= 0 ? argv[i + 1] : undefined;
  };
  const minutes = arg("--minutes");
  if (minutes) return new Date(Date.now() + Number(minutes) * 60_000);
  const [h, m] = (arg("--until") ?? "06:00").split(":").map(Number);
  const d = new Date();
  d.setHours(h ?? 6, m ?? 0, 0, 0);
  if (d <= new Date()) d.setDate(d.getDate() + 1);
  return d;
}

const cfg = loadConfig(process.env);
const until = deadline(process.argv);
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const log = (msg: string) => console.log(`${new Date().toISOString()} ${msg}`);

mkdirSync(cfg.stateDir, { recursive: true });
const pidFile = join(cfg.stateDir, "crew.pid");
writeFileSync(pidFile, String(process.pid));
const ledger = new Ledger(join(cfg.stateDir, "events.jsonl"));
ledger.append("boot", "-", { pid: process.pid, until: until.toISOString(), model: cfg.model });
log(`crew ${process.pid} up until ${until.toISOString()}`);

const beat = () => writeFileSync(join(cfg.stateDir, "heartbeat.json"), JSON.stringify({ at: new Date().toISOString(), pid: process.pid }));
beat();
const heartbeat = setInterval(beat, 15_000);

const sonar = new Sonar({ token: cfg.sonarToken });
const d: Deps = {
  exec: realExec,
  repo: { slug: cfg.forkSlug, path: cfg.forkPath, base: cfg.base },
  ledger,
  gate: (pr) => sonar.gate(cfg.sonarProject, pr),
  model: chatCompletionsModel({ id: "nvidia", baseUrl: "https://integrate.api.nvidia.com/v1", model: cfg.model, apiKey: cfg.nvidiaKey }),
  stateDir: cfg.stateDir,
  workRoot: cfg.workRoot,
  tirion: cfg.tirion,
  python: cfg.python,
  env: { ...process.env, TIRION_BUILD_BASE_MODEL: cfg.model },
  baseline: JSON.parse(readFileSync(join(cfg.stateDir, "baseline.json"), "utf8")) as string[],
  gatePollMs: 30_000,
  gateTimeoutMs: 20 * 60_000,
  sleep
};

const result = await crewLoop({
  stateDir: cfg.stateDir,
  ledger,
  listIssues: () => sonar.issues(cfg.sonarProject, ALLOWED_RULES),
  runIssue: (issue) => runIssue(d, issue),
  until,
  now: () => new Date(),
  sleep,
  log,
  errorMs: 300_000
});
clearInterval(heartbeat);
rmSync(pidFile, { force: true });
log(`done: merged ${result.merged}, rejected ${result.rejected}`);
```

## src/config.ts
```ts
import { join } from "node:path";

export type Config = {
  forkSlug: string;
  forkPath: string;
  base: string;
  sonarProject: string;
  sonarToken: string;
  nvidiaKey: string;
  model: string;
  stateDir: string;
  workRoot: string;
  tirion: string;
  python: string;
};

export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const need = (name: string): string => {
    const v = env[name];
    if (!v) throw new Error(`${name} is not set`);
    return v;
  };
  const home = need("HOME");
  const forkPath = env.NK_FORK_PATH ?? join(home, "workspace", "nk-fork");
  return {
    forkSlug: env.NK_FORK_SLUG ?? "arun0786-co/httpie",
    forkPath,
    base: env.NK_BASE ?? "master",
    sonarProject: env.NK_SONAR_PROJECT ?? "arun0786-co_httpie",
    sonarToken: need("SONAR_TOKEN"),
    nvidiaKey: need("NVIDIA_API_KEY"),
    model: env.NK_MODEL ?? "nvidia/nemotron-3-ultra-550b-a55b",
    stateDir: env.NK_STATE ?? "state",
    workRoot: env.NK_WORK ?? join(home, "workspace", "nk-work"),
    tirion: env.NK_TIRION ?? join(home, ".local", "bin", "tirion"),
    python: env.NK_PYTHON ?? join(forkPath, ".venv", "bin", "python")
  };
}
```

## test/config.test.ts
```ts
import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/config.ts";

describe("loadConfig", () => {
  const env = { HOME: "/h", SONAR_TOKEN: "s", NVIDIA_API_KEY: "n" };

  it("fills the defaults", () => {
    expect(loadConfig(env)).toEqual({
      forkSlug: "arun0786-co/httpie",
      forkPath: "/h/workspace/nk-fork",
      base: "master",
      sonarProject: "arun0786-co_httpie",
      sonarToken: "s",
      nvidiaKey: "n",
      model: "nvidia/nemotron-3-ultra-550b-a55b",
      stateDir: "state",
      workRoot: "/h/workspace/nk-work",
      tirion: "/h/.local/bin/tirion",
      python: "/h/workspace/nk-fork/.venv/bin/python"
    });
  });

  it("takes overrides from NK_ variables", () => {
    const c = loadConfig({ ...env, NK_FORK_PATH: "/f", NK_MODEL: "m", NK_STATE: "/s" });
    expect([c.forkPath, c.python, c.model, c.stateDir]).toEqual(["/f", "/f/.venv/bin/python", "m", "/s"]);
  });

  it("refuses to start without a token", () => {
    expect(() => loadConfig({ HOME: "/h", NVIDIA_API_KEY: "n" })).toThrow("SONAR_TOKEN is not set");
    expect(() => loadConfig({ HOME: "/h", SONAR_TOKEN: "s" })).toThrow("NVIDIA_API_KEY is not set");
  });
});
```

## test/fixer.test.ts
```ts
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Exec } from "../src/exec.ts";
import { ALLOWED_RULES, fixEnv, fixPrompt, parseUses, playbook, runFix } from "../src/fixer.ts";
import type { SonarIssue } from "../src/sonar.ts";

const issue = (rule: string, line: number | null = 12): SonarIssue => ({ key: "K1", rule, file: "tests/test_cli.py", line, message: "the message" });

describe("playbook", () => {
  it("has a playbook for every allowed rule", () => {
    for (const rule of ALLOWED_RULES) expect(playbook(issue(rule), { actionSha: "b".repeat(40) }).length).toBeGreaterThan(20);
  });

  it("names the line", () => {
    expect(playbook(issue("docker:S7029", 17))).toBe("Replace the `ADD` instruction at line 17 with `COPY`, leaving its arguments unchanged.");
  });

  it("leaves the line out when sonar gave none", () => {
    expect(playbook(issue("docker:S7029", null))).toBe("Replace the `ADD` instruction with `COPY`, leaving its arguments unchanged.");
  });

  it("puts the resolved sha into the pinning playbook", () => {
    expect(playbook(issue("githubactions:S7637"), { actionSha: "c".repeat(40) })).toContain("c".repeat(40));
  });

  it("refuses to pin without a sha", () => {
    expect(() => playbook(issue("githubactions:S7637"))).toThrow("needs the resolved action sha");
  });

  it("refuses an unknown rule", () => {
    expect(() => playbook(issue("python:S4830"))).toThrow("no playbook for python:S4830");
  });
});

describe("fixPrompt", () => {
  it("contains the issue, the playbook and the limits", () => {
    const p = fixPrompt(issue("python:S8519"));
    expect(p).toContain("issue: python:S8519 in tests/test_cli.py line 12");
    expect(p).toContain("sonar message: the message");
    expect(p).toContain("- edit only tests/test_cli.py.");
    expect(p).toContain("- change at most 19 lines.");
  });
});

describe("parseUses", () => {
  const yml = ["jobs:", "  t:", "    steps:", "      - uses: actions/checkout@v4", "      - uses: github/codeql-action/init@v3.1.0", "      - run: echo"].join("\n");

  it("reads the action and ref", () => {
    expect(parseUses(yml, 4)).toEqual({ action: "actions/checkout", ref: "v4" });
  });

  it("drops a sub-path from the action", () => {
    expect(parseUses(yml, 5)).toEqual({ action: "github/codeql-action", ref: "v3.1.0" });
  });

  it("returns null for a line without uses", () => {
    expect(parseUses(yml, 6)).toBeNull();
    expect(parseUses(yml, 99)).toBeNull();
  });
});

describe("runFix", () => {
  it("passes only PATH, HOME and the model key to tirion", () => {
    expect(fixEnv({ PATH: "/bin", HOME: "/h", NVIDIA_API_KEY: "k", SONAR_TOKEN: "s", GH_TOKEN: "g" })).toEqual({ PATH: "/bin", HOME: "/h", NVIDIA_API_KEY: "k" });
  });

  it("passes the build model to tirion when it is set", () => {
    expect(fixEnv({ PATH: "/bin", TIRION_BUILD_BASE_MODEL: "m" })).toEqual({ PATH: "/bin", HOME: "", NVIDIA_API_KEY: "", TIRION_BUILD_BASE_MODEL: "m" });
  });

  it("runs tirion headless in the worktree and reads the summary", async () => {
    const dir = mkdtempSync(join(tmpdir(), "nk-fix-"));
    const resultFile = join(dir, "r.json");
    const seen: { cmd: string; args: string[]; cwd: string }[] = [];
    const exec: Exec = async (cmd, args, opts) => {
      seen.push({ cmd, args, cwd: opts.cwd });
      writeFileSync(resultFile, JSON.stringify({ final_text: "Replaced list(x)[0]." }));
      return { code: 0, stdout: "", stderr: "" };
    };
    const r = await runFix(exec, "tirion", dir, "do it", resultFile, { PATH: "/bin" });
    expect(r).toEqual({ ok: true, exitCode: 0, summary: "Replaced list(x)[0]." });
    expect(seen[0]?.args.slice(0, 6)).toEqual(["--prompt", "do it", "--cd", dir, "--mode", "build"]);
    expect(seen[0]?.cwd).toBe(dir);
  });

  it("falls back to the last stderr line when there is no result file", async () => {
    const dir = mkdtempSync(join(tmpdir(), "nk-fix-"));
    const exec: Exec = async () => ({ code: 75, stdout: "", stderr: "x\nprovider failed: 503" });
    expect(await runFix(exec, "tirion", dir, "p", join(dir, "none.json"), {})).toEqual({ ok: false, exitCode: 75, summary: "provider failed: 503" });
  });
});
```

## do not
- do not change any other file.
- do not run git.

## acceptance
- `npx tsc --noEmit` exits 0
- `npx vitest run` passes (95 tests)
