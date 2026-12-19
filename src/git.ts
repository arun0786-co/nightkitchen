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

export async function remoteHead(exec: Exec, repo: Repo): Promise<string> {
  const out = await run(exec, "git", ["ls-remote", "origin", `refs/heads/${repo.base}`], repo.path);
  return out.split("\t")[0]?.trim() ?? "";
}

export async function prepareWorktree(exec: Exec, repo: Repo, dir: string, branch: string): Promise<void> {
  assertFork(repo);
  if (existsSync(dir)) return;
  await run(exec, "git", ["fetch", "origin", repo.base], repo.path);
  await run(exec, "git", ["worktree", "add", "-B", branch, dir, `origin/${repo.base}`], repo.path);
}

export async function resetWorktree(exec: Exec, dir: string, base: string): Promise<void> {
  await run(exec, "git", ["fetch", "origin", base], dir);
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
