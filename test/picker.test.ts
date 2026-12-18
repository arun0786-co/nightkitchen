import { describe, expect, it } from "vitest";
import { pick } from "../src/picker.ts";
import type { SonarIssue } from "../src/sonar.ts";

const issue = (key: string, rule: string, file: string, line: number | null): SonarIssue => ({ key, rule, file, line, message: "" });

describe("pick", () => {
  const issues = [
    issue("D", "docker:S7029", "Dockerfile", 17),
    issue("B", "python:S9000", "tests/b.py", 5),
    issue("A", "python:S9000", "tests/a.py", 9),
    issue("C", "python:S9000", "tests/a.py", 2),
    issue("X", "python:S4830", "httpie/x.py", 1)
  ];
  const allow = ["python:S9000", "docker:S7029"];

  it("takes the first allowed rule, then file, then line", () => {
    expect(pick(issues, new Set(), allow)?.key).toBe("C");
  });

  it("skips finished issues", () => {
    expect(pick(issues, new Set(["C", "A", "B"]), allow)?.key).toBe("D");
  });

  it("never picks a rule outside the allowlist", () => {
    expect(pick(issues, new Set(["A", "B", "C", "D"]), allow)).toBeUndefined();
  });

  it("orders a missing line first", () => {
    expect(pick([issue("N", "docker:S7029", "Dockerfile", null), issue("M", "docker:S7029", "Dockerfile", 3)], new Set(), allow)?.key).toBe("N");
  });
});
