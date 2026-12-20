# 026b sandbox: the pull-the-plug test with no accounts

`scripts/sandbox/run.sh` runs the real crew, Omega and checkpoints against local stand-ins: a small HTTP
server for the SonarQube and model APIs, a `gh` that keeps pull requests in a JSON file and merges
into a local bare repo, a `tirion` that removes `verify=False` from the flagged line, and a `python`
that runs the seed project's unittest suite. The seed project has six `verify=False` calls (python:S4830).
Then it runs `scripts/plugtest.sh` with three kills about 30 s apart. `tsconfig.json` now also
type-checks `scripts/`, and `npm run sandbox` starts it.

Write each file below with exactly the content of its block (this card writes whole files, so
`write_file` is right here). Indent with 2 spaces where the block does. Files under `scripts/sandbox/bin/`
and `.sh` files must be executable (`chmod +x`).

## files allowed
- scripts/sandbox/server.ts
- scripts/sandbox/gh.ts
- scripts/sandbox/tirion.ts
- scripts/sandbox/bin/gh
- scripts/sandbox/bin/tirion
- scripts/sandbox/bin/python
- scripts/sandbox/run.sh
- tsconfig.json
- package.json

### file: scripts/sandbox/server.ts
```ts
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

const NOTE = "The change removes verify=False, so the certificate is checked again.";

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
```

### file: scripts/sandbox/gh.ts
```ts
// stand-in for the gh cli, for the sandbox run: pull requests live in $NK_SANDBOX/prs.json and a merge
// squash-merges the branch into main of the sandbox origin.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Pr = { number: number; headRefName: string; state: string; createdAt: string; title: string };

const root = process.env.NK_SANDBOX ?? "";
const db = join(root, "prs.json");
const args = process.argv.slice(2);
const opt = (name: string): string => args[args.indexOf(name) + 1] ?? "";

const load = (): Pr[] => (existsSync(db) ? (JSON.parse(readFileSync(db, "utf8")) as Pr[]) : []);
function store(prs: Pr[]): void {
  writeFileSync(`${db}.tmp`, JSON.stringify(prs, null, 2));
  renameSync(`${db}.tmp`, db);
}
const git = (cwd: string, a: string[]) => execFileSync("git", a, { cwd, stdio: "pipe" });

const prs = load();
const [cmd, sub] = args;
const pr = prs.find((p) => p.number === Number(sub === "list" || sub === "create" ? -1 : args[2]));

if (cmd === "pr" && sub === "list") {
  const state = opt("--state").toUpperCase();
  const head = args.includes("--head") ? opt("--head") : undefined;
  console.log(JSON.stringify(prs.filter((p) => p.state === state && (head === undefined || p.headRefName === head))));
} else if (cmd === "pr" && sub === "create") {
  const n = prs.length + 1;
  prs.push({ number: n, headRefName: opt("--head"), state: "OPEN", createdAt: new Date().toISOString(), title: opt("--title") });
  store(prs);
  console.log(`https://sandbox.local/pull/${n}`);
} else if (cmd === "pr" && sub === "view" && pr) {
  console.log(pr.state);
} else if (cmd === "pr" && sub === "merge" && pr) {
  const clone = join(root, "merge");
  if (!existsSync(clone)) git(root, ["clone", "-q", join(root, "origin.git"), clone]);
  git(clone, ["fetch", "-q", "origin"]);
  git(clone, ["reset", "-q", "--hard", "origin/main"]);
  git(clone, ["merge", "-q", "--squash", `origin/${pr.headRefName}`]);
  git(clone, ["commit", "-q", "-m", pr.title]);
  git(clone, ["push", "-q", "origin", "HEAD:main", `:${pr.headRefName}`]);
  pr.state = "MERGED";
  store(prs);
} else if (cmd === "pr" && sub === "close" && pr) {
  pr.state = "CLOSED";
  store(prs);
} else {
  console.error(`sandbox gh: unsupported: ${args.join(" ")}`);
  process.exit(1);
}
```

### file: scripts/sandbox/tirion.ts
```ts
// stand-in for tirion, for the sandbox run: waits 20 s, as a model would, then removes
// `verify=False` from the line named in the prompt and writes a result file.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const opt = (name: string): string => args[args.indexOf(name) + 1] ?? "";
const m = /issue: \S+ in (\S+) line (\d+)/.exec(opt("--prompt"));
if (!m?.[1] || !m[2]) {
  console.error("sandbox tirion: no file and line in the prompt");
  process.exit(1);
}
await new Promise((r) => setTimeout(r, 20_000));
const file = join(opt("--cd"), m[1]);
const lines = readFileSync(file, "utf8").split("\n");
const i = Number(m[2]) - 1;
lines[i] = (lines[i] ?? "").replace(/,\s*verify=False/, "").replace(/verify=False,\s*/, "");
writeFileSync(file, lines.join("\n"));
writeFileSync(opt("--result-file"), JSON.stringify({ final_text: `removed verify=False on line ${m[2]} of ${m[1]}` }));
```

### file: scripts/sandbox/bin/gh
```sh
#!/bin/sh
exec node "$(dirname "$0")/../gh.ts" "$@"
```

### file: scripts/sandbox/bin/tirion
```sh
#!/bin/sh
exec node "$(dirname "$0")/../tirion.ts" "$@"
```

### file: scripts/sandbox/bin/python
```sh
#!/bin/sh
# stand-in for the fork's python in the sandbox run: ignores the pytest flags and runs the seed
# project's unittest suite, which needs nothing installed. a failure prints a pytest-style FAILED line.
python3 -m unittest discover -s tests -q || { echo "FAILED tests/unittest"; exit 1; }
```

### file: scripts/sandbox/run.sh
```sh
#!/bin/zsh
# sandbox run of the pull-the-plug test: no accounts or keys needed. SonarQube, GitHub, Tirion and the
# model are replaced by the local stand-ins in this folder; the crew, Omega and the checkpoints are real.
# usage: scripts/sandbox/run.sh   (KILLS=3 by default)
set -u
cd "${0:A:h}/../.."
export NK_SANDBOX=${NK_SANDBOX:-$PWD/state/sandbox}
rm -rf $NK_SANDBOX
mkdir -p $NK_SANDBOX/seed/demo $NK_SANDBOX/seed/tests $NK_SANDBOX/sandbox

