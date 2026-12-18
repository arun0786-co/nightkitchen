# nightkitchen

An overnight crew that pays down SonarQube debt in a real open-source codebase while you sleep.
Each night it takes open SonarQube issues from a fork of [httpie](https://github.com/httpie/cli),
has **Tirion** write the fix, checks it, opens a pull request, and merges only when the
**SonarQube quality gate** on that pull request passes. The crew runs on **Omega**: every issue is
one Omega workflow run with a checkpoint after each step, so you can `kill -9` it at any moment and
it picks up where it stopped without doing anything twice. In the morning you get a report of what
merged, what was rejected and why.

Built for the WeMakeDevs Night Shift hackathon.

## how one issue goes through the night

```
SonarQube issues (fork)          one Omega workflow run per issue, checkpoint after every step
        |
     picker  -->  prepare  -->  fix  -->  verify  -->  review  -->  publish  -->  gate  -->  merge
  (allowlist,     (git         (Tirion,   (one file,   (Omega      (commit,      (SonarQube   (squash
   rule order)    worktree)    headless)  <=19 lines,   agent)      push, PR)     gate on      merge)
                                          pytest vs                               the PR)
                                          baseline)
        any step can reject: the PR is closed, the worktree removed, the reason logged
```

- **picker** takes only rules on an allowlist where a fix is a few mechanical lines
  (`src/fixer.ts`, `ALLOWED_RULES`), in a fixed order, so a restart picks the same issue.
- **fix** runs `tirion --prompt ... --mode build --format result-json` in the issue's own git
  worktree. Tirion gets an exact instruction for the rule (`playbook()` in `src/fixer.ts`) and an
  environment with only `PATH`, `HOME` and the model key: no GitHub or SonarQube token. For pinning
  GitHub Actions, the crew resolves the real commit SHA with the GitHub API first, so the model never
  guesses one.
- **verify** rejects a change that touches another file or adds more than 19 lines, and runs the
  fork's test suite, comparing failures against the baseline taken before the night.
- **review** is an Omega agent that writes one sentence about the diff for the PR description.
- **gate** polls `api/qualitygates/project_status?pullRequest=N`; anything but `OK` rejects.
- **merge** squash-merges and logs it once.

Every step reads the job record first and is safe to run twice: a PR is reused if it exists, a
merged PR is not merged again, and a merge or rejection is written to the ledger only once.

## pull the plug yourself

```sh
KILLS=3 MINUTES=30 npm run plugtest
```

This starts the crew under its supervisor, `kill -9`s the crew process three times at random
moments, lets it finish, then compares the ledger with the merged pull requests on GitHub and
fails if any issue was merged twice. You can also do it by hand: `npm run night`, then
`kill -9 $(cat state/crew.pid)` whenever you like.

## run it

Needs Node 22.18+, Python 3.12, `gh` logged in, Tirion, a SonarQube Cloud token and a free NVIDIA
API key.

```sh
npm install
export SONAR_TOKEN=...      # SonarQube Cloud, from your shell profile; never in a file here
export NVIDIA_API_KEY=...   # free key from build.nvidia.com
git clone https://github.com/<you>/httpie ~/workspace/nk-fork
(cd ~/workspace/nk-fork && uv venv -p 3.12 .venv && uv pip install -p .venv/bin/python -e '.[test]')
npm run baseline            # known test failures before the night
npm run night               # until 06:00, restarting the crew if it dies
npm run report              # runs/<date>/morning-report.md
npm run audit               # ledger vs GitHub, duplicate merges
```

Settings come from environment variables (`src/config.ts`): `NK_FORK_SLUG`, `NK_FORK_PATH`,
`NK_SONAR_PROJECT`, `NK_MODEL`, `NK_STATE`, `NK_WORK`, `NK_TIRION`, `NK_PYTHON`.

## how this repo was built

Tirion wrote the code from task cards in [`tasks/`](tasks/). Each card fixes the files, the exact
code and tests, and the acceptance commands; the result was checked against the card
(`scripts/card-check.py`), typechecked and tested before its commit, and Tirion's result file for
each card is in [`runs/build/`](runs/build/). House rules for the agent are in
[`AGENTS.md`](AGENTS.md).

## evidence

- `runs/backlog-2026-12-19.json`: the fork's open SonarQube issues, taken before the crew touched it.
- `runs/<date>/`: each night's ledger (`events.jsonl`), crew log and morning report.

## other tools

TODO (decide before submission): list any other AI tools used, as the hackathon rules require.

## license

MIT
