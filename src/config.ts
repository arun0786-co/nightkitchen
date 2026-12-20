import { join } from "node:path";

export type Config = {
  forkSlug: string;
  forkPath: string;
  base: string;
  sonarProject: string;
  sonarUrl: string;
  sonarToken: string;
  modelUrl: string;
  nvidiaKey: string;
  model: string;
  fixModels: string[];
  reviewModel: string;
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
  const model = env.NK_MODEL ?? "nvidia/nemotron-3-ultra-550b-a55b";
  return {
    forkSlug: env.NK_FORK_SLUG ?? "arun0786-co/httpie",
    forkPath,
    base: env.NK_BASE ?? "master",
    sonarProject: env.NK_SONAR_PROJECT ?? "arun0786-co_httpie",
    sonarUrl: env.NK_SONAR_URL ?? "https://sonarcloud.io",
    sonarToken: need("SONAR_TOKEN"),
    modelUrl: env.NK_MODEL_URL ?? "https://integrate.api.nvidia.com/v1",
    nvidiaKey: need("NVIDIA_API_KEY"),
    model,
    fixModels: env.NK_FIX_MODELS?.split(",") ?? [model, "poolside/laguna-xs-2.1"],
    reviewModel: env.NK_REVIEW_MODEL ?? "poolside/laguna-xs-2.1",
    stateDir: env.NK_STATE ?? "state",
    workRoot: env.NK_WORK ?? join(home, "workspace", "nk-work"),
    tirion: env.NK_TIRION ?? join(home, ".local", "bin", "tirion"),
    python: env.NK_PYTHON ?? join(forkPath, ".venv", "bin", "python")
  };
}
