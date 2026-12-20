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
      sonarUrl: "https://sonarcloud.io",
      sonarToken: "s",
      modelUrl: "https://integrate.api.nvidia.com/v1",
      nvidiaKey: "n",
      model: "nvidia/nemotron-3-ultra-550b-a55b",
      fixModels: ["nvidia/nemotron-3-ultra-550b-a55b", "poolside/laguna-xs-2.1"],
      reviewModel: "poolside/laguna-xs-2.1",
      stateDir: "state",
      workRoot: "/h/workspace/nk-work",
      tirion: "/h/.local/bin/tirion",
      python: "/h/workspace/nk-fork/.venv/bin/python"
    });
  });

  it("takes overrides from NK_ variables", () => {
    const c = loadConfig({ ...env, NK_FORK_PATH: "/f", NK_MODEL: "m", NK_STATE: "/s" });
    expect([c.forkPath, c.python, c.model, c.stateDir]).toEqual(["/f", "/f/.venv/bin/python", "m", "/s"]);
    expect(c.fixModels[0]).toBe("m");
    expect(loadConfig({ ...env, NK_FIX_MODELS: "a,b" }).fixModels).toEqual(["a", "b"]);
    const u = loadConfig({ ...env, NK_SONAR_URL: "http://127.0.0.1:1", NK_MODEL_URL: "http://127.0.0.1:1/v1" });
    expect([u.sonarUrl, u.modelUrl]).toEqual(["http://127.0.0.1:1", "http://127.0.0.1:1/v1"]);
  });

  it("refuses to start without a token", () => {
    expect(() => loadConfig({ HOME: "/h", NVIDIA_API_KEY: "n" })).toThrow("SONAR_TOKEN is not set");
    expect(() => loadConfig({ HOME: "/h", SONAR_TOKEN: "s" })).toThrow("NVIDIA_API_KEY is not set");
  });
});
