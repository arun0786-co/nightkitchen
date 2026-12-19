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

describe("Sonar.lastRevision", () => {
  it("returns the revision of the latest analysis", async () => {
    const seen: string[] = [];
    const s = new Sonar({ token: "t", fetch: fakeFetch(200, { analyses: [{ revision: "abc" }] }, seen) });
    expect(await s.lastRevision("proj")).toBe("abc");
    expect(seen[0]).toContain("/api/project_analyses/search?project=proj&ps=1");
  });

  it("returns null when the project has no analysis", async () => {
    const s = new Sonar({ token: "t", fetch: fakeFetch(200, { analyses: [] }) });
    expect(await s.lastRevision("proj")).toBeNull();
  });

  it("throws on an http error", async () => {
    const s = new Sonar({ token: "t", fetch: fakeFetch(503, {}) });
    await expect(s.lastRevision("proj")).rejects.toThrow("sonar analyses: http 503");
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
