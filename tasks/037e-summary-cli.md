# 037e ask the editor when the page is written

The page is written first and rewritten with the note, so a slow or broken model costs only the note.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else. Do not commit.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/cli/summary.ts

### edit 1: src/cli/summary.ts
find:
```ts
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Ledger } from "../ledger.ts";
import { nightSummary, type ForkNight } from "../summary.ts";

const night = process.argv[2] ?? "";
```
replace:
```ts
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chatCompletionsModel } from "@future-agi/omega-core";
import { loadConfig } from "../config.ts";
import { morningNote } from "../editor.ts";
import { Ledger } from "../ledger.ts";
import { nightFacts, nightSummary, type ForkNight } from "../summary.ts";

const night = process.argv[2] ?? "";
```

### edit 2: src/cli/summary.ts
find:
```ts
}
writeFileSync(join(dir, "README.md"), nightSummary(night, forks));
console.log(`wrote ${join(dir, "README.md")}`);```
replace:
```ts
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
```

acceptance:
- npx tsc --noEmit
