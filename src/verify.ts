export type DiffStat = { files: string[]; added: number; removed: number };

export function parseNumstat(out: string): DiffStat {
  const files: string[] = [];
  let added = 0;
  let removed = 0;
  for (const line of out.split("\n")) {
    const [a, r, file] = line.split("\t");
    if (!file) continue;
    files.push(file);
    added += Number(a) || 0;
    removed += Number(r) || 0;
  }
  return { files, added, removed };
}

export function judgeDiff(stat: DiffStat, issueFile: string, maxAdded = 19): { ok: boolean; reason: string } {
  if (stat.files.length === 0) return { ok: false, reason: "no change" };
  if (stat.files.length > 1 || stat.files[0] !== issueFile) return { ok: false, reason: `touched ${stat.files.join(", ")}, only ${issueFile} allowed` };
  if (stat.added > maxAdded) return { ok: false, reason: `${stat.added} added lines, limit ${maxAdded}` };
  return { ok: true, reason: "ok" };
}

export function parsePytestFailures(out: string): string[] {
  const ids = new Set<string>();
  for (const line of out.split("\n")) {
    const m = /^(FAILED|ERROR) (\S+)/.exec(line);
    if (m?.[2]) ids.add(m[2]);
  }
  return [...ids].sort((a, b) => a.localeCompare(b));
}

export function newFailures(baseline: string[], now: string[]): string[] {
  const known = new Set(baseline);
  return now.filter((id) => !known.has(id));
}
