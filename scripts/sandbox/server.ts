// stand-in for SonarQube Cloud and the model api, for the sandbox run (scripts/sandbox/run.sh).
// issues: every `verify=False` in a .py file on the sandbox origin's main is one python:S4830 issue.
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";

const origin = process.env.SANDBOX_ORIGIN ?? "";
const port = Number(process.env.SANDBOX_PORT ?? "8765");

function git(args: string[]): string {
  return execFileSync("git", ["-C", origin, ...args], { encoding: "utf8" });
}

function issues(): object[] {
  let out = "";
  try {
    out = git(["grep", "-n", "verify=False", "main", "--", "*.py"]);
  } catch {
    return [];
  }
  return out.trim().split("\n").map((row) => {
    const [, file, line] = row.split(":");
    return {
      key: `sandbox-${file}-${line}`,
      rule: "python:S4830",
      component: `sandbox:${file}`,
      line: Number(line),
      message: "Enable server certificate validation on this SSL/TLS connection."
    };
  });
}

function reply(res: import("node:http").ServerResponse, body: object): void {
  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

const NOTE = "OK: The change removes verify=False, so the certificate is checked again.";

function answer(res: import("node:http").ServerResponse, stream: boolean): void {
  const base = { id: "sandbox", created: Math.floor(Date.now() / 1000), model: "sandbox" };
  const usage = { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 };
  if (!stream) {
    reply(res, { ...base, object: "chat.completion", choices: [{ index: 0, message: { role: "assistant", content: NOTE }, finish_reason: "stop" }], usage });
    return;
  }
  res.writeHead(200, { "content-type": "text/event-stream" });
  const chunk = (choice: object, extra: object = {}) =>
    res.write(`data: ${JSON.stringify({ ...base, object: "chat.completion.chunk", choices: [choice], ...extra })}\n\n`);
  chunk({ index: 0, delta: { role: "assistant", content: NOTE }, finish_reason: null });
  chunk({ index: 0, delta: {}, finish_reason: "stop" }, { usage });
  res.end("data: [DONE]\n\n");
}

createServer((req, res) => {
  const path = new URL(req.url ?? "/", "http://x").pathname;
  if (path === "/api/issues/search") return reply(res, { issues: issues() });
  if (path === "/api/project_analyses/search") return reply(res, { analyses: [{ revision: git(["rev-parse", "main"]).trim() }] });
  if (path === "/api/qualitygates/project_status") return reply(res, { projectStatus: { status: "OK" } });
  if (path === "/v1/chat/completions") {
    let body = "";
    req.on("data", (c: Buffer) => (body += c.toString()));
    req.on("end", () => answer(res, (JSON.parse(body) as { stream?: boolean }).stream === true));
    return;
  }
  res.writeHead(404).end();
}).listen(port, "127.0.0.1", () => console.log(`sandbox server on 127.0.0.1:${port}`));
