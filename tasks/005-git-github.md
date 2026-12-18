# 005 git and github

Worktree and pull request helpers. Every step must be safe to run twice (a crash can repeat it).
All GitHub calls go through the `gh` CLI with an explicit `--repo`, and the code refuses to touch
the upstream project. Write each file below with exactly this content. Create no other files.

## files allowed
- src/git.ts
- src/github.ts
- test/git.test.ts
- test/github.test.ts

## src/git.ts
```ts
import { existsSync } from "node:fs";
import type { Exec } from "./exec.ts";
import { parseNumstat, type DiffStat } from "./verify.ts";

export type Repo = { slug: string; path: string; base: string };

export const UPSTREAM_BLOCKLIST = ["httpie/cli", "httpie/httpie"];

export function assertFork(repo: Repo): void {
  if (UPSTREAM_BLOCKLIST.includes(repo.slug.toLowerCase())) throw new Error(`refusing to work on upstream ${repo.slug}`);
}

export async function run(exec: Exec, cmd: string, args: string[], cwd: string): Promise<string> {
  const r = await exec(cmd, args, { cwd });
  if (r.code !== 0) throw new Error(`${cmd} ${args.slice(0, 2).join(" ")}: exit ${r.code}: ${r.stderr.trim().slice(0, 300)}`);
  return r.stdout;
}

export async function prepareWorktree(exec: Exec, repo: Repo, dir: string, branch: string): Promise<void> {
  assertFork(repo);
  if (existsSync(dir)) return;
  await run(exec, "git", ["fetch", "origin", repo.base], repo.path);
  await run(exec, "git", ["worktree", "add", "-B", branch, dir, `origin/${repo.base}`], repo.path);
}

export async function resetWorktree(exec: Exec, dir: string, base: string): Promise<void> {
  await run(exec, "git", ["reset", "--hard", `origin/${base}`], dir);
  await run(exec, "git", ["clean", "-fd"], dir);
}

export async function stagedDiff(exec: Exec, dir: string): Promise<DiffStat> {
  await run(exec, "git", ["add", "-A"], dir);
  return parseNumstat(await run(exec, "git", ["diff", "--cached", "--numstat"], dir));
}

export async function commitAndPush(exec: Exec, dir: string, branch: string, message: string): Promise<void> {
  await run(exec, "git", ["add", "-A"], dir);
  const staged = await exec("git", ["diff", "--cached", "--quiet"], { cwd: dir });
  if (staged.code === 1) await run(exec, "git", ["commit", "-m", message], dir);
  await run(exec, "git", ["push", "-f", "origin", branch], dir);
}

export async function removeWorktree(exec: Exec, repo: Repo, dir: string): Promise<void> {
  if (!existsSync(dir)) return;
  await run(exec, "git", ["worktree", "remove", "--force", dir], repo.path);
}
```

## src/github.ts
```ts
import type { Exec } from "./exec.ts";
import { assertFork, run, type Repo } from "./git.ts";

export async function findOpenPr(exec: Exec, repo: Repo, branch: string): Promise<number | null> {
  assertFork(repo);
  const out = await run(exec, "gh", ["pr", "list", "--repo", repo.slug, "--head", branch, "--state", "open", "--json", "number"], repo.path);
  const list = JSON.parse(out) as { number: number }[];
  return list[0]?.number ?? null;
}

export async function openPr(exec: Exec, repo: Repo, branch: string, title: string, body: string): Promise<number> {
  const existing = await findOpenPr(exec, repo, branch);
  if (existing !== null) return existing;
  const out = await run(exec, "gh", ["pr", "create", "--repo", repo.slug, "--base", repo.base, "--head", branch, "--title", title, "--body", body], repo.path);
  const n = Number(out.trim().split("/").pop());
  if (!Number.isInteger(n)) throw new Error(`gh pr create: no pr number in ${out.trim()}`);
  return n;
}

export async function prState(exec: Exec, repo: Repo, n: number): Promise<string> {
  assertFork(repo);
  return (await run(exec, "gh", ["pr", "view", String(n), "--repo", repo.slug, "--json", "state", "-q", ".state"], repo.path)).trim();
}

export async function mergePr(exec: Exec, repo: Repo, n: number): Promise<void> {
  if ((await prState(exec, repo, n)) === "MERGED") return;
  await run(exec, "gh", ["pr", "merge", String(n), "--repo", repo.slug, "--squash", "--delete-branch"], repo.path);
}

export async function closePr(exec: Exec, repo: Repo, n: number, comment: string): Promise<void> {
  if ((await prState(exec, repo, n)) !== "OPEN") return;
  await run(exec, "gh", ["pr", "close", String(n), "--repo", repo.slug, "--comment", comment], repo.path);
}

export async function actionSha(exec: Exec, repo: Repo, action: string, ref: string): Promise<string> {
  const sha = (await run(exec, "gh", ["api", `repos/${action}/commits/${ref}`, "--jq", ".sha"], repo.path)).trim();
  if (!/^[0-9a-f]{40}$/.test(sha)) throw new Error(`no commit sha for ${action}@${ref}`);
  return sha;
}
```

