// stand-in for tirion, for the sandbox run: waits 20 s, as a model would, then removes
// `verify=False` from the line named in the prompt and writes a result file. its first fix for line 2 of
// demo/news.py also changes the timeout, so the run shows verify sending a fix back.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const opt = (name: string): string => args[args.indexOf(name) + 1] ?? "";
const m = /issue: \S+ in (\S+) line (\d+)/.exec(opt("--prompt"));
if (!m?.[1] || !m[2]) {
  console.error("sandbox tirion: no file and line in the prompt");
  process.exit(1);
}
await new Promise((r) => setTimeout(r, 20_000));
const file = join(opt("--cd"), m[1]);
const lines = readFileSync(file, "utf8").split("\n");
const i = Number(m[2]) - 1;
lines[i] = (lines[i] ?? "").replace(/,\s*verify=False/, "").replace(/verify=False,\s*/, "");
const sloppy = m[1] === "demo/news.py" && m[2] === "2" && !opt("--prompt").includes("was sent back");
if (sloppy) lines[i] = (lines[i] ?? "").replace("timeout=5", "timeout=50");
writeFileSync(file, lines.join("\n"));
writeFileSync(opt("--result-file"), JSON.stringify({ final_text: `removed verify=False on line ${m[2]} of ${m[1]}` }));
