# 025 service urls from the environment

The finalist judges run the pull-the-plug test on their own machines. To make that possible without
a SonarQube token, a GitHub fork or a model key, the crew must be able to talk to local stand-ins
(card 026). Two new settings: `NK_SONAR_URL` (default `https://sonarcloud.io`) and `NK_MODEL_URL`
(default `https://integrate.api.nvidia.com/v1`). The defaults keep the real behaviour.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/config.ts
- src/crew.ts
- test/config.test.ts

### edit 1: src/config.ts
find:
```ts
  sonarProject: string;
  sonarToken: string;
  nvidiaKey: string;
```
replace:
```ts
  sonarProject: string;
  sonarUrl: string;
  sonarToken: string;
  modelUrl: string;
  nvidiaKey: string;
```

### edit 2: src/config.ts
find:
```ts
    sonarProject: env.NK_SONAR_PROJECT ?? "arun0786-co_httpie",
    sonarToken: need("SONAR_TOKEN"),
    nvidiaKey: need("NVIDIA_API_KEY"),
```
replace:
```ts
    sonarProject: env.NK_SONAR_PROJECT ?? "arun0786-co_httpie",
    sonarUrl: env.NK_SONAR_URL ?? "https://sonarcloud.io",
    sonarToken: need("SONAR_TOKEN"),
    modelUrl: env.NK_MODEL_URL ?? "https://integrate.api.nvidia.com/v1",
    nvidiaKey: need("NVIDIA_API_KEY"),
```

### edit 3: src/crew.ts
find:
```ts

const sonar = new Sonar({ token: cfg.sonarToken });
const d: Deps = {
```
replace:
```ts

const sonar = new Sonar({ token: cfg.sonarToken, base: cfg.sonarUrl });
const d: Deps = {
```

### edit 4: src/crew.ts
find:
```ts
  gate: (pr) => sonar.gate(cfg.sonarProject, pr),
  model: chatCompletionsModel({ id: "nvidia", baseUrl: "https://integrate.api.nvidia.com/v1", model: cfg.reviewModel, apiKey: cfg.nvidiaKey }),
  stateDir: cfg.stateDir,
```
replace:
```ts
  gate: (pr) => sonar.gate(cfg.sonarProject, pr),
  model: chatCompletionsModel({ id: "nvidia", baseUrl: cfg.modelUrl, model: cfg.reviewModel, apiKey: cfg.nvidiaKey }),
  stateDir: cfg.stateDir,
```

### edit 5: test/config.test.ts
find:
```ts
      sonarProject: "arun0786-co_httpie",
      sonarToken: "s",
      nvidiaKey: "n",
```
replace:
```ts
      sonarProject: "arun0786-co_httpie",
      sonarUrl: "https://sonarcloud.io",
      sonarToken: "s",
      modelUrl: "https://integrate.api.nvidia.com/v1",
      nvidiaKey: "n",
```

### edit 6: test/config.test.ts
find:
```ts
    expect(loadConfig({ ...env, NK_FIX_MODELS: "a,b" }).fixModels).toEqual(["a", "b"]);
  });
```
replace:
```ts
    expect(loadConfig({ ...env, NK_FIX_MODELS: "a,b" }).fixModels).toEqual(["a", "b"]);
    const u = loadConfig({ ...env, NK_SONAR_URL: "http://127.0.0.1:1", NK_MODEL_URL: "http://127.0.0.1:1/v1" });
    expect([u.sonarUrl, u.modelUrl]).toEqual(["http://127.0.0.1:1", "http://127.0.0.1:1/v1"]);
  });
```
