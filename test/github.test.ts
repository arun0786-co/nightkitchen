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
