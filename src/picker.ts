import type { SonarIssue } from "./sonar.ts";

export function pick(issues: SonarIssue[], finished: Set<string>, allow: string[]): SonarIssue | undefined {
  const rank = (rule: string) => allow.indexOf(rule);
  return issues
    .filter((i) => rank(i.rule) >= 0 && !finished.has(i.key))
    .sort((a, b) => rank(a.rule) - rank(b.rule) || a.file.localeCompare(b.file) || (a.line ?? 0) - (b.line ?? 0) || a.key.localeCompare(b.key))[0];
}
