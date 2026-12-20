# nightkitchen morning report, 2026-12-20

Window: 2026-12-20 11:22 to 11:50 IST (28 min).
Merged 9, rejected 1, crew starts 1, duplicate merges 0.

## the night at a glance

Green bars merged, red bars were rejected, diamonds are crew restarts.

```mermaid
gantt
  dateFormat YYYY-MM-DD HH:mm
  axisFormat %H:%M
  comment-bot.yml line 16 (S7637) :done, 2026-12-20 11:22, 2m
  post-release.yml line 43 (S7637) :done, 2026-12-20 11:25, 2m
  scorecard.yml line 13 (S7637) :done, 2026-12-20 11:28, 2m
  test.yml line 86 (S7637) :done, 2026-12-20 11:31, 2m
  test.yml line 118 (S7637) :done, 2026-12-20 11:34, 2m
  test.yml line 121 (S7637) :done, 2026-12-20 11:37, 2m
  test.yml line 128 (S7637) :crit, 2026-12-20 11:40, 1m
  test.yml line 133 (S7637) :done, 2026-12-20 11:40, 3m
  test.yml line 139 (S7637) :done, 2026-12-20 11:44, 2m
  concurrent.py line 79 (S9152) :done, 2026-12-20 11:47, 2m
```

## merged

- githubactions:S7637 in `.github/workflows/comment-bot.yml`:16: [PR #1](https://github.com/arun0786-co/tqdm/pull/1), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/post-release.yml`:43: [PR #2](https://github.com/arun0786-co/tqdm/pull/2), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/scorecard.yml`:13: [PR #3](https://github.com/arun0786-co/tqdm/pull/3), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/test.yml`:86: [PR #4](https://github.com/arun0786-co/tqdm/pull/4), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/test.yml`:118: [PR #5](https://github.com/arun0786-co/tqdm/pull/5), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/test.yml`:121: [PR #6](https://github.com/arun0786-co/tqdm/pull/6), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/test.yml`:133: [PR #7](https://github.com/arun0786-co/tqdm/pull/7), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/test.yml`:139: [PR #8](https://github.com/arun0786-co/tqdm/pull/8), fixed by laguna-xs-2.1
- python:S9152 in `tqdm/contrib/concurrent.py`:79: [PR #9](https://github.com/arun0786-co/tqdm/pull/9), fixed by laguna-xs-2.1

## rejected

- githubactions:S7637 in `.github/workflows/test.yml`:128: no change

## what went wrong

- 1 rejected: no change.

## check these first

The crew's checks can be wrong. These merged PRs changed more than two lines:

- [PR #9](https://github.com/arun0786-co/tqdm/pull/9): +7 -5
