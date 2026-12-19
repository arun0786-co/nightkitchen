# 018 wait for sonar after a merge

Run 1 (2026-12-19) merged PR #4 in tests/test_downloads.py at 18:13:52 and picked the next issue in
the same file one second later. SonarQube's analysis of the new master is dated 18:14:05, so the
crew got the old line number (45); the fix added a line above it, and laguna spent 15 minutes
looking for the code at the wrong line.

Changes:
1. src/sonar.ts: `lastRevision(projectKey)` reads the revision of the latest analysis from
   /api/project_analyses/search.
2. src/git.ts: `remoteHead(exec, repo)` reads the base branch sha with `git ls-remote`.
3. src/crew.ts: before listing issues, wait (30 s steps, at most 10 min) until SonarQube's latest
   analysis is of the fork's current master.
4. src/fixer.ts: the prompt says the line number can be a few lines off.
5. tests for 1 and 2.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

## files allowed
- src/sonar.ts
- src/git.ts
- src/crew.ts
- src/fixer.ts
- test/sonar.test.ts
- test/git.test.ts

### edit 1: src/sonar.ts
find:
```ts

  async gate(projectKey: string, pullRequest: number): Promise<GateStatus> {
```
replace:
```ts

  async lastRevision(projectKey: string): Promise<string | null> {
    const res = await this.get("/api/project_analyses/search", { project: projectKey, ps: "1" });
    if (!res.ok) throw new Error(`sonar analyses: http ${res.status}`);
    const body = (await res.json()) as { analyses: { revision?: string }[] };
    return body.analyses[0]?.revision ?? null;
  }

  async gate(projectKey: string, pullRequest: number): Promise<GateStatus> {
```

### edit 2: src/git.ts
find:
```ts
  return r.stdout;
}
```
replace:
```ts
  return r.stdout;
}

export async function remoteHead(exec: Exec, repo: Repo): Promise<string> {
  const out = await run(exec, "git", ["ls-remote", "origin", `refs/heads/${repo.base}`], repo.path);
  return out.split("\t")[0]?.trim() ?? "";
}
```

### edit 3: src/crew.ts
find:
```ts
import { crewLoop } from "./loop.ts";
import { runIssue, type Deps } from "./night.ts";
```
replace:
```ts
import { crewLoop } from "./loop.ts";
import { remoteHead } from "./git.ts";
import { runIssue, type Deps } from "./night.ts";
```

### edit 4: src/crew.ts
find:
```ts
  listIssues: () => sonar.issues(cfg.sonarProject, ALLOWED_RULES),
```
replace:
```ts
  listIssues: async () => {
    // after a merge, wait (up to 10 min) for sonar to analyse the new master, so line numbers are current
    const head = await remoteHead(realExec, d.repo);
    for (let i = 0; i < 20 && (await sonar.lastRevision(cfg.sonarProject)) !== head; i++) await sleep(30_000);
    return sonar.issues(cfg.sonarProject, ALLOWED_RULES);
  },
```

### edit 5: src/fixer.ts
find:
```ts
    `sonar message: ${issue.message}`,
    "",
```
replace:
```ts
    `sonar message: ${issue.message}`,
    "the line number can be a few lines off if the file changed since the analysis; fix the code the message describes near that line.",
    "",
```

### edit 6: test/sonar.test.ts
find:
```ts

describe("Sonar.gate", () => {
```
replace:
```ts

describe("Sonar.lastRevision", () => {
  it("returns the revision of the latest analysis", async () => {
    const seen: string[] = [];
    const s = new Sonar({ token: "t", fetch: fakeFetch(200, { analyses: [{ revision: "abc" }] }, seen) });
    expect(await s.lastRevision("proj")).toBe("abc");
    expect(seen[0]).toContain("/api/project_analyses/search?project=proj&ps=1");
  });

  it("returns null when the project has no analysis", async () => {
    const s = new Sonar({ token: "t", fetch: fakeFetch(200, { analyses: [] }) });
    expect(await s.lastRevision("proj")).toBeNull();
  });

  it("throws on an http error", async () => {
    const s = new Sonar({ token: "t", fetch: fakeFetch(503, {}) });
    await expect(s.lastRevision("proj")).rejects.toThrow("sonar analyses: http 503");
  });
});

describe("Sonar.gate", () => {
```

### edit 7: test/git.test.ts
find:
```ts
import { assertFork, commitAndPush, prepareWorktree, removeWorktree, resetWorktree, stagedDiff, type Repo } from "../src/git.ts";
```
replace:
```ts
import { assertFork, commitAndPush, prepareWorktree, remoteHead, removeWorktree, resetWorktree, stagedDiff, type Repo } from "../src/git.ts";
```

### edit 8: test/git.test.ts
find:
```ts

describe("stagedDiff", () => {
```
replace:
```ts

describe("remoteHead", () => {
  it("reads the base branch sha from the fork", async () => {
    const { exec, calls } = fakeExec(() => ({ stdout: "13ca267\trefs/heads/master\n" }));
    expect(await remoteHead(exec, repo)).toBe("13ca267");
    expect(calls[0]).toEqual({ cmd: "git", args: ["ls-remote", "origin", "refs/heads/master"], cwd: "/fork" });
  });
});

describe("stagedDiff", () => {
```

## do not
- do not change any other file.
- do not run git.

## acceptance
- `npx tsc --noEmit` exits 0
- `npx vitest run` passes (100 tests)
