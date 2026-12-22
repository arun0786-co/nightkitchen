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
  if (stat.removed > maxAdded) return { ok: false, reason: `${stat.removed} removed lines, limit ${maxAdded}` };
  return { ok: true, reason: "ok" };
}

export function touchesLine(diffU0: string, line: number): boolean {
  for (const m of diffU0.matchAll(/^@@ -(\d+)(?:,(\d+))? /gm)) {
    const start = Number(m[1]);
    const count = m[2] === undefined ? 1 : Number(m[2]);
    if (count === 0 ? start === line : line >= start && line < start + count) return true;
  }
  return false;
}

// an edit the rule did not ask for: a lost final newline, or (python rules) a number that was not on the changed lines
export function strayEdit(diffU0: string, rule: string): string {
  if (/^\+.*\n\\ No newline/m.test(diffU0) && !/^-.*\n\\ No newline/m.test(diffU0)) return "the file lost its final newline";
  if (!rule.startsWith("python:")) return "";
  const numbers = (sign: string) => {
    const lines = diffU0.split("\n").filter((l) => l.startsWith(sign) && !l.startsWith(sign.repeat(3)));
    return lines.flatMap((l) => l.slice(1).match(/(?<![\w.])\d[\w.]*|\.\d+\w*/g) ?? []);
  };
  const before = new Set(numbers("-"));
  const added = numbers("+").find((n) => !before.has(n));
  return added === undefined ? "" : `the fix introduces the number ${added}`;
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