# a small python project with six calls that turn off certificate checks
for name in weather news; do
  cat > $NK_SANDBOX/seed/demo/$name.py <<PY
def fetch(session, url):
    return session.get(url, verify=False, timeout=5)


def send(session, url, data):
    return session.post(url, json=data, verify=False)


def remove(session, url):
    return session.delete(url, verify=False, timeout=5)
PY
done
touch $NK_SANDBOX/seed/demo/__init__.py
cat > $NK_SANDBOX/seed/tests/test_calls.py <<'PY'
import unittest

from demo import news, weather


class Session:
    def get(self, url, **kw):
        return ("get", url)

    def post(self, url, **kw):
        return ("post", url)

    def delete(self, url, **kw):
        return ("delete", url)


class CallsTest(unittest.TestCase):
    def test_calls(self):
        for mod in (weather, news):
            self.assertEqual(mod.fetch(Session(), "u"), ("get", "u"))
            self.assertEqual(mod.send(Session(), "u", {}), ("post", "u"))
            self.assertEqual(mod.remove(Session(), "u"), ("delete", "u"))
PY
(cd $NK_SANDBOX/seed && git init -q -b main && git add -A && git -c user.name=sandbox -c user.email=sandbox@localhost commit -q -m "seed")
git clone -q --bare $NK_SANDBOX/seed $NK_SANDBOX/origin.git
git clone -q $NK_SANDBOX/origin.git $NK_SANDBOX/fork
git -C $NK_SANDBOX/fork config user.name sandbox
git -C $NK_SANDBOX/fork config user.email sandbox@localhost

export SANDBOX_ORIGIN=$NK_SANDBOX/origin.git SANDBOX_PORT=${SANDBOX_PORT:-8765}
node scripts/sandbox/server.ts &
server=$!
trap 'kill $server 2>/dev/null' EXIT

cat > $NK_SANDBOX/sandbox.env <<ENV
PATH=$PWD/scripts/sandbox/bin:$PATH
SONAR_TOKEN=sandbox
NVIDIA_API_KEY=sandbox
NK_SONAR_URL=http://127.0.0.1:$SANDBOX_PORT
NK_MODEL_URL=http://127.0.0.1:$SANDBOX_PORT/v1
NK_FORK_SLUG=sandbox/demo
NK_FORK_PATH=$NK_SANDBOX/fork
NK_BASE=main
NK_SONAR_PROJECT=sandbox
NK_STATE=$NK_SANDBOX/sandbox
NK_WORK=$NK_SANDBOX/work
NK_TIRION=$PWD/scripts/sandbox/bin/tirion
NK_PYTHON=$PWD/scripts/sandbox/bin/python
NK_FIX_MODELS=sandbox
NK_REVIEW_MODEL=sandbox
ENV
set -a; source $NK_SANDBOX/sandbox.env; set +a
echo "[]" > $NK_STATE/baseline.json
sleep 1

KILLS=${KILLS:-3} MINUTES=${MINUTES:-15} GAP=${GAP:-30} FORKS=$NK_SANDBOX/sandbox.env zsh scripts/plugtest.sh
rc=$?
echo "sandbox origin main now:"
git -C $NK_SANDBOX/origin.git log --oneline main
exit $rc
```

### file: tsconfig.json
```json
{
  "compilerOptions": {
    "target": "ES2023",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "noEmit": true,
    "allowImportingTsExtensions": true,
    "erasableSyntaxOnly": true,
    "verbatimModuleSyntax": true,
    "noUncheckedIndexedAccess": true,
    "skipLibCheck": true,
    "types": ["node"]
  },
  "include": ["src", "test", "scripts", "vitest.config.ts"]
}
```

### file: package.json
```json
{
  "name": "nightkitchen",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "license": "MIT",
  "engines": {
    "node": ">=22.18.0"
  },
  "scripts": {
    "test": "vitest run",
    "test:cov": "vitest run --coverage",
    "typecheck": "tsc --noEmit",
    "crew": "node src/crew.ts",
    "night": "zsh scripts/night.sh",
    "plugtest": "zsh scripts/plugtest.sh",
    "sandbox": "zsh scripts/sandbox/run.sh",
    "baseline": "node src/cli/baseline.ts",
    "report": "node src/cli/report.ts",
    "audit": "node src/cli/audit.ts"
  },
  "dependencies": {
    "@future-agi/omega-core": "1.5.0"
  },
  "devDependencies": {
    "@types/node": "^22.18.0",
    "@vitest/coverage-v8": "^3.2.4",
    "typescript": "^5.9.3",
    "vitest": "^3.2.4"
  }
}
```
