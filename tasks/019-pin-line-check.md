# 019 check the fix is on the flagged line

Night 1 (2026-12-19) merged seven action pins that were wrong. The crew resolved the commit sha for
the flagged action (for example `mislav/bump-homebrew-formula-action@v2`), but the playbook's
example said `uses: actions/checkout@<sha>`, and the model put the sha on the `actions/checkout`
line instead. The quality gate passed, because SonarQube does not flag `actions/checkout`. The
seven were reverted in PR #25 on the fork.

Changes:
1. src/fixer.ts: the S7637 playbook names the flagged action and its old ref; the context carries
   `pin = { action, ref, sha }` in place of `actionSha`.
2. src/verify.ts: `touchesLine(diffU0, line)` says whether a `git diff -U0` changes a given old line.
3. src/night.ts: the job stores `pin`; verify rejects a diff that does not change the flagged line,
   and for a pin it rejects unless the flagged line now reads `action@sha`.
4. tests.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

## files allowed
- src/fixer.ts
- src/verify.ts
- src/night.ts
- test/fixer.test.ts
- test/verify.test.ts
- test/night.test.ts

### edit 1: src/fixer.ts
find:
```ts
export type FixContext = { actionSha?: string };
```
replace:
```ts
export type Pin = { action: string; ref: string; sha: string };

export type FixContext = { pin?: Pin };
```

### edit 2: src/fixer.ts
find:
```ts
    case "githubactions:S7637":
      if (!ctx.actionSha) throw new Error("githubactions:S7637 needs the resolved action sha");
      return `On the \`uses:\` line${at}, replace the part after \`@\` with \`${ctx.actionSha}\` and add a trailing comment with the old ref, for example \`uses: actions/checkout@${ctx.actionSha} # v4\`.`;
```
replace:
```ts
    case "githubactions:S7637": {
      const p = ctx.pin;
      if (!p) throw new Error("githubactions:S7637 needs the resolved action sha");
      return `On the \`uses:\` line for \`${p.action}\`${at}, replace \`@${p.ref}\` with \`@${p.sha} # ${p.ref}\`. Leave every other \`uses:\` line as it is.`;
    }
