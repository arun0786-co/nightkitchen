# nightkitchen morning report, 2026-12-19

Window: 2026-12-19 23:26 to 02:00 IST (154 min).
Merged 21, rejected 2, crew starts 2, duplicate merges 0.

## the night at a glance

Green bars merged, red bars were rejected, diamonds are crew restarts.

```mermaid
gantt
  dateFormat YYYY-MM-DD HH:mm
  axisFormat %H:%M
  test_cli.py line 28 (S9000) :done, 2026-12-19 23:26, 5m
  test_downloads.py line 38 (S9000) :done, 2026-12-19 23:31, 6m
  test_downloads.py line 41 (S9000) :done, 2026-12-19 23:37, 7m
  test_downloads.py line 45 (S9000) :crit, 2026-12-19 23:43, 46m
  crew restart :milestone, 2026-12-20 00:33, 0m
  test_downloads.py line 48 (S9000) :done, 2026-12-20 00:29, 7m
  streams.py line 208 (S8510) :done, 2026-12-20 00:37, 3m
  streams.py line 208 (S8510) :done, 2026-12-20 00:41, 3m
  plugins.py line 235 (S3699) :done, 2026-12-20 00:45, 5m
  fetch.py line 206 (S6903) :done, 2026-12-20 00:51, 3m
  Dockerfile line 17 (S7029) :crit, 2026-12-20 00:55, 2m
  Dockerfile line 6 (S6500) :done, 2026-12-20 00:58, 4m
  Dockerfile line 7 (S6500) :done, 2026-12-20 01:03, 3m
  Dockerfile line 12 (S6500) :done, 2026-12-20 01:07, 6m
  Dockerfile line 15 (S6500) :done, 2026-12-20 01:14, 4m
  benchmark.yml line 33 (S7637) :done, 2026-12-20 01:19, 6m
  benchmark.yml line 41 (S7637) :done, 2026-12-20 01:26, 5m
  content.yml line 17 (S7637) :done, 2026-12-20 01:32, 3m
  docs-check-markdown.yml line 15 (S7637) :done, 2026-12-20 01:36, 5m
  release-brew.yml line 21 (S7637) :done, 2026-12-20 01:41, 3m
  release-pypi.yml line 28 (S7637) :done, 2026-12-20 01:45, 3m
  release-snap.yml line 33 (S7637) :done, 2026-12-20 01:49, 3m
  release-snap.yml line 36 (S7637) :done, 2026-12-20 01:53, 3m
  test-package-linux-snap.yml line 17 (S7637) :done, 2026-12-20 01:57, 3m
```

## merged

- python:S9000 in `tests/test_cli.py`:28: [PR #2](https://github.com/arun0786-co/httpie/pull/2), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_downloads.py`:38: [PR #3](https://github.com/arun0786-co/httpie/pull/3), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_downloads.py`:41: [PR #4](https://github.com/arun0786-co/httpie/pull/4), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_downloads.py`:48: [PR #6](https://github.com/arun0786-co/httpie/pull/6), fixed by laguna-xs-2.1
- python:S8510 in `httpie/output/streams.py`:208: [PR #7](https://github.com/arun0786-co/httpie/pull/7), fixed by laguna-xs-2.1
- python:S8510 in `httpie/output/streams.py`:208: [PR #8](https://github.com/arun0786-co/httpie/pull/8), fixed by laguna-xs-2.1
- python:S3699 in `httpie/manager/tasks/plugins.py`:235: [PR #9](https://github.com/arun0786-co/httpie/pull/9), fixed by laguna-xs-2.1
- python:S6903 in `docs/contributors/fetch.py`:206: [PR #10](https://github.com/arun0786-co/httpie/pull/10), fixed by laguna-xs-2.1
- docker:S6500 in `extras/packaging/linux/Dockerfile`:6: [PR #12](https://github.com/arun0786-co/httpie/pull/12), fixed by laguna-xs-2.1
- docker:S6500 in `extras/packaging/linux/Dockerfile`:7: [PR #13](https://github.com/arun0786-co/httpie/pull/13), fixed by laguna-xs-2.1
- docker:S6500 in `extras/packaging/linux/Dockerfile`:12: [PR #14](https://github.com/arun0786-co/httpie/pull/14), fixed by laguna-xs-2.1
- docker:S6500 in `extras/packaging/linux/Dockerfile`:15: [PR #15](https://github.com/arun0786-co/httpie/pull/15), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/benchmark.yml`:33: [PR #16](https://github.com/arun0786-co/httpie/pull/16), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/benchmark.yml`:41: [PR #17](https://github.com/arun0786-co/httpie/pull/17), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/content.yml`:17: [PR #18](https://github.com/arun0786-co/httpie/pull/18), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/docs-check-markdown.yml`:15: [PR #19](https://github.com/arun0786-co/httpie/pull/19), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/release-brew.yml`:21: [PR #20](https://github.com/arun0786-co/httpie/pull/20), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/release-pypi.yml`:28: [PR #21](https://github.com/arun0786-co/httpie/pull/21), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/release-snap.yml`:33: [PR #22](https://github.com/arun0786-co/httpie/pull/22), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/release-snap.yml`:36: [PR #23](https://github.com/arun0786-co/httpie/pull/23), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/test-package-linux-snap.yml`:17: [PR #24](https://github.com/arun0786-co/httpie/pull/24), fixed by laguna-xs-2.1

## rejected

- python:S9000 in `tests/test_downloads.py`:45: quality gate failed
- docker:S7029 in `extras/packaging/linux/Dockerfile`:17: quality gate failed

## what went wrong

- The crew started 2 times; each restart resumed the open issue from its last checkpoint.
- 2 rejected: quality gate failed.
- Tirion with laguna-xs-2.1 failed 2 times; each time the issue was retried later.

## check these first

The crew's checks can be wrong. These merged PRs changed more than two lines:

- [PR #7](https://github.com/arun0786-co/httpie/pull/7): +2 -2
- [PR #8](https://github.com/arun0786-co/httpie/pull/8): +2 -2
- [PR #10](https://github.com/arun0786-co/httpie/pull/10): +2 -2

## what the crew missed (added by hand, 2026-12-20)

The crew's checks passed all 21 merges above. Reading every merged diff the next morning showed 8
of them were wrong: 7 action pins (#16, #19 to #24) put the SHA on a different `uses:` line, PR #4
was empty, and PR #3 changed the wrong line. [PR #25](https://github.com/arun0786-co/httpie/pull/25)
reverted them, and card 019 now rejects any fix that does not change the flagged line. Details are in
the [README](../../README.md#night-1-2026-12-19-2326-to-0600-ist).
