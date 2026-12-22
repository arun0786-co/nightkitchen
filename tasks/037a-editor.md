# 037a an editor agent for the morning page

A second Omega agent writes the opening note of the morning page. It may not write a count itself: it writes
a placeholder, and the code fills in the number from the ledger. A bad note goes back once with the reason.

Create the file below with exactly this content. Change nothing else. Do not commit. Do not create any
other file.

## files allowed
- src/editor.ts (create)

## src/editor.ts
```ts
import { OmegaRuntime, ProviderRegistry, type ModelProvider } from "@future-agi/omega-core";

export type Facts = Record<string, string>;

export const editorSpec = (model: ModelProvider) => ({
  id: "editor",
  name: "Morning editor",
  instructions:
    "You write the opening note of a morning page for a developer who slept while a crew of agents fixed SonarQube issues. " +
    "Write 3 or 4 short complete sentences, plain and a little dry, like a night-shift cook leaving a note for the day shift. " +
    "Never write a number yourself, as a digit or as a word. Write the placeholder from the input instead; it is replaced by the bare number, so put the noun after it. " +
    "For example, {merged} fixes were merged. Use {merged}, {rejected}, {sent_back}, {retries} and {first_look} exactly once each. " +
    "Rejected issues were dropped, fixes sent back were redone by Tirion, and failed attempts were tried again. " +
    "The last sentence asks the reader to start with {first_look}. " +
    "Say only what the facts say. No greeting, no lists, no links, no praise for the crew.",
  model: model.id,
  tools: []
});

const NUMBER = /\d|\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|(?:thir|four|fif|six|seven|eigh|nine)teen|(?:twen|thir|for|fif|six|seven|eigh|nine)ty|dozens?|hundreds?|none|nothing|zero|every|all)\b/i;

// the editor may not write a count: it writes {merged} and code fills it in from the ledger
export function noteProblem(text: string, facts: Facts): string {
  const used = [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? "");
  const unknown = used.find((k) => !(k in facts));
  if (unknown !== undefined) return `{${unknown}} is not one of the facts`;
  const missing = ["merged", "rejected", "sent_back", "retries", "first_look"].find((k) => !used.includes(k));
  if (missing !== undefined) return `{${missing}} is missing`;
  if (new Set(used).size < used.length) return "a placeholder is used twice";
  const word = NUMBER.exec(text.replace(/\{(\w+)\}/g, ""));
  if (word) return `it says "${word[0]}", use a placeholder or leave it out`;
  if (text.length > 700 || /[<>[\]|#`]|https?:/.test(text)) return "it must be a short plain paragraph";
  return "";
}

// the note, or "" when the editor got it wrong twice
export async function morningNote(model: ModelProvider, facts: Facts): Promise<string> {
  const runtime = new OmegaRuntime({ providers: new ProviderRegistry().register(model) });
  const list = Object.entries(facts).map(([k, v]) => `{${k}}: ${v}`).join("\n");
  let problem = "";
  for (let i = 0; i < 2; i++) {
    const again = problem === "" ? "" : `\n\nYour last note was sent back: ${problem}.`;
    const out = await runtime.run(editorSpec(model), { input: `Facts of the night:\n${list}${again}` });
    const text = String(out.content).replace(/\s+/g, " ").trim();
    problem = noteProblem(text, facts);
    if (problem === "") return text.replace(/\{(\w+)\}/g, (_whole, k: string) => facts[k] ?? "");
  }
  return "";
}
```

acceptance:
- npx tsc --noEmit
