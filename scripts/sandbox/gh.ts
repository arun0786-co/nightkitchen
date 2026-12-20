// stand-in for the gh cli, for the sandbox run: pull requests live in $NK_SANDBOX/prs.json and a merge
// squash-merges the branch into main of the sandbox origin.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Pr = { number: number; headRefName: string; state: string; createdAt: string; title: string };

const root = process.env.NK_SANDBOX ?? "";
const db = join(root, "prs.json");
const args = process.argv.slice(2);
const opt = (name: string): string => args[args.indexOf(name) + 1] ?? "";

const load = (): Pr[] => (existsSync(db) ? (JSON.parse(readFileSync(db, "utf8")) as Pr[]) : []);
function store(prs: Pr[]): void {
  writeFileSync(`${db}.tmp`, JSON.stringify(prs, null, 2));
  renameSync(`${db}.tmp`, db);
}
const git = (cwd: string, a: string[]) => execFileSync("git", a, { cwd, stdio: "pipe" });

const prs = load();
const [cmd, sub] = args;
const pr = prs.find((p) => p.number === Number(sub === "list" || sub === "create" ? -1 : args[2]));

if (cmd === "pr" && sub === "list") {
  const state = opt("--state").toUpperCase();
  const head = args.includes("--head") ? opt("--head") : undefined;
  console.log(JSON.stringify(prs.filter((p) => p.state === state && (head === undefined || p.headRefName === head))));
} else if (cmd === "pr" && sub === "create") {
  const n = prs.length + 1;
  prs.push({ number: n, headRefName: opt("--head"), state: "OPEN", createdAt: new Date().toISOString(), title: opt("--title") });
  store(prs);
  console.log(`https://sandbox.local/pull/${n}`);
} else if (cmd === "pr" && sub === "view" && pr) {
  console.log(pr.state);
} else if (cmd === "pr" && sub === "merge" && pr) {
  const clone = join(root, "merge");
  if (!existsSync(clone)) git(root, ["clone", "-q", join(root, "origin.git"), clone]);
  git(clone, ["fetch", "-q", "origin"]);
  git(clone, ["reset", "-q", "--hard", "origin/main"]);
  git(clone, ["merge", "-q", "--squash", `origin/${pr.headRefName}`]);
  git(clone, ["commit", "-q", "-m", pr.title]);
  git(clone, ["push", "-q", "origin", "HEAD:main", `:${pr.headRefName}`]);
  pr.state = "MERGED";
  store(prs);
} else if (cmd === "pr" && sub === "close" && pr) {
  pr.state = "CLOSED";
  store(prs);
} else {
  console.error(`sandbox gh: unsupported: ${args.join(" ")}`);
  process.exit(1);
}
