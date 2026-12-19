import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Exec, ExecResult } from "../src/exec.ts";
import { assertFork, commitAndPush, prepareWorktree, remoteHead, removeWorktree, resetWorktree, stagedDiff, type Repo } from "../src/git.ts";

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

  it("fetches, then resets a worktree to the base", async () => {
    const { exec, calls } = fakeExec();
    await resetWorktree(exec, "/wt", "master");
    expect(calls.map((c) => c.args.join(" "))).toEqual(["fetch origin master", "reset --hard origin/master", "clean -fd"]);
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
    await expect(resetWorktree(exec, "/wt", "master")).rejects.toThrow("git fetch origin: exit 128: fatal: bad ref");
  });
});

describe("remoteHead", () => {
  it("reads the base branch sha from the fork", async () => {
    const { exec, calls } = fakeExec(() => ({ stdout: "13ca267\trefs/heads/master\n" }));
    expect(await remoteHead(exec, repo)).toBe("13ca267");
    expect(calls[0]).toEqual({ cmd: "git", args: ["ls-remote", "origin", "refs/heads/master"], cwd: "/fork" });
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