## test/git.test.ts
```ts
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Exec, ExecResult } from "../src/exec.ts";
import { assertFork, commitAndPush, prepareWorktree, removeWorktree, resetWorktree, stagedDiff, type Repo } from "../src/git.ts";

type Call = { cmd: string; args: string[]; cwd: string };

function fakeExec(answer: (c: Call) => Partial<ExecResult> = () => ({})): { exec: Exec; calls: Call[] } {
  const calls: Call[] = [];
  const exec: Exec = async (cmd, args, opts) => {
    const c = { cmd, args, cwd: opts.cwd };
    calls.push(c);
    return { code: 0, stdout: "", stderr: "", ...answer(c) };
  };
  return { exec, calls };
}

const repo: Repo = { slug: "arun0786-co/httpie", path: "/fork", base: "master" };

describe("assertFork", () => {
  it("refuses the upstream project", () => {
    expect(() => assertFork({ ...repo, slug: "httpie/cli" })).toThrow("refusing to work on upstream httpie/cli");
    expect(() => assertFork({ ...repo, slug: "HTTPie/HTTPie" })).toThrow();
  });

  it("allows the fork", () => {
    expect(() => assertFork(repo)).not.toThrow();
  });
});

describe("worktrees", () => {
  it("creates a worktree from the fetched base branch", async () => {
    const { exec, calls } = fakeExec();
    const dir = join(mkdtempSync(join(tmpdir(), "nk-git-")), "wt");
    await prepareWorktree(exec, repo, dir, "nk/K1");
    expect(calls.map((c) => [c.cmd, ...c.args].join(" "))).toEqual(["git fetch origin master", `git worktree add -B nk/K1 ${dir} origin/master`]);
    expect(calls[0]?.cwd).toBe("/fork");
  });

  it("reuses an existing worktree", async () => {
    const { exec, calls } = fakeExec();
    await prepareWorktree(exec, repo, tmpdir(), "nk/K1");
    expect(calls).toEqual([]);
  });

  it("resets a worktree to the base", async () => {
    const { exec, calls } = fakeExec();
    await resetWorktree(exec, "/wt", "master");
    expect(calls.map((c) => c.args.join(" "))).toEqual(["reset --hard origin/master", "clean -fd"]);
  });

  it("removes only an existing worktree", async () => {
    const { exec, calls } = fakeExec();
    await removeWorktree(exec, repo, join(tmpdir(), "nk-missing-dir-xyz"));
    expect(calls).toEqual([]);
    await removeWorktree(exec, repo, tmpdir());
    expect(calls[0]?.args).toEqual(["worktree", "remove", "--force", tmpdir()]);
  });

  it("throws with the command and stderr when git fails", async () => {
    const { exec } = fakeExec(() => ({ code: 128, stderr: "fatal: bad ref" }));
    await expect(resetWorktree(exec, "/wt", "master")).rejects.toThrow("git reset --hard: exit 128: fatal: bad ref");
  });
});

describe("stagedDiff", () => {
  it("stages everything and parses the numstat", async () => {
    const { exec, calls } = fakeExec((c) => (c.args[0] === "diff" ? { stdout: "2\t1\ttests/a.py\n" } : {}));
    expect(await stagedDiff(exec, "/wt")).toEqual({ files: ["tests/a.py"], added: 2, removed: 1 });
    expect(calls[0]?.args).toEqual(["add", "-A"]);
  });
});

describe("commitAndPush", () => {
  it("commits staged changes and pushes", async () => {
    const { exec, calls } = fakeExec((c) => (c.args[0] === "diff" ? { code: 1 } : {}));
    await commitAndPush(exec, "/wt", "nk/K1", "fix S9000");
    expect(calls.map((c) => c.args.join(" "))).toEqual(["add -A", "diff --cached --quiet", "commit -m fix S9000", "push -f origin nk/K1"]);
  });

  it("skips the commit when nothing is staged", async () => {
    const { exec, calls } = fakeExec();
    await commitAndPush(exec, "/wt", "nk/K1", "fix S9000");
    expect(calls.map((c) => c.args[0])).toEqual(["add", "diff", "push"]);
  });
});
```

