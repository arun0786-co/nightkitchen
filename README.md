# nightkitchen

[![Quality gate](https://sonarcloud.io/api/project_badges/measure?project=arun0786-co_nightkitchen&metric=alert_status)](https://sonarcloud.io/project/overview?id=arun0786-co_nightkitchen)

An overnight crew that pays down SonarQube debt in real open-source code while you sleep.

Each night it takes open SonarQube issues from forks of Python projects such as rich, tqdm, aiohttp, jinja
and werkzeug. Tirion writes each fix, the project's own tests run, an Omega agent reviews the diff, a pull
request goes up, and it merges only when the SonarQube quality gate on that pull request passes. Every issue
is one Omega workflow run with a checkpoint after each step, so you can `kill -9` the crew at any moment and
it picks up where it stopped without doing anything twice. In the morning it leaves one page that says what
merged, what was rejected and what to read first.

Built for the WeMakeDevs Night Shift hackathon. This repo is on SonarQube Cloud too
([arun0786-co_nightkitchen](https://sonarcloud.io/project/overview?id=arun0786-co_nightkitchen)),
analysed by CI on every push, and its quality gate on `main` passes.

## results so far

| run | merged | rejected | duplicates | after reading every merged diff |
|---|---|---|---|---|
| [night 1](runs/2026-12-19/morning-report.md), Dec 19, httpie | 21 | 2 | 0 | 13 right, 8 wrong: 7 pins on the wrong line, reverted, and 1 empty change |
| [day runs](runs/2026-12-20-day/morning-report.md), Dec 20, httpie and tqdm | 20 | 1 | 0 | all right |
| [night 2](runs/2026-12-20/README.md), Dec 20, yarl, rich, tqdm | 30 | 0 | 0 | 29 right, 1 also changed a print format |
| [idle run](runs/2026-12-21/yarl/crew.log), Dec 21, yarl, `kill -9` twice | 0 | 0 | 0 | nothing was left to fix |
| [night 3](runs/2026-12-22/README.md), Dec 22, 23:00 to 06:03, jinja, werkzeug, aiohttp | 83 | 5 | 0 | all right, 1 with a line indented too far |
| [plug test](runs/plugtest-2026-12-22/) and [trials](runs/trials-2026-12-22/), Dec 22, six new forks, `kill -9` three times | 15 | 0 | 0 | all right |

The SonarQube gate had passed all 8 wrong fixes of night 1, which is why verify now checks the flagged line
itself. [What happened each night](docs/nights.md).

## where to look

| if you want to see | open |
|---|---|
| it surviving `kill -9` on your machine, no accounts, 3 minutes | [pull the plug yourself](#pull-the-plug-yourself) |
| the same test on the real GitHub and SonarQube | [runs/plugtest-2026-12-22](runs/plugtest-2026-12-22/) |
| the morning report | [runs/2026-12-22/README.md](runs/2026-12-22/README.md) |
| 7 hours of work with nobody touching it | [crew logs of night 3](runs/2026-12-22/) |
| Tirion fixing real code | [merged PRs on the werkzeug fork](https://github.com/arun0786-co/werkzeug/pulls?q=is%3Apr+is%3Amerged) |
| the Omega workflow | [`src/night.ts`](src/night.ts) |
| how Tirion built this repo | [`tasks/`](tasks/) and [`runs/build/`](runs/build/) |

The forks: [httpie](https://github.com/arun0786-co/httpie), [tqdm](https://github.com/arun0786-co/tqdm),
[yarl](https://github.com/arun0786-co/yarl), [rich](https://github.com/arun0786-co/rich),
[aiohttp](https://github.com/arun0786-co/aiohttp), [multidict](https://github.com/arun0786-co/multidict),
[frozenlist](https://github.com/arun0786-co/frozenlist), [propcache](https://github.com/arun0786-co/propcache),
[aiosignal](https://github.com/arun0786-co/aiosignal), [typer](https://github.com/arun0786-co/typer),
[jinja](https://github.com/arun0786-co/jinja) and [werkzeug](https://github.com/arun0786-co/werkzeug).
Nothing was sent to the original projects.

## who does what

| role | runs on | hands over to |
|---|---|---|
| picker | plain code | fixer |
| fixer | Tirion, called from an Omega workflow step | verifier |
| verifier | an Omega workflow step: diff limits, pytest | reviewer, or back to the fixer with the reason |
| reviewer | an Omega agent | publisher, or back to the fixer with the reason |
| publisher | Omega workflow steps: PR, SonarQube gate, merge | the ledger |
| editor | an Omega agent, once in the morning | you |

The editor writes the opening note of the morning page. It may not write a count itself: it writes
`{merged}` and code fills in the number from the ledger. A note with its own number in it goes back once
with the reason, and a second bad one is left out (cards 037a to 037g). On night 3 it also claimed SonarQube was green, which it had
not been told and which was wrong, so such claims are turned down too (cards 038a and 038b).

## how one issue goes through the night

```
one SonarQube issue = one Omega workflow run, checkpoint after every step

  picker    allowlisted rules only, fixed order
    |
  prepare   a fresh git worktree
    |
  fix       Tirion, headless  <-------------------------+
    |                                                   |  sent back once,
  verify    one file, <=19 lines, pytest vs baseline ---+  with the reason
    |                                                   |
  review    an Omega agent answers OK or REJECT --------+
    |
  publish   commit, push, open the PR
    |
  gate      wait for the SonarQube gate on that PR
    |
  merge     squash merge

a second bad fix, a failed gate or a stuck test run rejects the issue:
the PR is closed, the worktree removed, the reason logged.
an issue whose run fails 3 times is rejected too, restarts included (cards 032, 034c).
```

- **picker** takes only rules on an allowlist where a fix is a few mechanical lines
  (`src/fixer.ts`, `ALLOWED_RULES`), in a fixed order, so a restart picks the same issue.
- **fix** runs `tirion --prompt ... --mode build --format result-json` in the issue's own git
  worktree. Tirion gets an exact instruction for the rule (`playbook()` in `src/fixer.ts`) and an
  environment with only `PATH`, `HOME` and the model key: no GitHub or SonarQube token. For pinning
  GitHub Actions, the crew resolves the real commit SHA with the GitHub API first, so the model never
  guesses one. When verify or the reviewer turned the last fix down, the prompt says why (cards 035a to
  035d). The free NVIDIA models fail in different ways (one answers `400 DEGRADED` for hours,
  others hold a request for minutes), so the fix step tries each model in `NK_FIX_MODELS` in turn,
  resetting the worktree between tries, and logs which model made the fix.
- **verify** rejects a change that touches another file or adds or removes more than 19 lines, and
  runs the fork's test suite, comparing failures against the baseline taken before the night. A
  test run that times out or stops early (any exit code but 0 or 1) is a rejection. So is an edit the
  rule did not ask for: a lost final newline or, for Python rules, a number that was not on the changed
  lines (card 034a). Run over the 74 fixes merged before it was added (72 up to December
  21 and 2 trials on the 22nd), this check flags one, the flawed rich PR #10.
- **review** is an Omega agent (model `NK_REVIEW_MODEL`) that reads the SonarQube issue and the
  diff and answers `OK:` or `REJECT:` with one sentence. A `REJECT` hands the job back to Tirion
  with that sentence; after a second one the issue is rejected before anything is pushed. An answer with
  no verdict rejects it at once. The `OK` sentence goes into the PR description. Before turning the
  reviewer on we gave its model, laguna-xs-2.1, 8 earlier PRs. It said OK to the 6 correct ones, and also to two of night 1's wrong pins (#19, #20),
  which verify now rejects. Verify stays the main check, and the reviewer is a second one.
- **gate** polls `api/qualitygates/project_status?pullRequest=N`; anything but `OK` rejects.
- **merge** squash-merges and logs it once.

Every step reads the job record first and is safe to run twice: a PR is reused if it exists, a
merged PR is not merged again, and a merge or rejection is written to the ledger only once.
The step tools tell Omega so (`annotations: { idempotent: true }`), and the runner turns Omega's tool
journal off on purpose (`journal: false`): a journal replays a finished step but refuses to resume
one that was killed halfway, and the plug test kills the crew halfway.

## pull the plug yourself

### in 3 minutes, with no accounts

Needs Node 22.18+, git, Python 3, zsh and perl. On a Mac with the Xcode command line tools, only Node has
to be installed.

```sh
git clone https://github.com/arun0786-co/nightkitchen && cd nightkitchen
npm install
npm run sandbox
```

The sandbox runs the real crew, the real Omega workflow and its checkpoints, but replaces the
outside services with local stand-ins in `scripts/sandbox/`: a small server answers the SonarQube
and model APIs, a fake `gh` keeps pull requests in a JSON file and merges into a local git repo, and
a fake `tirion` removes `verify=False` from the flagged line. The seed project has six such calls.
The plug test then `kill -9`s the crew three times at random moments. The end of the output from
one of our runs (times and process ids change every run; the last line should not):

```
15:34:13 kill -9 crew 881 (1/3)
15:34:47 kill -9 crew 3099 (2/3)
15:35:26 kill -9 crew 5027 (3/3)
after:
ledger merged 6, github merged 6, duplicate merges 0, ledger duplicates 0
```

and `git -C state/sandbox/origin.git log --oneline main` shows six fix commits on top of the seed,
one per issue. The stand-in for Tirion makes one bad fix on purpose, so `crew.log` also shows verify sending
it back. The morning report of the run is in `runs/<date>/sandbox/morning-report.md`. Our own
run is in [runs/plugtest-sandbox-2026-12-20.txt](runs/plugtest-sandbox-2026-12-20.txt).

### against the real services

This needs the setup in [run it](#run-it) first.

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
`NK_BASE` (default `master`), `NK_SONAR_PROJECT`, `NK_SONAR_URL`, `NK_MODEL_URL`, `NK_MODEL`,
`NK_FIX_MODELS` (comma-separated, default `NK_MODEL` then `poolside/laguna-xs-2.1`),
`NK_REVIEW_MODEL`, `NK_STATE`, `NK_WORK`, `NK_TIRION`, `NK_PYTHON`.

### several forks in one night

Each file in [`forks/`](forks/) holds the settings for one fork, with its own state folder. Given
fork files, the supervisor works them in order: the crew gets `--exit-when-idle`, and when nothing
on the allowlist is left it exits and the next fork starts. A crew that dies is restarted on the
same fork.

```sh
zsh scripts/night.sh 06:00 forks/yarl.env forks/rich.env forks/tqdm.env
(set -a; source forks/tqdm.env; npm run report; npm run audit)   # runs/<date>/tqdm/
```

The forks of [yarl](https://github.com/arun0786-co/yarl), [rich](https://github.com/arun0786-co/rich)
and [tqdm](https://github.com/arun0786-co/tqdm) are analysed by SonarQube Cloud from a GitHub
Actions workflow (`.github/workflows/sonar.yml` on each fork, the only workflow enabled there), so
every pull request the crew opens gets its own analysis and quality gate before it can merge.

Tirion talks to NVIDIA's free endpoint through an OpenAI-compatible provider profile in
`~/.tirion/config/user-settings.toml`; the crew picks the model per run with
`TIRION_BUILD_BASE_MODEL`:

```toml
[provider_profiles.openai_compatible]
base_url = "https://integrate.api.nvidia.com/v1"
authentication.primary = { source = "environment", name = "NVIDIA_API_KEY" }

[model_profiles.ultra]
provider_profile = "openai_compatible"
base_model = "nvidia/nemotron-3-ultra-550b-a55b"

[model_profiles.laguna]
provider_profile = "openai_compatible"
base_model = "poolside/laguna-xs-2.1"

[roles]
build = "ultra"
utility = "laguna"
```

## how this repo was built

Tirion wrote the code from task cards in [`tasks/`](tasks/). Each card fixes the files, the exact
code and tests, and the acceptance commands; the result was checked against the card
(`scripts/card-check.py`), typechecked and tested before its commit, and Tirion's result file for
each card is in [`runs/build/`](runs/build/). House rules for the agent are in
[`AGENTS.md`](AGENTS.md).

Tirion's output was committed as it came, except for these changes, each named in its commit or
here: a missing final newline was added by hand after cards 022d, 026a and 026b; in card 029a Tirion
dropped a `\b` from the verdict regex, which was put back by hand; in card 024a
Tirion also edited a test file the card did not list, so that edit was reverted and card 024b made
it; in cards 024b, 027 and 028b one blank line is missing compared with the card, and
was left as Tirion wrote it. Card 019 failed twice as one big card (the model copied `read_slice`'s
tab into the code as indentation and dropped test assertions) and was split into 019a to 019d. In card
031b Tirion went past the card in a useful way: it gave the new test placeholder `SONAR_TOKEN` and
`NVIDIA_API_KEY` values, which the config needs to load and the CI test step does not have. In card
032a Tirion committed on its own, also edited a test file the card did not list, and made
`giveUp` optional; its commit was redone as card 032a without the test edit, and `giveUp` was made
required by hand, as the card says.

Cards 034a and 034b took Tirion several tries: the small model kept changing one regular expression, and
the larger one made no edit in 4 minutes. Each wrong result was thrown away and the card run again, with
034b's pattern made simpler first. Card 035b had six edits and never came out right, so it was split into 035b and 035b2.
The rejected results are kept as `runs/build/*-rejected*`. Card 037a's pattern was changed to the form
Tirion kept writing, which does the same thing, and its first three results are kept as `037a0-rejected-*`.
Card 037c put 64 new lines into an existing file, failed twice and was split: the chart now has a file of
its own. In cards 037a to 037g a missing final newline was added by hand where Tirion left it out.

### what SonarQube found in this repo

The first analyses of this repo listed 17 issues, and the gate on `main` failed. Card 013 had Tirion fix the 7
in `src/`: 3 string sorts without a compare function (typescript:S2871) and 4 reports of a command line
argument used in a path (tssecurity:S8707). The other 10 were in `scripts/` and the CI file. They closed when
the analysis moved to CI, which reads `src/` and `test/` only, so SonarQube does not check those scripts now.
There are 0 open issues.

### other tools

Tirion is the main tool this was built with. Claude Code helped write the task cards, check Tirion's
diffs, read the crew's merged fixes, operate the runs and write the docs, and it made the hand changes listed above. GLM, MiniMax,
Step and Qwen models were asked to propose or criticise the plan before the build, and GLM, GPT and
Gemini reviewed the project late in it; cards 034a to 034d and 035a to 035d come from that review.

## evidence

- `runs/backlog-2026-12-19.json`: the fork's open SonarQube issues, taken before the crew touched it.
- `runs/<date>/`: each night's ledger (`events.jsonl`), crew log (`crew.log`) and morning report.
- `runs/plugtest-2026-12-19-{a,b,c}/`: three pull-the-plug tests. Test a found real bugs: a killed
  crew left its Tirion process running, so up to four ran at once, and a Tirion timeout rejected the
  issue instead of retrying it. Cards 014 to 016 fixed them. Test c ran on the real fork: two
  `kill -9`s, one PR merged through the SonarQube gate, ledger 1, GitHub 1, no duplicates. In the same test
  the free model stopped working after the first fix: Tirion failed 20 times and the crew gave up on 6
  issues after three tries each. The fix step has tried a second model since then.

- `runs/plugtest-2026-12-22/`: the plug test on the multidict fork with the real services. Three
  `kill -9`s in 13 minutes, 3 PRs merged during it, then 4 in the ledger and 4 on GitHub (one from an
  earlier trial), no duplicates.
- `runs/trials-2026-12-22/`: ledgers and logs of the first live fixes on the forks added that day.

Each night in detail, with what went wrong: [docs/nights.md](docs/nights.md).

## license

MIT
