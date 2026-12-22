# nightkitchen

[![Quality gate](https://sonarcloud.io/api/project_badges/measure?project=arun0786-co_nightkitchen&metric=alert_status)](https://sonarcloud.io/project/overview?id=arun0786-co_nightkitchen)

An overnight crew that pays down SonarQube debt in real open-source code while you sleep. Each
night it takes open SonarQube issues from forks of [httpie](https://github.com/httpie/cli),
[tqdm](https://github.com/tqdm/tqdm), [yarl](https://github.com/aio-libs/yarl) and
[rich](https://github.com/Textualize/rich), and since December 22 also
[aiohttp](https://github.com/aio-libs/aiohttp), [multidict](https://github.com/aio-libs/multidict),
[frozenlist](https://github.com/aio-libs/frozenlist), [propcache](https://github.com/aio-libs/propcache),
[aiosignal](https://github.com/aio-libs/aiosignal), [typer](https://github.com/fastapi/typer),
[jinja](https://github.com/pallets/jinja) and [werkzeug](https://github.com/pallets/werkzeug). It has Tirion write each fix, runs the project's tests, opens a pull request, and merges it only when the
SonarQube quality gate on that pull request passes. The crew runs on Omega: every issue is one Omega workflow run with a checkpoint after each
step, so you can `kill -9` it at any moment and it picks up where it stopped without doing anything
twice. In the morning it leaves a report of what merged, what was rejected and why.

Built for the WeMakeDevs Night Shift hackathon. This repo is on SonarQube Cloud too
([arun0786-co_nightkitchen](https://sonarcloud.io/project/overview?id=arun0786-co_nightkitchen)),
analysed by CI on every push, and its quality gate on `main` passes.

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
The rejected results are kept as `runs/build/*-rejected*`.

### other tools

Tirion is the main tool this was built with. Claude Code helped write the task cards, check Tirion's
diffs, operate the runs and write the docs, and it made the hand changes listed above. GLM, MiniMax,
Step and Qwen models were asked to propose or criticise the plan before the build, and GLM, GPT and
Gemini reviewed the project late in it; cards 034a to 034d and 035a to 035d come from that review.

## evidence

- `runs/backlog-2026-12-19.json`: the fork's open SonarQube issues, taken before the crew touched it.
- `runs/<date>/`: each night's ledger (`events.jsonl`), crew log (`crew.log`) and morning report.
- `runs/plugtest-2026-12-19-{a,b,c}/`: three pull-the-plug tests. Test a found real bugs: a killed
  crew left its Tirion process running, so up to four ran at once, and a Tirion timeout rejected the
  issue instead of retrying it. Cards 014 to 016 fixed them. Test c ran on the real fork: two
  `kill -9`s, one PR merged through the SonarQube gate, ledger 1, GitHub 1, no duplicates.

- `runs/plugtest-2026-12-22/`: the plug test on the multidict fork with the real services. Three
  `kill -9`s in 13 minutes, 3 PRs merged during it, then 4 in the ledger and 4 on GitHub (one from an
  earlier trial), no duplicates.
- `runs/trials-2026-12-22/`: ledgers and logs of the first live fixes on the forks added that day.

### night 1 (2026-12-19, 23:26 to 06:00 IST)

[Morning report](runs/2026-12-19/morning-report.md). 21 pull requests merged on the fork, each
through the SonarQube quality gate on the PR. Checking every merged diff the next morning showed
that 8 of them were wrong, and the gate had passed all 8:

- 7 action pins (#16, #19 to #24) put the commit SHA resolved for the flagged action on a different
  `uses:` line, mostly `actions/checkout`. The playbook's example line named `actions/checkout`, and
  the model followed the example. SonarQube does not flag `actions/checkout`, so the gate stayed
  green, but none of those SHAs exist in the repo they now pointed at, and the workflows would have
  failed. [PR #25](https://github.com/arun0786-co/httpie/pull/25) reverted them. Card 019 makes
  verify reject a diff that does not change the flagged line, and reject a pin unless the flagged
  line ends up as `action@sha`.
- PR #4 was built on a stale `master`, repeated the change #3 had just merged, and merged with no
  change at all (the stale-base bug that card 018 fixed during the night).

That leaves 13 correct fixes: 4 Dockerfile `apt-get` installs without recommended packages, 3
test-code issues, 2 action pins, and 4 small Python fixes in `httpie/` and `docs/`. 2 PRs were
rejected by the gate, and both rejections were right:

- PR #5 was built on a stale copy of `master` in a reused worktree, and the gate failed on it.
  This led to card 018: the crew now fetches before resetting a worktree and waits for SonarQube
  to analyse the latest `master` before picking.
- PR #11 changed `ADD` to `COPY .` in the Dockerfile, which SonarQube flagged as a new critical
  issue (docker:S6470).

Open SonarQube issues on the fork went from 56 to 41: SonarQube lists 14 issues closed during the
night and 1 closed earlier that day by PR #1 from plug test c. The crew was restarted once during the night
(to load card 018) and resumed from its checkpoint. The audit reports 0 duplicate merges; it counts
22 merged PRs on GitHub against 21 in the night's ledger because PR #1 is from plug test c. By 02:01
every issue on the allowlist was done, and the crew idled until 06:00. Its
[crew log](runs/2026-12-19/crew.log) shows it checking for new issues every 10 minutes until it
exited at 06:00 with code 0. Because the 00:33 restart was done by hand, the longest stretch of this
night that nobody touched is 5 hours 26 minutes, 00:33 to 06:00.

### day runs (2026-12-20)

After cards 019 to 021, a 45-minute run on httpie (35 minutes from first to last event) ([report](runs/2026-12-20-day/morning-report.md))
merged 11 PRs (#26 to #36) with 0 rejections: the 7 pins from PR #25 again, this time each on the
flagged line with a SHA that exists in that action's own repo (checked with the GitHub API), 2
test fixes, and the first python:S9152 and python:S4830 fixes. The fork's open SonarQube issues
went from 41 to 29 (one PR closed two issues). We think none of the 29 has a mechanical fix.

A second run tested several forks in one night: httpie (nothing left, the crew exited at once) and
then tqdm, analysed from CI ([report](runs/2026-12-20-day/tqdm/morning-report.md)). 9 PRs merged
in 28 minutes, each after SonarQube analysed that PR's head commit. 1 was rejected: the flagged
`uses: docker/login-action@v4` on line 128 also appears on line 133, the model's edit missed line
128, and verify found no change. Card 023 now tells the model to change only line N.

### night 2 (2026-12-20, 23:00 to 02:42 IST)

The code after cards 028 and 029 (the reviewer can now reject) ran on three forks in one launch:
yarl, then rich, then tqdm. 30 pull requests merged, 0 were rejected, and the audit found 0
duplicate merges on each fork.

- yarl ([report](runs/2026-12-20/yarl/morning-report.md)): 19 action pins in 150 minutes. Open
  SonarQube issues went from 51 to 32.
- rich ([report](runs/2026-12-20/rich/morning-report.md)): 10 in 63 minutes: 4 loop variables that
  shadowed an outer one renamed, 2 cleanups after `yield` moved into `finally`, 1
  `next(iter(...))`, 3 action pins. Open issues went from 42 to 32.
- tqdm ([report](runs/2026-12-20/tqdm/morning-report.md)): 1, the `docker/login-action` pin on
  line 128 that was rejected on Dec 20. This time the model changed line 128 (card 023).
  Open issues went from 29 to 28.

Every merged diff was read the next morning. 29 of 30 are right; each of the 23 pins is the commit
its old tag points to, checked with the GitHub API. rich PR #10 fixed the issue but also changed a
printed time from `.1f` to `.2f` and dropped the file's final newline. Verify passed it and the
reviewer said OK, as it did for all 30; it was first under "check these first" in the rich report.
[PR #11](https://github.com/arun0786-co/rich/pull/11) put both back by hand.

On yarl three workflows failed once (two while waiting for the gate, one at the merge) and merged
on the next attempt, resumed from the checkpoint with no second fix and no second PR. These are in
the [crew log](runs/2026-12-20/yarl/crew.log) but not in the report, because the ledger recorded only
finished steps. Card 030 now writes each failed attempt to the ledger, and the report lists it. With several forks the crew exits when the last one has no work left, so this night
ran 3 hours 42 minutes.

[One page for the whole night](runs/2026-12-20/README.md) starts with what needs a person. Card 033
added it afterwards, so night 2's page was made from its ledgers on Dec 22.

### day 3 (2026-12-21, 09:10 to 15:30 IST, idle run)

The code after card 030 ran on yarl for 6 hours 20 minutes, with night 2's ledger kept. Nothing on
the allowlist was left, so the crew checked SonarQube every 10 minutes and fixed nothing. A script
sent `kill -9` to the crew's process group at 11:30 and 13:45; each time a new crew was up within
6 seconds and redid none of night 2's 19 merges. SonarQube or GitHub could not be reached twice
(10:00 and 15:25, network errors); the crew logged it and tried again on the next check. The
[crew log](runs/2026-12-21/yarl/crew.log) covers the whole run. The report's window ends at 13:45
because waiting writes nothing to the ledger. When it ended, the report command wrote into night 2's folder,
because it named the folder after the first event in the reused ledger; night 2's files were put
back from git. Card 031 fixed it: `night.sh` now passes the launch date and start time, and the
report, ledger copy and crew log copy keep only that launch.

## license

MIT
