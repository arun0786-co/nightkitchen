# 003 sonar client and picker

A small SonarQube Cloud client (issues and the quality gate of a pull request) and a pure picker.
Write each file below with exactly this content. Create no other files.

## files allowed
- src/sonar.ts
- src/picker.ts
- test/sonar.test.ts
- test/picker.test.ts

## src/sonar.ts
```ts
export type SonarIssue = {
  key: string;
  rule: string;
  file: string;
  line: number | null;
  message: string;
};

export type GateStatus = "OK" | "ERROR" | "NONE";

export type HttpResponse = { ok: boolean; status: number; json(): Promise<unknown> };
export type Fetch = (url: string, init: { headers: Record<string, string> }) => Promise<HttpResponse>;

type RawIssue = { key: string; rule: string; component: string; line?: number; message: string };

export class Sonar {
  readonly base: string;
  readonly token: string;
  readonly fetch: Fetch;

  constructor(opts: { token: string; fetch?: Fetch; base?: string }) {
    this.token = opts.token;
    this.base = opts.base ?? "https://sonarcloud.io";
    this.fetch = opts.fetch ?? (globalThis.fetch as unknown as Fetch);
  }

  private async get(path: string, params: Record<string, string>): Promise<HttpResponse> {
    const url = `${this.base}${path}?${new URLSearchParams(params).toString()}`;
    return this.fetch(url, { headers: { Authorization: `Bearer ${this.token}` } });
  }

  async issues(projectKey: string, rules: string[]): Promise<SonarIssue[]> {
    const res = await this.get("/api/issues/search", {
      componentKeys: projectKey,
      rules: rules.join(","),
      issueStatuses: "OPEN,CONFIRMED",
      ps: "500"
    });
    if (!res.ok) throw new Error(`sonar issues: http ${res.status}`);
    const body = (await res.json()) as { issues: RawIssue[] };
    return body.issues.map((i) => ({
      key: i.key,
      rule: i.rule,
      file: i.component.slice(i.component.indexOf(":") + 1),
      line: i.line ?? null,
      message: i.message
    }));
  }

  async gate(projectKey: string, pullRequest: number): Promise<GateStatus> {
    const res = await this.get("/api/qualitygates/project_status", {
      projectKey,
      pullRequest: String(pullRequest)
    });
    if (res.status === 404) return "NONE";
    if (!res.ok) throw new Error(`sonar gate: http ${res.status}`);
    const body = (await res.json()) as { projectStatus: { status: string } };
    const s = body.projectStatus.status;
    if (s === "OK") return "OK";
    if (s === "ERROR") return "ERROR";
    return "NONE";
  }
}
```

## src/picker.ts
```ts
import type { SonarIssue } from "./sonar.ts";

export function pick(issues: SonarIssue[], finished: Set<string>, allow: string[]): SonarIssue | undefined {
  const rank = (rule: string) => allow.indexOf(rule);
  return issues
    .filter((i) => rank(i.rule) >= 0 && !finished.has(i.key))
    .sort((a, b) => rank(a.rule) - rank(b.rule) || a.file.localeCompare(b.file) || (a.line ?? 0) - (b.line ?? 0) || a.key.localeCompare(b.key))[0];
}
```

## test/sonar.test.ts
```ts
import { describe, expect, it } from "vitest";
import { Sonar, type Fetch } from "../src/sonar.ts";

function fakeFetch(status: number, body: unknown, seen: string[] = []): Fetch {
  return async (url, init) => {
    seen.push(url, init.headers["Authorization"] ?? "");
    return { ok: status >= 200 && status < 300, status, json: async () => body };
  };
}

describe("Sonar.issues", () => {
  it("maps raw issues and sends the token", async () => {
    const seen: string[] = [];
    const s = new Sonar({
      token: "t0k",
      fetch: fakeFetch(200, { issues: [{ key: "K1", rule: "python:S9000", component: "proj:tests/test_cli.py", line: 28, message: "m" }, { key: "K2", rule: "docker:S7029", component: "proj:Dockerfile", message: "n" }] }, seen)
    });
    const issues = await s.issues("proj", ["python:S9000", "docker:S7029"]);
    expect(issues).toEqual([
      { key: "K1", rule: "python:S9000", file: "tests/test_cli.py", line: 28, message: "m" },
      { key: "K2", rule: "docker:S7029", file: "Dockerfile", line: null, message: "n" }
    ]);
    expect(seen[0]).toContain("/api/issues/search?componentKeys=proj&rules=python%3AS9000%2Cdocker%3AS7029");
    expect(seen[1]).toBe("Bearer t0k");
  });

  it("throws on an http error", async () => {
    const s = new Sonar({ token: "t", fetch: fakeFetch(500, {}) });
    await expect(s.issues("proj", [])).rejects.toThrow("sonar issues: http 500");
  });
});

describe("Sonar.gate", () => {
  it.each([
    ["OK", "OK"],
    ["ERROR", "ERROR"],
    ["NONE", "NONE"],
    ["WARN", "NONE"]
  ])("maps %s to %s", async (raw, want) => {
    const s = new Sonar({ token: "t", fetch: fakeFetch(200, { projectStatus: { status: raw } }) });
    expect(await s.gate("proj", 7)).toBe(want);
  });

  it("returns NONE when the pull request has no analysis yet", async () => {
    const s = new Sonar({ token: "t", fetch: fakeFetch(404, {}) });
    expect(await s.gate("proj", 7)).toBe("NONE");
  });

  it("throws on other http errors", async () => {
    const s = new Sonar({ token: "t", fetch: fakeFetch(401, {}) });
    await expect(s.gate("proj", 7)).rejects.toThrow("sonar gate: http 401");
  });
});
```

## test/picker.test.ts
```ts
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
```

## do not
- do not change any other file. no new dependencies.

## acceptance
- `npx tsc --noEmit` exits 0
- `npx vitest run test/sonar.test.ts test/picker.test.ts` shows 12 passed
