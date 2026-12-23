# the nights, one by one

What each run did, what it got wrong, and what changed because of it. The logs are in [`runs/`](../runs/).

## night 1 (2026-12-19, 23:26 to 06:00 IST)

[Morning report](../runs/2026-12-19/morning-report.md). 21 pull requests merged on the fork, each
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
[crew log](../runs/2026-12-19/crew.log) shows it checking for new issues every 10 minutes until it
exited at 06:00 with code 0. Because the 00:33 restart was done by hand, the longest stretch of this
night that nobody touched is 5 hours 26 minutes, 00:33 to 06:00.

## day runs (2026-12-20)

After cards 019 to 021, a 45-minute run on httpie (35 minutes from first to last event) ([report](../runs/2026-12-20-day/morning-report.md))
merged 11 PRs (#26 to #36) with 0 rejections: the 7 pins from PR #25 again, this time each on the
flagged line with a SHA that exists in that action's own repo (checked with the GitHub API), 2
test fixes, and the first python:S9152 and python:S4830 fixes. The fork's open SonarQube issues
went from 41 to 29 (one PR closed two issues). We think none of the 29 has a mechanical fix.

A second run tested several forks in one night: httpie (nothing left, the crew exited at once) and
then tqdm, analysed from CI ([report](../runs/2026-12-20-day/tqdm/morning-report.md)). 9 PRs merged
in 28 minutes, each after SonarQube analysed that PR's head commit. 1 was rejected: the flagged
`uses: docker/login-action@v4` on line 128 also appears on line 133, the model's edit missed line
128, and verify found no change. Card 023 now tells the model to change only line N.

## night 2 (2026-12-20, 23:00 to 02:42 IST)

The code after cards 028 and 029 (the reviewer can now reject) ran on three forks in one launch:
yarl, then rich, then tqdm. 30 pull requests merged, 0 were rejected, and the audit found 0
duplicate merges on each fork.

- yarl ([report](../runs/2026-12-20/yarl/morning-report.md)): 19 action pins in 150 minutes. Open
  SonarQube issues went from 51 to 32.
- rich ([report](../runs/2026-12-20/rich/morning-report.md)): 10 in 63 minutes: 4 loop variables that
  shadowed an outer one renamed, 2 cleanups after `yield` moved into `finally`, 1
  `next(iter(...))`, 3 action pins. Open issues went from 42 to 32.
- tqdm ([report](../runs/2026-12-20/tqdm/morning-report.md)): 1, the `docker/login-action` pin on
  line 128 that was rejected on Dec 20. This time the model changed line 128 (card 023).
  Open issues went from 29 to 28.

Every merged diff was read the next morning. 29 of 30 are right; each of the 23 pins is the commit
its old tag points to, checked with the GitHub API. rich PR #10 fixed the issue but also changed a
printed time from `.1f` to `.2f` and dropped the file's final newline. Verify passed it and the
reviewer said OK, as it did for all 30; it was first under "check these first" in the rich report.
[PR #11](https://github.com/arun0786-co/rich/pull/11) put both back by hand.

On yarl three workflows failed once (two while waiting for the gate, one at the merge) and merged
on the next attempt, resumed from the checkpoint with no second fix and no second PR. These are in
the [crew log](../runs/2026-12-20/yarl/crew.log) but not in the report, because the ledger recorded only
finished steps. Card 030 now writes each failed attempt to the ledger, and the report lists it. With several forks the crew exits when the last one has no work left, so this night
ran 3 hours 42 minutes.

[One page for the whole night](../runs/2026-12-20/README.md) starts with what needs a person. Card 033
added it afterwards, so night 2's page was made from its ledgers on Dec 22.

## night 3 (2026-12-22, 23:00 to 06:03 IST)

Eight forks were queued and the crew got through jinja and werkzeug and into aiohttp before 06:00, when it finished the
issue it was on and stopped. multidict, frozenlist, propcache, aiosignal and typer were not reached. Nobody touched it:
the crew started once on each fork, and the longest time without a new line in the ledgers is 10 minutes.
[One page for the whole night](../runs/2026-12-22/README.md).

- 83 pull requests merged, 0 twice: 36 on jinja, 34 on werkzeug, 13 on aiohttp. The ledgers and GitHub agree.
- 13 fixes were sent back to Tirion, 9 by verify and 4 by the reviewer. 10 merged on the second try and 3 were rejected.
  On jinja PR #7 the reviewer saw that only one of four calls had been changed; the second fix changed them all.
- 5 were rejected: those 3, a werkzeug test run that did not finish, and werkzeug PR #35, where SonarQube's gate
  failed on reliability.
- 4 workflows failed and went through on the next attempt.
- Open SonarQube issues went from 299 to 187 on the three forks together.

Every merged diff was read the next morning and none is wrong. jinja PR #39 indents one line too far, which Python
accepts. The 8 action pins match the commits their tags point to. The full jinja and werkzeug test suites
pass on the merged branches (911 and 1016 tests), and so does the changed aiohttp test file (146). 3 fixes
are in werkzeug's `examples/`, which no test runs. Most of the night was one kind of fix: 71 of 83 turn a
`pytest.raises` call into a `with` block.

The editor's note said SonarQube was green on the three projects. It was not told that, and it is wrong: each pull
request passed, but the forks' main branches fail the gate on coverage of new code, which the forks do not send.
On pull requests SonarQube skips that condition when the change is small. The page has a correction, and cards 038a and
038b turn such notes down.

## day 3 (2026-12-21, 09:10 to 15:30 IST, idle run)

The code after card 030 ran on yarl for 6 hours 20 minutes, with night 2's ledger kept. Nothing on
the allowlist was left, so the crew checked SonarQube every 10 minutes and fixed nothing. A script
sent `kill -9` to the crew's process group at 11:30 and 13:45; each time a new crew was up within
6 seconds and redid none of night 2's 19 merges. SonarQube or GitHub could not be reached twice
(10:00 and 15:25, network errors); the crew logged it and tried again on the next check. The
[crew log](../runs/2026-12-21/yarl/crew.log) covers the whole run. The report's window ends at 13:45
because waiting writes nothing to the ledger. When it ended, the report command wrote into night 2's folder,
because it named the folder after the first event in the reused ledger; night 2's files were put
back from git. Card 031 fixed it: `night.sh` now passes the launch date and start time, and the
report, ledger copy and crew log copy keep only that launch.