```

### edit 3: src/verify.ts
find:
```ts
export function parsePytestFailures(out: string): string[] {
```
replace:
```ts
export function touchesLine(diffU0: string, line: number): boolean {
  for (const m of diffU0.matchAll(/^@@ -(\d+)(?:,(\d+))? /gm)) {
    const start = Number(m[1]);
    const count = m[2] === undefined ? 1 : Number(m[2]);
    if (count === 0 ? start === line : line >= start && line < start + count) return true;
  }
  return false;
}

export function parsePytestFailures(out: string): string[] {
```

### edit 4: src/night.ts
find:
```ts
import { fixPrompt, parseUses, runFix, type FixResult } from "./fixer.ts";
```
replace:
```ts
import { fixPrompt, parseUses, runFix, type FixResult, type Pin } from "./fixer.ts";
```

### edit 5: src/night.ts
find:
```ts
import { judgeDiff, newFailures, parsePytestFailures } from "./verify.ts";
```
replace:
```ts
import { judgeDiff, newFailures, parsePytestFailures, touchesLine } from "./verify.ts";
```

### edit 6: src/night.ts
find:
```ts
  actionSha?: string;
```
replace:
```ts
  pin?: Pin;
```

### edit 7: src/night.ts
find:
```ts
      if (job.issue.rule === "githubactions:S7637" && job.actionSha === undefined) {
        const uses = parseUses(readFileSync(join(job.dir, job.issue.file), "utf8"), job.issue.line ?? 0);
        if (!uses) return reject(d, job, "no uses: line to pin");
        job.actionSha = await actionSha(d.exec, d.repo, uses.action, uses.ref);
```
replace:
```ts
      if (job.issue.rule === "githubactions:S7637" && job.pin === undefined) {
        const uses = parseUses(readFileSync(join(job.dir, job.issue.file), "utf8"), job.issue.line ?? 0);
        if (!uses) return reject(d, job, "no uses: line to pin");
        job.pin = { ...uses, sha: await actionSha(d.exec, d.repo, uses.action, uses.ref) };
```

### edit 8: src/night.ts
find:
```ts
      const prompt = fixPrompt(job.issue, job.actionSha === undefined ? {} : { actionSha: job.actionSha });
```
replace:
```ts
      const prompt = fixPrompt(job.issue, job.pin === undefined ? {} : { pin: job.pin });
```

### edit 9: src/night.ts
find:
```ts
      const verdict = judgeDiff(stat, job.issue.file);
      if (!verdict.ok) {
        d.ledger.append("verified", job.issue.key, { ok: false, reason: verdict.reason, ...stat });
        return reject(d, job, verdict.reason);
      }
```
replace:
```ts
      const verdict = judgeDiff(stat, job.issue.file);
      if (!verdict.ok) {
        d.ledger.append("verified", job.issue.key, { ok: false, reason: verdict.reason, ...stat });
        return reject(d, job, verdict.reason);
      }
      const line = job.issue.line;
      let wrong = "";
      if (line !== null && !touchesLine((await d.exec("git", ["diff", "--cached", "-U0"], { cwd: job.dir })).stdout, line)) {
        wrong = `the diff does not change line ${line}`;
      } else if (job.pin !== undefined) {
        const now = parseUses(readFileSync(join(job.dir, job.issue.file), "utf8"), line ?? 0);
        if (now?.action !== job.pin.action || now.ref !== job.pin.sha) wrong = `line ${line} is not ${job.pin.action}@${job.pin.sha}`;
      }
      if (wrong !== "") {
        d.ledger.append("verified", job.issue.key, { ok: false, reason: wrong, ...stat });
        return reject(d, job, wrong);
      }
```

### edit 10: test/fixer.test.ts
find:
```ts
    for (const rule of ALLOWED_RULES) expect(playbook(issue(rule), { actionSha: "b".repeat(40) }).length).toBeGreaterThan(20);
```
replace:
```ts
    for (const rule of ALLOWED_RULES) expect(playbook(issue(rule), { pin: { action: "a/b", ref: "v1", sha: "b".repeat(40) } }).length).toBeGreaterThan(20);
```

### edit 11: test/fixer.test.ts
find:
```ts
    expect(playbook(issue("githubactions:S7637"), { actionSha: "c".repeat(40) })).toContain("c".repeat(40));
```
replace:
```ts
    const text = playbook(issue("githubactions:S7637", 21), { pin: { action: "mislav/bump-homebrew-formula-action", ref: "v2", sha: "c".repeat(40) } });
    expect(text).toBe(`On the \`uses:\` line for \`mislav/bump-homebrew-formula-action\` at line 21, replace \`@v2\` with \`@${"c".repeat(40)} # v2\`. Leave every other \`uses:\` line as it is.`);
    expect(text).not.toContain("actions/checkout");
```

### edit 12: test/verify.test.ts
find:
```ts
import { judgeDiff, newFailures, parseNumstat, parsePytestFailures } from "../src/verify.ts";
```
replace:
```ts
import { judgeDiff, newFailures, parseNumstat, parsePytestFailures, touchesLine } from "../src/verify.ts";

describe("touchesLine", () => {
  const diff = "diff --git a/x b/x\n@@ -15 +15 @@ jobs:\n-a\n+b\n@@ -40,3 +40,4 @@\n@@ -60,0 +62,2 @@\n";

  it("finds a changed single line", () => {
    expect(touchesLine(diff, 15)).toBe(true);
  });

  it("finds a line inside a changed range", () => {
    expect(touchesLine(diff, 42)).toBe(true);
    expect(touchesLine(diff, 43)).toBe(false);
  });

  it("counts an insertion after the line", () => {
    expect(touchesLine(diff, 60)).toBe(true);
  });

  it("misses a line the diff does not change", () => {
    expect(touchesLine(diff, 21)).toBe(false);
  });
});
```

### edit 13: test/night.test.ts
find:
```ts
  workflowFile: string;
  prState: string;
};
```
replace:
```ts
  workflowFile: string;
  afterFix: string;
  hunks: string;
  prState: string;
};
```

### edit 14: test/night.test.ts
find:
```ts
    workflowFile: "",
    prState: "OPEN",
```
replace:
```ts
    workflowFile: "",
    afterFix: "",
    hunks: "@@ -3 +3 @@\n",
    prState: "OPEN",
```

### edit 15: test/night.test.ts
find:
```ts
      if (sub === "diff --cached --numstat") return ok({ stdout: w.numstat });
```
replace:
```ts
      if (sub === "diff --cached --numstat") return ok({ stdout: w.numstat });
      if (sub === "diff --cached -U0") return ok({ stdout: w.hunks });
```

### edit 16: test/night.test.ts
find:
```ts
      writeFileSync(resultFile, JSON.stringify({ final_text: "Replaced list(x)[0] with next(iter(x))." }));
```
replace:
```ts
      writeFileSync(resultFile, JSON.stringify({ final_text: "Replaced list(x)[0] with next(iter(x))." }));
      if (w.afterFix !== "") writeFileSync(join(args[args.indexOf("--cd") + 1] ?? "", ".github", "workflows", "tests.yml"), w.afterFix);
```

### edit 17: test/night.test.ts
find:
```ts
    const { d, calls } = setup({ numstat: "1\t1\t.github/workflows/tests.yml\n", workflowFile: "steps:\n  - uses: actions/checkout@v4\n" });
    const job = await runIssue(d, pin);
    expect(job.actionSha).toBe("d".repeat(40));
```
replace:
```ts
    const { d, calls } = setup({
      numstat: "1\t1\t.github/workflows/tests.yml\n",
      workflowFile: "steps:\n  - uses: actions/checkout@v4\n",
      afterFix: `steps:\n  - uses: actions/checkout@${"d".repeat(40)} # v4\n`,
      hunks: "@@ -2 +2 @@\n"
    });
    const job = await runIssue(d, pin);
    expect(job.merged).toBe(true);
    expect(job.pin).toEqual({ action: "actions/checkout", ref: "v4", sha: "d".repeat(40) });
```

### edit 18: test/night.test.ts
find:
```ts
    expect(prompt).toContain("d".repeat(40));
  });
});
```
replace:
```ts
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
```

## do not
- do not change any other file.
- do not write a whole file. make each edit as one find-and-replace of exactly the find text, so every other line stays byte for byte as it was (indentation, final newline).
- do not leave out or reorder any line of a replace block.
- do not run git.

## acceptance
- `npx tsc --noEmit` exits 0
- `npx vitest run` passes (106 tests)
