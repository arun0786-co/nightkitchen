import type { LedgerEvent } from "./ledger.ts";

type Detail = Record<string, unknown>;

const str = (v: unknown) => (v === undefined || v === null ? "" : String(v));

function minutes(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 60_000);
}

// "2026-12-20 23:05" in IST (UTC+5:30), the crew's home time zone
export function ist(at: string, plusMin = 0): string {
  return new Date(Date.parse(at) + (330 + plusMin) * 60_000).toISOString().slice(0, 16).replace("T", " ");
}

// a mermaid gantt chart with one bar per issue and a marker at every crew restart
export function timeline(events: LedgerEvent[]): string[] {
  const start = new Map<string, string>();
  const names = new Map<string, string>();
  const rows: string[] = [];
  const label = (key: string) => (names.get(key) ?? key).replace(/[:#;]/g, " ");
  for (const e of events) {
    if (e.kind === "picked" && !start.has(e.issueKey)) {
      start.set(e.issueKey, e.at);
      const line = e.detail.line ? ` line ${str(e.detail.line)}` : "";
      names.set(e.issueKey, `${str(e.detail.file).split("/").pop()}${line} (${str(e.detail.rule).split(":").pop()})`);
    }
    if (e.kind === "boot" && e !== events[0]) rows.push(`  crew restart :milestone, ${ist(e.at)}, 0m`);
    if (e.kind !== "merged" && e.kind !== "rejected") continue;
    const from = start.get(e.issueKey) ?? e.at;
    const tag = e.kind === "merged" ? `done` : `crit`;
    const span = Math.max(1, minutes(from, e.at));
    rows.push(`  ${label(e.issueKey)} :${tag}, ${ist(from)}, ${span}m`);
  }
  return ["```mermaid", "gantt", "  dateFormat YYYY-MM-DD HH:mm", "  axisFormat %H:%M", ...rows, "```"];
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
    `# nightkitchen morning report, ${ist(first).slice(0, 10)}`,
    "",
    `Window: ${ist(first)} to ${ist(last).slice(11)} IST (${minutes(first, last)} min).`,
    `Merged ${merged.length}, rejected ${rejected.length}, crew starts ${boots}, duplicate merges ${dups}.`,
    "",
    "## the night at a glance",
    "",
    "Grey bars merged, red bars were rejected, diamonds are crew restarts.",
    "",
    ...timeline(events),
    "",
    "## merged",
    ""
  ];
  const fix = new Map<string, Detail>();
  const verified = new Map<string, Detail>();
  for (const e of events) if (e.kind === "fixed" && e.detail.exitCode === 0) fix.set(e.issueKey, e.detail);
  for (const e of events) if (e.kind === "verified" && e.detail.ok === true) verified.set(e.issueKey, e.detail);
  if (merged.length === 0) lines.push("None.");
  for (const e of merged) {
    const pr = Number(e.detail.pr);
    const model = str(fix.get(e.issueKey)?.model).split("/").pop();
    lines.push(`- ${where(e.issueKey)}: [PR #${pr}](${prUrl(pr)})${model ? `, fixed by ${model}` : ""}`);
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
  const failed = new Map<string, number>();
  for (const e of events) {
    if (e.kind !== "fixed" || e.detail.exitCode === 0) continue;
    const m = str(e.detail.model).split("/").pop() ?? "";
    failed.set(m, (failed.get(m) ?? 0) + 1);
  }
  for (const [m, n] of failed) wrong.push(`Tirion with ${m} failed ${n} times; each time the issue was retried later.`);
  for (const e of events) {
    if (e.kind === "failed") wrong.push(`Attempt ${str(e.detail.attempt)} on ${where(e.issueKey)} failed: ${str(e.detail.error)}.`);
  }
  for (const e of events) {
    if (e.kind === "sent_back") wrong.push(`The first fix for ${where(e.issueKey)} went back to Tirion: ${str(e.detail.reason)}.`);
  }
  if (wrong.length === 0) wrong.push("Nothing the crew noticed. Its checks can miss things.");
  for (const w of wrong) lines.push(`- ${w}`);

  const big = merged
    .map((e) => ({ pr: Number(e.detail.pr), d: verified.get(e.issueKey) }))
    .filter((x) => Number(x.d?.added) + Number(x.d?.removed) > 4)
    .sort((a, b) => Number(b.d?.added) + Number(b.d?.removed) - Number(a.d?.added) - Number(a.d?.removed));
  if (big.length > 0) {
    lines.push("", "## check these first", "", "The crew's checks can be wrong. These merged PRs changed more than four lines:", "");
    for (const x of big) lines.push(`- [PR #${x.pr}](${prUrl(x.pr)}): +${str(x.d?.added)} -${str(x.d?.removed)}`);
  }
  return lines.join("\n") + "\n";
}
