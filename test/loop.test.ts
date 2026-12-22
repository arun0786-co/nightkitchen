import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { Ledger } from "../src/ledger.ts";
import { crewLoop, inFlight, type LoopOptions } from "../src/loop.ts";
import type { Job } from "../src/night.ts";
import type { SonarIssue } from "../src/sonar.ts";

const issue = (key: string, rule = "python:S9000"): SonarIssue => ({ key, rule, file: `tests/${key}.py`, line: 1, message: "" });

function clock(steps: number) {
  let t = 0;
  return { now: () => new Date(t), until: new Date(steps), sleep: async () => void t++, tick: () => t++ };
}

function opts(over: Partial<LoopOptions> & { stateDir: string; ledger: Ledger }): LoopOptions {
  const c = clock(1);
  return {
    listIssues: async () => [],
    runIssue: async () => {
      throw new Error("not set");
    },
    giveUp: async () => {},
    until: c.until,
    now: c.now,
    sleep: c.sleep,
    log: () => {},
    ...over
  };
}

const setup = () => {
  const stateDir = mkdtempSync(join(tmpdir(), "nk-loop-"));
  return { stateDir, ledger: new Ledger(join(stateDir, "events.jsonl")) };
};

const writeJob = (stateDir: string, job: Job) => {
  mkdirSync(join(stateDir, "jobs"), { recursive: true });
  writeFileSync(join(stateDir, "jobs", `${job.issue.key}.json`), JSON.stringify(job));
};

describe("inFlight", () => {
  it("finds nothing without a jobs folder", () => {
    expect(inFlight(setup().stateDir, new Set())).toBeUndefined();
  });

  it("finds an unfinished job and skips finished ones", () => {
    const { stateDir } = setup();
    writeJob(stateDir, { issue: issue("A"), branch: "nk/A", dir: "/w/A", merged: true });
    writeJob(stateDir, { issue: issue("B"), branch: "nk/B", dir: "/w/B", rejected: "x" });
    writeJob(stateDir, { issue: issue("C"), branch: "nk/C", dir: "/w/C" });
    writeJob(stateDir, { issue: issue("D"), branch: "nk/D", dir: "/w/D" });
    expect(inFlight(stateDir, new Set(["C"]))?.key).toBe("D");
  });
});

describe("crewLoop", () => {
  it("logs why a merged fix needed a second try", async () => {
    const { stateDir, ledger } = setup();
    const lines: string[] = [];
    const runIssue = async (i: SonarIssue): Promise<Job> => {
      ledger.append("merged", i.key, { pr: 7 });
      return { issue: i, branch: "b", dir: "/w", merged: true, pr: 7, feedback: "too big" };
    };
    await crewLoop(opts({ stateDir, ledger, listIssues: async () => [issue("A")], runIssue, exitWhenIdle: true, log: (m) => lines.push(m) }));
    expect(lines).toContain("A: merged pr 7, on the second try (sent back: too big)");
  });

  it("never sleeps past the deadline", async () => {
    const { stateDir, ledger } = setup();
    let t = 0;
    const slept: number[] = [];
    await crewLoop(
      opts({
        stateDir,
        ledger,
        until: new Date(1000),
        now: () => new Date(t),
        sleep: async (ms) => {
          slept.push(ms);
          t += ms + 1;
        },
        idleMs: 600_000
      })
    );
    expect(slept).toEqual([1000]);
  });

  it("works through the allowlisted issues until the deadline", async () => {
    const { stateDir, ledger } = setup();
    const c = clock(3);
    const ran: string[] = [];
    const r = await crewLoop(
      opts({
        stateDir,
        ledger,
        until: c.until,
        now: c.now,
        sleep: c.sleep,
        listIssues: async () => [issue("B"), issue("X", "python:S930"), issue("A")],
        runIssue: async (i) => {
          ran.push(i.key);
          ledger.append("merged", i.key, { pr: 1 });
          c.tick();
          return { issue: i, branch: "", dir: "", merged: true, pr: 1 };
        }
      })
    );
    expect(ran).toEqual(["A", "B"]);
    expect(r).toEqual({ merged: 2, rejected: 0 });
  });

  it("resumes the in-flight job before asking sonar", async () => {
    const { stateDir, ledger } = setup();
    writeJob(stateDir, { issue: issue("Z"), branch: "nk/Z", dir: "/w/Z" });
    const ran: string[] = [];
    const c = clock(1);
    await crewLoop(
      opts({
        stateDir,
        ledger,
        until: c.until,
        now: c.now,
        sleep: c.sleep,
        listIssues: async () => {
          throw new Error("should not be called");
        },
        runIssue: async (i) => {
          ran.push(i.key);
          c.tick();
          return { issue: i, branch: "", dir: "", rejected: "tests" };
        }
      })
    );
    expect(ran).toEqual(["Z"]);
  });

  it("waits when sonar is down", async () => {
    const { stateDir, ledger } = setup();
    const logs: string[] = [];
    await crewLoop(opts({ stateDir, ledger, listIssues: async () => Promise.reject(new Error("503")), log: (m) => logs.push(m) }));
    expect(logs[0]).toContain("sonar unavailable: Error: 503");
  });

  it("idles when nothing is left", async () => {
    const { stateDir, ledger } = setup();
    const logs: string[] = [];
    await crewLoop(opts({ stateDir, ledger, log: (m) => logs.push(m) }));
    expect(logs).toEqual(["no open issue on the allowlist; waiting"]);
  });

  it("exits when nothing is left and exitWhenIdle is set", async () => {
    const { stateDir, ledger } = setup();
    const logs: string[] = [];
    let slept = 0;
    await crewLoop(opts({ stateDir, ledger, log: (m) => logs.push(m), sleep: async () => { slept++; }, exitWhenIdle: true }));
    expect(logs).toEqual(["no open issue on the allowlist; done"]);
    expect(slept).toBe(0);
  });

  it("counts attempts that failed before a restart", async () => {
    const { stateDir, ledger } = setup();
    ledger.append("failed", "A", { attempt: 1 });
    ledger.append("failed", "A", { attempt: 2 });
    const gaveUp: string[] = [];
    const giveUp = async (i: SonarIssue) => void gaveUp.push(i.key);
    const runIssue = async () => {
      throw new Error("still broken");
    };
    await crewLoop(opts({ stateDir, ledger, listIssues: async () => [issue("A")], runIssue, giveUp }));
    expect(gaveUp).toEqual(["A"]);
  });

  it("gives up on an issue after three failed attempts", async () => {
    const { stateDir, ledger } = setup();
    const c = clock(5);
    let calls = 0;
    const gaveUp: string[] = [];
    const r = await crewLoop(
      opts({
        stateDir,
        ledger,
        until: c.until,
        now: c.now,
        sleep: c.sleep,
        listIssues: async () => [issue("A")],
        runIssue: async () => {
          calls++;
          throw new Error("model 503");
        },
        giveUp: async (i, reason) => void gaveUp.push(`${i.key}: ${reason}`)
      })
    );
    expect(calls).toBe(3);
    expect(gaveUp).toEqual(["A: gave up after 3 failed attempts"]);
    expect(r.rejected).toBe(1);
    expect(ledger.read().at(-1)?.detail).toEqual({ reason: "gave up after 3 failed attempts" });
    expect(ledger.read().filter((e) => e.kind === "failed").map((e) => e.detail)).toEqual([1, 2, 3].map((attempt) => ({ attempt, error: "Error: model 503" })));
  });
});
