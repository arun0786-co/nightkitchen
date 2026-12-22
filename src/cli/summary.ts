import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Ledger } from "../ledger.ts";
import { nightSummary, type ForkNight } from "../summary.ts";

const night = process.argv[2] ?? "";
if (!/^\d{4}-\d{2}-\d{2}$/.test(night)) throw new Error(`night must be YYYY-MM-DD, got ${night}`);
const dir = join("runs", night);
const forks: ForkNight[] = [];
for (const name of readdirSync(dir)) {
  const env = join("forks", `${name}.env`);
  if (!existsSync(env)) continue;
  const slug = /^NK_FORK_SLUG=(\S+)$/m.exec(readFileSync(env, "utf8"))?.[1] ?? name;
  forks.push({ name, slug, events: new Ledger(join(dir, name, "events.jsonl")).read() });
}
writeFileSync(join(dir, "README.md"), nightSummary(night, forks));
console.log(`wrote ${join(dir, "README.md")}`);
