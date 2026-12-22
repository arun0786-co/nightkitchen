import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chatCompletionsModel } from "@future-agi/omega-core";
import { loadConfig } from "../config.ts";
import { morningNote } from "../editor.ts";
import { Ledger } from "../ledger.ts";
import { nightFacts, nightSummary, type ForkNight } from "../summary.ts";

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

// the page is already on disk, so a slow or broken model costs only the note
const giveUpAt = setTimeout(() => {
  console.log("the editor took too long; page left without a note");
  process.exit(0);
}, 180_000);
try {
  const cfg = loadConfig(process.env);
  const model = chatCompletionsModel({ id: "nvidia", baseUrl: cfg.modelUrl, model: cfg.reviewModel, apiKey: cfg.nvidiaKey });
  const note = await morningNote(model, nightFacts(forks));
  if (note !== "") writeFileSync(join(dir, "README.md"), nightSummary(night, forks, note));
  console.log(note === "" ? "the editor's note was turned down twice; left out" : "added the editor's note");
} catch (err) {
  console.log(`no editor's note: ${String(err)}`);
}
clearTimeout(giveUpAt);
