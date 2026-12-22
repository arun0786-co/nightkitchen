import { readFileSync } from "node:fs";
import type { Exec } from "./exec.ts";
import type { SonarIssue } from "./sonar.ts";

export const ALLOWED_RULES = [
  "python:S8519",
  "python:S9000",
  "python:S8510",
  "python:S3699",
  "python:S6903",
  "docker:S6500",
  "githubactions:S7637",
  "python:S9152",
  "python:S4830"
];

export type Pin = { action: string; ref: string; sha: string };

export type FixContext = { pin?: Pin; feedback?: string };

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
    case "githubactions:S7637": {
      const p = ctx.pin;
      if (!p) throw new Error("githubactions:S7637 needs the resolved action sha");
      const only = issue.line === null ? "" : ` Other lines may hold the same text; change line ${issue.line} only, for example with \`sed -i '' '${issue.line}s|@${p.ref}|@${p.sha} # ${p.ref}|' ${issue.file}\`.`;
      return `On the \`uses:\` line for \`${p.action}\`${at}, replace \`@${p.ref}\` with \`@${p.sha} # ${p.ref}\`.${only} Leave every other \`uses:\` line as it is.`;
    }
    case "python:S9152":
      return `The generator's cleanup after \`yield\`${at} is skipped when the caller's code raises. Put the \`yield\` in a \`try:\` block and move the statements after it, in the same function, into a \`finally:\` block. Keep the statements themselves unchanged.`;
    case "python:S4830":
      return `Remove the \`verify=False\` argument from the call${at}, so the default certificate check is used. Change nothing else on the line.`;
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
    "the line number can be a few lines off if the file changed since the analysis; fix the code the message describes near that line.",
    "",
    `what to do: ${playbook(issue, ctx)}`,
    "",
    ...(ctx.feedback === undefined ? [] : [`your last fix for this issue was sent back: ${ctx.feedback.slice(0, 300)}. do not repeat that.`, ""]),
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
