# good morning: 30 fixes merged, 0 rejected

Night of 2026-12-20. First event 23:00, last event 02:40 IST (3 h 40 min).

## needs you

- rich: python:S9152 in `examples/table_movie.py` changed 6 lines: read [PR #9](https://github.com/arun0786-co/rich/pull/9).
- rich: python:S9152 in `rich/_timer.py` changed 10 lines: read [PR #10](https://github.com/arun0786-co/rich/pull/10).

## fixes merged per hour (IST)

```mermaid
xychart-beta
  x-axis ["23h", "00h", "01h", "02h"]
  y-axis "merged" 0 --> 9
  bar [7, 7, 8, 8]
```

| fixes | what changed | rule |
|---|---|---|
| 23 | GitHub Action pinned to a full commit SHA | githubactions:S7637 |
| 4 | inner loop variable that hid the outer one renamed | python:S8510 |
| 2 | cleanup after `yield` moved into `finally` | python:S9152 |
| 1 | `list(x)[0]` turned into `next(iter(x))` | python:S8519 |

## by fork

| fork | merged | sent back to Tirion | rejected | failed attempts | crew starts |
|---|---|---|---|---|---|
| [rich](rich/morning-report.md) | 10 | 0 | 0 | 0 | 1 |
| [tqdm](tqdm/morning-report.md) | 1 | 0 | 0 | 0 | 1 |
| [yarl](yarl/morning-report.md) | 19 | 0 | 0 | 0 | 1 |

Added by hand: three yarl workflows failed once and went through on the next attempt. They are in
yarl's crew log, but ledgers from before card 030 did not record failed attempts, so the table says 0.
The page was made again on Dec 22 with the chart and the table of fixes (card 037c), and "needs you" now
lists merges that changed more than four lines (card 036a).
