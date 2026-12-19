# 016 fix model fallback (edit form)

NVIDIA's free endpoints fail in two ways we saw on 2026-12-19: glm held requests open for 300 s, and
nemotron-3-ultra answered `400 ... DEGRADED function cannot be invoked`. Tirion has no model failover,
so the crew does it: the fix step runs tirion with each model in `fixModels` in turn (through
TIRION_BUILD_BASE_MODEL), resetting the worktree between tries, and stops at the first that exits 0.
Default list: NK_MODEL (nemotron-3-ultra), then poolside/laguna-xs-2.1 (qwen4-35b-a3b failed 18 of 21
tirion tool calls in a trial, so it is not on the list). NK_FIX_MODELS="a,b" overrides it. The
ledger's `fixed` event records the model. The tirion result file path is now absolute: tirion runs in
the worktree, so the relative path was never written.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

## files allowed
- src/config.ts
- src/crew.ts
- src/night.ts
- test/config.test.ts
- test/night.test.ts

### edit 1: src/config.ts
find:
```ts
  model: string;
  stateDir: string;
```
replace:
```ts
  model: string;
  fixModels: string[];
  stateDir: string;
```

### edit 2: src/config.ts
find:
```ts
  const forkPath = env.NK_FORK_PATH ?? join(home, "workspace", "nk-fork");
  return {
```
replace:
```ts
  const forkPath = env.NK_FORK_PATH ?? join(home, "workspace", "nk-fork");
  const model = env.NK_MODEL ?? "nvidia/nemotron-3-ultra-550b-a55b";
  return {
```

### edit 3: src/config.ts
find:
```ts
    model: env.NK_MODEL ?? "nvidia/nemotron-3-ultra-550b-a55b",
```
replace:
```ts
    model,
    fixModels: env.NK_FIX_MODELS?.split(",") ?? [model, "poolside/laguna-xs-2.1"],
```

### edit 4: src/crew.ts
find:
```ts
  env: { ...process.env, TIRION_BUILD_BASE_MODEL: cfg.model },
```
replace:
```ts
  env: process.env,
  fixModels: cfg.fixModels,
```

### edit 5: src/night.ts
find:
```ts
import { join } from "node:path";
```
replace:
```ts
import { dirname, join, resolve } from "node:path";
```

### edit 6: src/night.ts
find:
```ts
import { fixPrompt, parseUses, runFix } from "./fixer.ts";
```
replace:
```ts
import { fixPrompt, parseUses, runFix, type FixResult } from "./fixer.ts";
```

### edit 7: src/night.ts
find:
```ts
  tirion: string;
  python: string;
```
replace:
```ts
  tirion: string;
  fixModels: string[];
  python: string;
```

### edit 8: src/night.ts
find:
```ts
      const resultFile = join(d.stateDir, "tirion", `${safe(job.issue.key)}.json`);
      mkdirSync(join(resultFile, ".."), { recursive: true });
      const r = await runFix(d.exec, d.tirion, job.dir, prompt, resultFile, d.env);
      d.ledger.append("fixed", job.issue.key, { exitCode: r.exitCode, summary: r.summary, resultFile });
```
replace:
```ts
      const resultFile = resolve(d.stateDir, "tirion", `${safe(job.issue.key)}.json`);
      mkdirSync(dirname(resultFile), { recursive: true });
      let r: FixResult = { ok: false, exitCode: 1, summary: "no fix model" };
      let model = "";
      for (const m of d.fixModels) {
        model = m;
        r = await runFix(d.exec, d.tirion, job.dir, prompt, resultFile, { ...d.env, TIRION_BUILD_BASE_MODEL: m });
        if (r.ok) break;
        await resetWorktree(d.exec, job.dir, d.repo.base);
      }
      d.ledger.append("fixed", job.issue.key, { model, exitCode: r.exitCode, summary: r.summary, resultFile });
```

### edit 9: test/config.test.ts
find:
```ts
      model: "nvidia/nemotron-3-ultra-550b-a55b",
      stateDir: "state",
```
replace:
```ts
      model: "nvidia/nemotron-3-ultra-550b-a55b",
      fixModels: ["nvidia/nemotron-3-ultra-550b-a55b", "poolside/laguna-xs-2.1"],
      stateDir: "state",
```

### edit 10: test/config.test.ts
find:
```ts
    expect([c.forkPath, c.python, c.model, c.stateDir]).toEqual(["/f", "/f/.venv/bin/python", "m", "/s"]);
  });
```
replace:
```ts
    expect([c.forkPath, c.python, c.model, c.stateDir]).toEqual(["/f", "/f/.venv/bin/python", "m", "/s"]);
    expect(c.fixModels[0]).toBe("m");
    expect(loadConfig({ ...env, NK_FIX_MODELS: "a,b" }).fixModels).toEqual(["a", "b"]);
  });
```

### edit 11: test/night.test.ts
find:
```ts
  tirionCode: number;
  gate: GateStatus;
```
replace:
```ts
  tirionCode: number;
  failModels: string[];
  gate: GateStatus;
```

### edit 12: test/night.test.ts
find:
```ts
type Call = { cmd: string; args: string[] };
```
replace:
```ts
type Call = { cmd: string; args: string[]; model?: string };
```

### edit 13: test/night.test.ts
find:
```ts
    tirionCode: 0,
    gate: "OK",
```
replace:
```ts
    tirionCode: 0,
    failModels: [],
    gate: "OK",
```

### edit 14: test/night.test.ts
find:
```ts
  const exec: Exec = async (cmd, args) => {
    calls.push({ cmd, args });
```
replace:
```ts
  const exec: Exec = async (cmd, args, opts) => {
    const model = opts.env?.TIRION_BUILD_BASE_MODEL;
    calls.push(model === undefined ? { cmd, args } : { cmd, args, model });
```

### edit 15: test/night.test.ts
find:
```ts
      return ok({ code: w.tirionCode });
```
replace:
```ts
      return ok({ code: model !== undefined && w.failModels.includes(model) ? 1 : w.tirionCode });
```

### edit 16: test/night.test.ts
find:
```ts
    tirion: "tirion",
    python: "python",
```
replace:
```ts
    tirion: "tirion",
    fixModels: ["m1", "m2"],
    python: "python",
```

### edit 17: test/night.test.ts
find:
```ts
    expect((await runIssue(d, issue)).rejected).toBe("new test failures: tests/test_new.py::test_b");
  });
```
replace:
```ts
    expect((await runIssue(d, issue)).rejected).toBe("new test failures: tests/test_new.py::test_b");
  });

  it("tries the next model when tirion fails on one", async () => {
    const { d, calls } = setup({ failModels: ["m1"] });
    expect((await runIssue(d, issue)).merged).toBe(true);
    expect(calls.filter((c) => c.cmd === "tirion").map((c) => c.model)).toEqual(["m1", "m2"]);
  });
```

## do not
- do not change any other file.
- do not run git.

## acceptance
- `npx tsc --noEmit` exits 0
- `npx vitest run` passes (96 tests)
