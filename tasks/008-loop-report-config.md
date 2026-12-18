# 008 crew loop, morning report, config

The crew loop (resume the open job, else pick the next allowlisted issue; give up on an issue
after three failed attempts; stop at the deadline), the morning report built only from the ledger,
and configuration from environment variables.
Write each file below with exactly this content. Create no other files.

## files allowed
- src/config.ts
- src/loop.ts
- src/report.ts
- test/config.test.ts
- test/loop.test.ts
- test/report.test.ts

## src/config.ts
```ts
import { join } from "node:path";

export type Config = {
  forkSlug: string;
  forkPath: string;
  base: string;
  sonarProject: string;
  sonarToken: string;
  nvidiaKey: string;
  model: string;
  stateDir: string;
  workRoot: string;
  tirion: string;
  python: string;
};

export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const need = (name: string): string => {
    const v = env[name];
    if (!v) throw new Error(`${name} is not set`);
    return v;
  };
  const home = need("HOME");
  const forkPath = env.NK_FORK_PATH ?? join(home, "workspace", "nk-fork");
  return {
    forkSlug: env.NK_FORK_SLUG ?? "arun0786-co/httpie",
    forkPath,
    base: env.NK_BASE ?? "master",
    sonarProject: env.NK_SONAR_PROJECT ?? "arun0786-co_httpie",
    sonarToken: need("SONAR_TOKEN"),
    nvidiaKey: need("NVIDIA_API_KEY"),
    model: env.NK_MODEL ?? "z-ai/glm-5.3-flash",
    stateDir: env.NK_STATE ?? "state",
    workRoot: env.NK_WORK ?? join(home, "workspace", "nk-work"),
    tirion: env.NK_TIRION ?? join(home, ".local", "bin", "tirion"),
    python: env.NK_PYTHON ?? join(forkPath, ".venv", "bin", "python")
  };
}
```

## src/loop.ts
```ts
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ALLOWED_RULES } from "./fixer.ts";
import type { Ledger } from "./ledger.ts";
import type { Job } from "./night.ts";
import { pick } from "./picker.ts";
import type { SonarIssue } from "./sonar.ts";

export function inFlight(stateDir: string, finished: Set<string>): SonarIssue | undefined {
  const dir = join(stateDir, "jobs");
  if (!existsSync(dir)) return undefined;
  for (const name of readdirSync(dir).filter((n) => n.endsWith(".json")).sort()) {
    const job = JSON.parse(readFileSync(join(dir, name), "utf8")) as Job;
    if (job.rejected === undefined && !job.merged && !finished.has(job.issue.key)) return job.issue;
  }
  return undefined;
}

export type LoopOptions = {
  stateDir: string;
  ledger: Ledger;
  listIssues: () => Promise<SonarIssue[]>;
  runIssue: (issue: SonarIssue) => Promise<Job>;
  until: Date;
  now: () => Date;
  sleep: (ms: number) => Promise<void>;
  log: (msg: string) => void;
  maxFailures?: number;
  idleMs?: number;
  errorMs?: number;
};

export async function crewLoop(o: LoopOptions): Promise<{ merged: number; rejected: number }> {
  const maxFailures = o.maxFailures ?? 3;
  const failures = new Map<string, number>();
  let merged = 0;
  let rejected = 0;
  while (o.now() < o.until) {
    let issue = inFlight(o.stateDir, o.ledger.finished());
    if (!issue) {
      try {
        issue = pick(await o.listIssues(), o.ledger.finished(), ALLOWED_RULES);
      } catch (err) {
        o.log(`sonar unavailable: ${String(err)}`);
        await o.sleep(o.errorMs ?? 60_000);
        continue;
      }
    }
    if (!issue) {
      o.log("no open issue on the allowlist; waiting");
      await o.sleep(o.idleMs ?? 600_000);
      continue;
    }
    o.log(`working on ${issue.key} (${issue.rule} ${issue.file}:${issue.line ?? "-"})`);
    try {
      const job = await o.runIssue(issue);
      if (job.merged) merged++;
      if (job.rejected !== undefined) rejected++;
      o.log(`${issue.key}: ${job.merged ? `merged pr ${job.pr}` : `rejected: ${job.rejected}`}`);
    } catch (err) {
      const n = (failures.get(issue.key) ?? 0) + 1;
      failures.set(issue.key, n);
      o.log(`${issue.key}: attempt ${n} failed: ${String(err)}`);
      if (n >= maxFailures) {
        o.ledger.append("rejected", issue.key, { reason: `gave up after ${n} failed attempts` });
        rejected++;
      }
      await o.sleep(o.errorMs ?? 60_000);
    }
  }
  return { merged, rejected };
}
```

## src/report.ts
```ts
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
```