## test/github.test.ts
```ts
import { describe, expect, it } from "vitest";
import type { Exec, ExecResult } from "../src/exec.ts";
import type { Repo } from "../src/git.ts";
import { actionSha, closePr, findOpenPr, mergePr, openPr, prState } from "../src/github.ts";

type Call = { cmd: string; args: string[] };

function fakeGh(answer: (args: string[]) => Partial<ExecResult>): { exec: Exec; calls: Call[] } {
  const calls: Call[] = [];
  const exec: Exec = async (cmd, args) => {
    calls.push({ cmd, args });
    return { code: 0, stdout: "", stderr: "", ...answer(args) };
  };
  return { exec, calls };
}

const repo: Repo = { slug: "arun0786-co/httpie", path: "/fork", base: "master" };

describe("pull requests", () => {
  it("finds an open pr for a branch", async () => {
    const { exec, calls } = fakeGh(() => ({ stdout: '[{"number":12}]' }));
    expect(await findOpenPr(exec, repo, "nk/K1")).toBe(12);
    expect(calls[0]?.args).toEqual(["pr", "list", "--repo", "arun0786-co/httpie", "--head", "nk/K1", "--state", "open", "--json", "number"]);
  });

  it("returns null when there is none", async () => {
    const { exec } = fakeGh(() => ({ stdout: "[]" }));
    expect(await findOpenPr(exec, repo, "nk/K1")).toBeNull();
  });

  it("reuses an open pr instead of opening a second one", async () => {
    const { exec, calls } = fakeGh(() => ({ stdout: '[{"number":12}]' }));
    expect(await openPr(exec, repo, "nk/K1", "t", "b")).toBe(12);
    expect(calls).toHaveLength(1);
  });

  it("opens a pr on the fork and reads its number", async () => {
    const { exec, calls } = fakeGh((args) => (args[1] === "list" ? { stdout: "[]" } : { stdout: "https://github.com/arun0786-co/httpie/pull/7\n" }));
    expect(await openPr(exec, repo, "nk/K1", "title", "body")).toBe(7);
    expect(calls[1]?.args).toEqual(["pr", "create", "--repo", "arun0786-co/httpie", "--base", "master", "--head", "nk/K1", "--title", "title", "--body", "body"]);
  });

  it("throws when gh prints no pr url", async () => {
    const { exec } = fakeGh((args) => (args[1] === "list" ? { stdout: "[]" } : { stdout: "weird" }));
    await expect(openPr(exec, repo, "nk/K1", "t", "b")).rejects.toThrow("no pr number");
  });

  it("refuses the upstream repo", async () => {
    const { exec, calls } = fakeGh(() => ({ stdout: "[]" }));
    await expect(openPr(exec, { ...repo, slug: "httpie/cli" }, "nk/K1", "t", "b")).rejects.toThrow("refusing");
    expect(calls).toEqual([]);
  });

  it("reads the pr state", async () => {
    const { exec } = fakeGh(() => ({ stdout: "OPEN\n" }));
    expect(await prState(exec, repo, 7)).toBe("OPEN");
  });

  it("merges an open pr with squash", async () => {
    const { exec, calls } = fakeGh((args) => (args[1] === "view" ? { stdout: "OPEN" } : {}));
    await mergePr(exec, repo, 7);
    expect(calls[1]?.args).toEqual(["pr", "merge", "7", "--repo", "arun0786-co/httpie", "--squash", "--delete-branch"]);
  });

  it("does not merge twice", async () => {
    const { exec, calls } = fakeGh(() => ({ stdout: "MERGED" }));
    await mergePr(exec, repo, 7);
    expect(calls).toHaveLength(1);
  });

  it("closes only an open pr", async () => {
    const closed = fakeGh(() => ({ stdout: "CLOSED" }));
    await closePr(closed.exec, repo, 7, "why");
    expect(closed.calls).toHaveLength(1);
    const open = fakeGh((args) => (args[1] === "view" ? { stdout: "OPEN" } : {}));
    await closePr(open.exec, repo, 7, "why");
    expect(open.calls[1]?.args).toEqual(["pr", "close", "7", "--repo", "arun0786-co/httpie", "--comment", "why"]);
  });
});

describe("actionSha", () => {
  it("resolves an action ref to a full sha", async () => {
    const sha = "a".repeat(40);
    const { exec, calls } = fakeGh(() => ({ stdout: sha + "\n" }));
    expect(await actionSha(exec, repo, "actions/checkout", "v4")).toBe(sha);
    expect(calls[0]?.args).toEqual(["api", "repos/actions/checkout/commits/v4", "--jq", ".sha"]);
  });

  it("throws on anything that is not a sha", async () => {
    const { exec } = fakeGh(() => ({ stdout: "Not Found" }));
    await expect(actionSha(exec, repo, "actions/checkout", "v4")).rejects.toThrow("no commit sha");
  });
});
```

## do not
- do not change any other file. no new dependencies.

## acceptance
- `npx tsc --noEmit` exits 0
- `npx vitest run test/git.test.ts test/github.test.ts` shows 22 passed
