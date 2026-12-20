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
    for (const rule of ALLOWED_RULES) expect(playbook(issue(rule), { pin: { action: "a/b", ref: "v1", sha: "b".repeat(40) } }).length).toBeGreaterThan(20);
  });

  it("names the line", () => {
    expect(playbook(issue("docker:S7029", 17))).toBe("Replace the `ADD` instruction at line 17 with `COPY`, leaving its arguments unchanged.");
  });

  it("leaves the line out when sonar gave none", () => {
    expect(playbook(issue("docker:S7029", null))).toBe("Replace the `ADD` instruction with `COPY`, leaving its arguments unchanged.");
  });

  it("puts the resolved sha into the pinning playbook", () => {
    const text = playbook(issue("githubactions:S7637", 21), { pin: { action: "mislav/bump-homebrew-formula-action", ref: "v2", sha: "c".repeat(40) } });
    const sha = "c".repeat(40);
    expect(text).toBe(`On the \`uses:\` line for \`mislav/bump-homebrew-formula-action\` at line 21, replace \`@v2\` with \`@${sha} # v2\`. Other lines may hold the same text; change line 21 only, for example with \`sed -i '' '21s|@v2|@${sha} # v2|' tests/test_cli.py\`. Leave every other \`uses:\` line as it is.`);
    expect(text).not.toContain("actions/checkout");
  });

  it("refuses to pin without a sha", () => {
    expect(() => playbook(issue("githubactions:S7637"))).toThrow("needs the resolved action sha");
  });

  it("tells the model to drop verify=False", () => {
    expect(playbook(issue("python:S4830", 44))).toBe("Remove the `verify=False` argument from the call at line 44, so the default certificate check is used. Change nothing else on the line.");
  });

  it("refuses an unknown rule", () => {
    expect(() => playbook(issue("python:S930"))).toThrow("no playbook for python:S930");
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