## test/config.test.ts
```ts
import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/config.ts";

describe("loadConfig", () => {
  const env = { HOME: "/h", SONAR_TOKEN: "s", NVIDIA_API_KEY: "n" };

  it("fills the defaults", () => {
    expect(loadConfig(env)).toEqual({
      forkSlug: "arun0786-co/httpie",
      forkPath: "/h/workspace/nk-fork",
      base: "master",
      sonarProject: "arun0786-co_httpie",
      sonarToken: "s",
      nvidiaKey: "n",
      model: "z-ai/glm-5.3-flash",
      stateDir: "state",
      workRoot: "/h/workspace/nk-work",
      tirion: "/h/.local/bin/tirion",
      python: "/h/workspace/nk-fork/.venv/bin/python"
    });
  });

  it("takes overrides from NK_ variables", () => {
    const c = loadConfig({ ...env, NK_FORK_PATH: "/f", NK_MODEL: "m", NK_STATE: "/s" });
    expect([c.forkPath, c.python, c.model, c.stateDir]).toEqual(["/f", "/f/.venv/bin/python", "m", "/s"]);
  });

  it("refuses to start without a token", () => {
    expect(() => loadConfig({ HOME: "/h", NVIDIA_API_KEY: "n" })).toThrow("SONAR_TOKEN is not set");
    expect(() => loadConfig({ HOME: "/h", SONAR_TOKEN: "s" })).toThrow("NVIDIA_API_KEY is not set");
  });
});
```

## test/loop.test.ts
```ts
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
        listIssues: async () => [issue("B"), issue("X", "python:S4830"), issue("A")],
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

  it("gives up on an issue after three failed attempts", async () => {
    const { stateDir, ledger } = setup();
    const c = clock(5);
    let calls = 0;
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
        }
      })
    );
    expect(calls).toBe(3);
    expect(r.rejected).toBe(1);
    expect(ledger.read().at(-1)?.detail).toEqual({ reason: "gave up after 3 failed attempts" });
  });
});
```

## test/report.test.ts
```ts
import { describe, expect, it } from "vitest";
import type { LedgerEvent } from "../src/ledger.ts";
import { morningReport } from "../src/report.ts";

const ev = (at: string, kind: LedgerEvent["kind"], issueKey: string, detail: Record<string, unknown> = {}): LedgerEvent => ({ at, kind, issueKey, detail });
const url = (n: number) => `https://github.com/arun0786-co/httpie/pull/${n}`;

describe("morningReport", () => {
  it("says so when nothing was logged", () => {
    expect(morningReport([], url)).toBe("# nightkitchen morning report\n\nNo events were logged.\n");
  });

  it("lists merges, rejections and what went wrong", () => {
    const events = [
      ev("2026-12-20T18:00:00.000Z", "boot", "-"),
      ev("2026-12-20T18:01:00.000Z", "picked", "A", { rule: "python:S8519", file: "httpie/x.py", line: 125 }),
      ev("2026-12-20T18:20:00.000Z", "merged", "A", { pr: 4 }),
      ev("2026-12-20T18:21:00.000Z", "picked", "B", { rule: "docker:S7029", file: "Dockerfile", line: null }),
      ev("2026-12-20T18:30:00.000Z", "rejected", "B", { reason: "new test failures: t1" }),
      ev("2026-12-20T19:00:00.000Z", "boot", "-"),
      ev("2026-12-20T19:30:00.000Z", "rejected", "C", { reason: "gave up after 3 failed attempts" })
    ];
    expect(morningReport(events, url)).toBe(
      [
        "# nightkitchen morning report, 2026-12-20",
        "",
        "Window: 2026-12-20T18:00:00.000Z to 2026-12-20T19:30:00.000Z (90 min).",
        "Merged 1, rejected 2, crew starts 2, duplicate merges 0.",
        "",
        "## merged",
        "",
        "- python:S8519 in `httpie/x.py`:125: [PR #4](https://github.com/arun0786-co/httpie/pull/4)",
        "",
        "## rejected",
        "",
        "- docker:S7029 in `Dockerfile`: new test failures: t1",
        "- C: gave up after 3 failed attempts",
        "",
        "## what went wrong",
        "",
        "- The crew started 2 times; each restart resumed the open issue from its last checkpoint.",
        "- 1 rejected: new test failures.",
        "- 1 rejected: gave up after 3 failed attempts.",
        ""
      ].join("\n")
    );
  });

  it("reports duplicate merges", () => {
    const events = [ev("2026-12-20T18:00:00.000Z", "merged", "A", { pr: 1 }), ev("2026-12-20T18:05:00.000Z", "merged", "A", { pr: 2 })];
    const r = morningReport(events, url);
    expect(r).toContain("duplicate merges 1.");
    expect(r).toContain("- 1 issues were merged more than once.");
    expect(r).toContain("## rejected\n\nNone.");
  });

  it("says nothing went wrong on a clean night", () => {
    const r = morningReport([ev("2026-12-20T18:00:00.000Z", "boot", "-")], url);
    expect(r).toContain("## merged\n\nNone.");
    expect(r).toContain("## what went wrong\n\n- Nothing.\n");
  });
});
```

## do not
- do not change any other file. no new dependencies.

## acceptance
- `npx tsc --noEmit` exits 0
- `npx vitest run test/config.test.ts test/loop.test.ts test/report.test.ts` shows 14 passed
