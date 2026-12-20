# nightkitchen morning report, 2026-12-20

Window: 2026-12-20 08:16 to 08:51 IST (35 min).
Merged 11, rejected 0, crew starts 1, duplicate merges 0.

## the night at a glance

Green bars merged, red bars were rejected, diamonds are crew restarts.

```mermaid
gantt
  dateFormat YYYY-MM-DD HH:mm
  axisFormat %H:%M
  test_downloads.py line 38 (S9000) :done, 2026-12-20 08:16, 2m
  test_downloads.py line 46 (S9000) :done, 2026-12-20 08:19, 2m
  benchmark.yml line 33 (S7637) :done, 2026-12-20 08:22, 2m
  docs-check-markdown.yml line 15 (S7637) :done, 2026-12-20 08:25, 2m
  release-brew.yml line 21 (S7637) :done, 2026-12-20 08:28, 2m
  release-pypi.yml line 28 (S7637) :done, 2026-12-20 08:31, 2m
  release-snap.yml line 33 (S7637) :done, 2026-12-20 08:35, 2m
  release-snap.yml line 36 (S7637) :done, 2026-12-20 08:38, 2m
  test-package-linux-snap.yml line 17 (S7637) :done, 2026-12-20 08:41, 2m
  generate_man_pages.py line 94 (S9152) :done, 2026-12-20 08:45, 3m
  update_warnings.py line 44 (S4830) :done, 2026-12-20 08:48, 2m
```

## merged

- python:S9000 in `tests/test_downloads.py`:38: [PR #26](https://github.com/arun0786-co/httpie/pull/26), fixed by laguna-xs-2.1
- python:S9000 in `tests/test_downloads.py`:46: [PR #27](https://github.com/arun0786-co/httpie/pull/27), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/benchmark.yml`:33: [PR #28](https://github.com/arun0786-co/httpie/pull/28), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/docs-check-markdown.yml`:15: [PR #29](https://github.com/arun0786-co/httpie/pull/29), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/release-brew.yml`:21: [PR #30](https://github.com/arun0786-co/httpie/pull/30), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/release-pypi.yml`:28: [PR #31](https://github.com/arun0786-co/httpie/pull/31), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/release-snap.yml`:33: [PR #32](https://github.com/arun0786-co/httpie/pull/32), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/release-snap.yml`:36: [PR #33](https://github.com/arun0786-co/httpie/pull/33), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/test-package-linux-snap.yml`:17: [PR #34](https://github.com/arun0786-co/httpie/pull/34), fixed by laguna-xs-2.1
- python:S9152 in `extras/scripts/generate_man_pages.py`:94: [PR #35](https://github.com/arun0786-co/httpie/pull/35), fixed by laguna-xs-2.1
- python:S4830 in `httpie/internal/update_warnings.py`:44: [PR #36](https://github.com/arun0786-co/httpie/pull/36), fixed by laguna-xs-2.1

## rejected

None.

## what went wrong

- Nothing.

## check these first

The crew's checks can be wrong. These merged PRs changed more than two lines:

- [PR #27](https://github.com/arun0786-co/httpie/pull/27): +4 -2
- [PR #35](https://github.com/arun0786-co/httpie/pull/35): +4 -2
- [PR #26](https://github.com/arun0786-co/httpie/pull/26): +2 -1
