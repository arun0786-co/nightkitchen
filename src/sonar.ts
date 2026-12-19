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

  async lastRevision(projectKey: string): Promise<string | null> {
    const res = await this.get("/api/project_analyses/search", { project: projectKey, ps: "1" });
    if (!res.ok) throw new Error(`sonar analyses: http ${res.status}`);
    const body = (await res.json()) as { analyses: { revision?: string }[] };
    return body.analyses[0]?.revision ?? null;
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
