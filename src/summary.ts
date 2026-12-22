import type { LedgerEvent } from "./ledger.ts";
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

// one page for the whole night, linking to each fork's own report
export function nightSummary(night: string, forks: ForkNight[]): string {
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
    "## needs you",
    "",
    ...(todo.length > 0 ? todo : ["Nothing was rejected and no merge changed more than four lines. Spot-check a few anyway: the checks have been wrong before."]),
    "",
    "## by fork",
    "",
    "| fork | merged | sent back to Tirion | rejected | failed attempts | crew starts |",
    "|---|---|---|---|---|---|",
    ...rows,
    ""
  ].join("\n");
}
