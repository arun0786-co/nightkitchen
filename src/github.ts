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
