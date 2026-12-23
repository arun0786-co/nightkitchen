# nightkitchen morning report, 2026-12-23

Window: 2026-12-23 04:36 to 06:03 IST (87 min).
Merged 13, rejected 0, crew starts 1, duplicate merges 0.

## the night at a glance

Grey bars merged, red bars were rejected, diamonds are crew restarts.

```mermaid
gantt
  dateFormat YYYY-MM-DD HH:mm
  axisFormat %H:%M
  test_streams.py line 1731 (S9000) :done, 2026-12-23 04:36, 5m
  test_streams.py line 1758 (S9000) :done, 2026-12-23 04:42, 4m
  test_streams.py line 1766 (S9000) :done, 2026-12-23 04:48, 4m
  test_streams.py line 1774 (S9000) :done, 2026-12-23 04:55, 5m
  test_streams.py line 1782 (S9000) :done, 2026-12-23 05:01, 5m
  ci-cd.yml line 183 (S7637) :done, 2026-12-23 05:08, 4m
  ci-cd.yml line 293 (S7637) :done, 2026-12-23 05:15, 4m
  ci-cd.yml line 303 (S7637) :done, 2026-12-23 05:20, 4m
  ci-cd.yml line 347 (S7637) :done, 2026-12-23 05:27, 5m
  ci-cd.yml line 362 (S7637) :done, 2026-12-23 05:34, 5m
  ci-cd.yml line 395 (S7637) :done, 2026-12-23 05:41, 8m
  ci-cd.yml line 410 (S7637) :done, 2026-12-23 05:51, 5m
  ci-cd.yml line 458 (S7637) :done, 2026-12-23 05:59, 4m
```

## merged

- python:S9000 in `tests/test_streams.py`:1731: [PR #3](https://github.com/arun0786-co/aiohttp/pull/3), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_streams.py`:1758: [PR #4](https://github.com/arun0786-co/aiohttp/pull/4), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_streams.py`:1766: [PR #5](https://github.com/arun0786-co/aiohttp/pull/5), fixed by nemotron-3-ultra-550b-a55b
- python:S9000 in `tests/test_streams.py`:1774: [PR #6](https://github.com/arun0786-co/aiohttp/pull/6), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_streams.py`:1782: [PR #7](https://github.com/arun0786-co/aiohttp/pull/7), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/ci-cd.yml`:183: [PR #8](https://github.com/arun0786-co/aiohttp/pull/8), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/ci-cd.yml`:293: [PR #9](https://github.com/arun0786-co/aiohttp/pull/9), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/ci-cd.yml`:303: [PR #10](https://github.com/arun0786-co/aiohttp/pull/10), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/ci-cd.yml`:347: [PR #11](https://github.com/arun0786-co/aiohttp/pull/11), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/ci-cd.yml`:362: [PR #12](https://github.com/arun0786-co/aiohttp/pull/12), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/ci-cd.yml`:395: [PR #13](https://github.com/arun0786-co/aiohttp/pull/13), fixed by nemotron-3-ultra-550b-a55b
- githubactions:S7637 in `.github/workflows/ci-cd.yml`:410: [PR #14](https://github.com/arun0786-co/aiohttp/pull/14), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/ci-cd.yml`:458: [PR #15](https://github.com/arun0786-co/aiohttp/pull/15), fixed by nemotron-3-ultra-550b-a55b

## rejected

None.

## what went wrong

- The first fix for githubactions:S7637 in `.github/workflows/ci-cd.yml`:395 went back to Tirion: reviewer: the change replaces the full commit SHA with a version tag reference, which directly contradicts the SonarQube S7637 issue that requires using full commit SHA hashes for dependencies..

## check these first

The crew's checks can be wrong. These merged PRs changed more than four lines:

- [PR #7](https://github.com/arun0786-co/aiohttp/pull/7): +4 -2
