import type { LedgerEvent } from "./ledger.ts";

type Detail = Record<string, unknown>;

const str = (v: unknown) => (v === undefined || v === null ? "" : String(v));

function minutes(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 60_000);
}

export function morningReport(events: LedgerEvent[], prUrl: (n: number) => string): string {
  if (events.length === 0) return "# nightkitchen morning report\n\nNo events were logged.\n";
  const first = events[0]!.at;
  const last = events.at(-1)!.at;
  const picked = new Map<string, Detail>();
  for (const e of events) if (e.kind === "picked") picked.set(e.issueKey, e.detail);
  const where = (key: string) => {
    const p = picked.get(key);
    return p ? `${str(p.rule)} in \`${str(p.file)}\`${p.line ? `:${str(p.line)}` : ""}` : key;
  };
  const merged = events.filter((e) => e.kind === "merged");
  const rejected = events.filter((e) => e.kind === "rejected");
  const boots = events.filter((e) => e.kind === "boot").length;
  const counts = new Map<string, number>();
  for (const e of merged) counts.set(e.issueKey, (counts.get(e.issueKey) ?? 0) + 1);
  const dups = [...counts].filter(([, n]) => n > 1).length;

  const lines = [
    `# nightkitchen morning report, ${first.slice(0, 10)}`,
    "",
    `Window: ${first} to ${last} (${minutes(first, last)} min).`,
    `Merged ${merged.length}, rejected ${rejected.length}, crew starts ${boots}, duplicate merges ${dups}.`,
    "",
    "## merged",
    ""
  ];
  if (merged.length === 0) lines.push("None.");
  for (const e of merged) {
    const pr = Number(e.detail.pr);
    lines.push(`- ${where(e.issueKey)}: [PR #${pr}](${prUrl(pr)})`);
  }
  lines.push("", "## rejected", "");
  if (rejected.length === 0) lines.push("None.");
  for (const e of rejected) lines.push(`- ${where(e.issueKey)}: ${str(e.detail.reason)}`);

  lines.push("", "## what went wrong", "");
  const wrong: string[] = [];
  if (boots > 1) wrong.push(`The crew started ${boots} times; each restart resumed the open issue from its last checkpoint.`);
  const reasons = new Map<string, number>();
  for (const e of rejected) {
    const r = str(e.detail.reason).split(":")[0] ?? "";
    reasons.set(r, (reasons.get(r) ?? 0) + 1);
  }
  for (const [r, n] of [...reasons].sort((a, b) => b[1] - a[1])) wrong.push(`${n} rejected: ${r}.`);
  if (dups > 0) wrong.push(`${dups} issues were merged more than once.`);
  if (wrong.length === 0) wrong.push("Nothing.");
  for (const w of wrong) lines.push(`- ${w}`);
  return lines.join("\n") + "\n";
}
