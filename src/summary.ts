import type { LedgerEvent } from "./ledger.ts";
import { nightWork } from "./nightwork.ts";
import { ist } from "./report.ts";

export type ForkNight = { name: string; slug: string; events: LedgerEvent[] };

const count = (events: LedgerEvent[], kind: LedgerEvent["kind"]) => events.filter((e) => e.kind === kind).length;

function lengthText(from: string, to: string): string {
  const min = Math.round((Date.parse(to) - Date.parse(from)) / 60_000);
  return `${Math.floor(min / 60)} h ${min % 60} min`;
}

// what a person should look at first: rejected issues, then the merged changes with the most lines
function needsYou(f: ForkNight): string[] {
  const place = new Map<string, string>();
  const size = new Map<string, number>();
  for (const e of f.events) {
    if (e.kind === "picked") place.set(e.issueKey, `${String(e.detail.rule)} in \`${String(e.detail.file)}\``);
    if (e.kind === "verified") size.set(e.issueKey, Number(e.detail.added) + Number(e.detail.removed));
  }
  const at = (e: LedgerEvent) => `${f.name}: ${place.get(e.issueKey) ?? e.issueKey}`;
  const rejected = f.events.filter((e) => e.kind === "rejected").map((e) => `- ${at(e)} was rejected (${String(e.detail.reason)}).`);
  const big = f.events
    .filter((e) => e.kind === "merged" && (size.get(e.issueKey) ?? 0) > 4)
    .map((e) => `- ${at(e)} changed ${size.get(e.issueKey)} lines: read [PR #${String(e.detail.pr)}](https://github.com/${f.slug}/pull/${String(e.detail.pr)}).`);
  return [...rejected, ...big];
}

// what the editor agent may use in its note; the counts come from the ledger
export function nightFacts(forks: ForkNight[]): Record<string, string> {
  const worked = forks.filter((f) => f.events.length > 0);
  const total = (kind: LedgerEvent["kind"]) => String(worked.reduce((n, f) => n + count(f.events, kind), 0));
  const todo = worked.flatMap(needsYou).length;
  return {
    merged: total("merged"),
    rejected: total("rejected"),
    sent_back: total("sent_back"),
    retries: total("failed"),
    projects: worked.map((f) => f.name).join(", "),
    first_look: todo === 0 ? "a few merges picked at random" : `the ${todo} ${todo === 1 ? "item" : "items"} listed under needs you`
  };
}

// one page for the whole night, linking to each fork's own report
export function nightSummary(night: string, forks: ForkNight[], note = ""): string {
  const worked = forks.filter((f) => f.events.length > 0);
  const times = worked.flatMap((f) => f.events.map((e) => e.at)).sort((a, b) => a.localeCompare(b));
  const first = times[0];
  const last = times.at(-1);
  if (!first || !last) return `# night of ${night}\n\nNo events were logged.\n`;
  const total = (kind: LedgerEvent["kind"]) => worked.reduce((n, f) => n + count(f.events, kind), 0);
  const rows = worked.map((f) => {
    const n = (kind: LedgerEvent["kind"]) => count(f.events, kind);
    return `| [${f.name}](${f.name}/morning-report.md) | ${n("merged")} | ${n("sent_back")} | ${n("rejected")} | ${n("failed")} | ${n("boot")} |`;
  });
  const todo = worked.flatMap(needsYou);
  return [
    `# good morning: ${total("merged")} fixes merged, ${total("rejected")} rejected`,
    "",
    `Night of ${night}. First event ${ist(first).slice(11)}, last event ${ist(last).slice(11)} IST (${lengthText(first, last)}).`,
    "",
    ...(note === "" ? [] : [`> ${note}`, ">", "> *The editor agent wrote this note. The counts in it were filled in from the ledger.*", ""]),
    "## needs you",
    "",
    ...(todo.length > 0 ? todo : ["Nothing was rejected and no merge changed more than four lines. Spot-check a few anyway: the checks have been wrong before."]),
    "",
    ...nightWork(worked),
    "## by fork",
    "",
    "| fork | merged | sent back to Tirion | rejected | failed attempts | crew starts |",
    "|---|---|---|---|---|---|",
    ...rows,
    ""
  ].join("\n");
}
