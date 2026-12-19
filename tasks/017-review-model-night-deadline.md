# 017 reviewer model, night deadline

The Omega reviewer step used NK_MODEL (nemotron-3-ultra), which NVIDIA kept refusing on 2026-12-19
evening with `400 ... DEGRADED function cannot be invoked`, so even a good fix would fail at review.
Omega's withModelFallbacks did not switch models on that 400 in a live test (the call failed after
393 ms on the primary), so the reviewer gets its own setting: NK_REVIEW_MODEL, default
poolside/laguna-xs-2.1, which answered every check that evening.

Second, scripts/night.sh: `date -j -f "%H:%M"` keeps the current seconds, so the end time came out as
22:09:13 while the crew stopped at 22:09:00. night.sh then restarted the crew with `--until 22:09`,
which the crew read as 22:09 the next day. Parse the end time with seconds set to 00.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

## files allowed
- src/config.ts
- src/crew.ts
- test/config.test.ts
- scripts/night.sh

### edit 1: src/config.ts
find:
```ts
  fixModels: string[];
  stateDir: string;
```
replace:
```ts
  fixModels: string[];
  reviewModel: string;
  stateDir: string;
```

### edit 2: src/config.ts
find:
```ts
    fixModels: env.NK_FIX_MODELS?.split(",") ?? [model, "poolside/laguna-xs-2.1"],
    stateDir: env.NK_STATE ?? "state",
```
replace:
```ts
    fixModels: env.NK_FIX_MODELS?.split(",") ?? [model, "poolside/laguna-xs-2.1"],
    reviewModel: env.NK_REVIEW_MODEL ?? "poolside/laguna-xs-2.1",
    stateDir: env.NK_STATE ?? "state",
```

### edit 3: src/crew.ts
find:
```ts
  model: chatCompletionsModel({ id: "nvidia", baseUrl: "https://integrate.api.nvidia.com/v1", model: cfg.model, apiKey: cfg.nvidiaKey }),
```
replace:
```ts
  model: chatCompletionsModel({ id: "nvidia", baseUrl: "https://integrate.api.nvidia.com/v1", model: cfg.reviewModel, apiKey: cfg.nvidiaKey }),
```

### edit 4: test/config.test.ts
find:
```ts
      fixModels: ["nvidia/nemotron-3-ultra-550b-a55b", "poolside/laguna-xs-2.1"],
      stateDir: "state",
```
replace:
```ts
      fixModels: ["nvidia/nemotron-3-ultra-550b-a55b", "poolside/laguna-xs-2.1"],
      reviewModel: "poolside/laguna-xs-2.1",
      stateDir: "state",
```

### edit 5: scripts/night.sh
find:
```sh
end=$(date -j -f "%H:%M" "$until_hhmm" +%s)
```
replace:
```sh
end=$(date -j -f "%H:%M:%S" "$until_hhmm:00" +%s)
```

## do not
- do not change any other file.
- do not run git.

## acceptance
- `npx tsc --noEmit` exits 0
- `npx vitest run` passes (96 tests)
