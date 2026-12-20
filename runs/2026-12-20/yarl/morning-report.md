# nightkitchen morning report, 2026-12-20

Window: 2026-12-20 23:00 to 01:29 IST (150 min).
Merged 19, rejected 0, crew starts 1, duplicate merges 0.

## the night at a glance

Grey bars merged, red bars were rejected, diamonds are crew restarts.

```mermaid
gantt
  dateFormat YYYY-MM-DD HH:mm
  axisFormat %H:%M
  aiohttp.yml line 53 (S7637) :done, 2026-12-20 23:00, 7m
  auto-merge.yml line 20 (S7637) :done, 2026-12-20 23:07, 4m
  ci-cd.yml line 391 (S7637) :done, 2026-12-20 23:13, 11m
  ci-cd.yml line 409 (S7637) :done, 2026-12-20 23:25, 8m
  ci-cd.yml line 471 (S7637) :done, 2026-12-20 23:34, 5m
  ci-cd.yml line 521 (S7637) :done, 2026-12-20 23:40, 5m
  ci-cd.yml line 551 (S7637) :done, 2026-12-20 23:47, 6m
  ci-cd.yml line 623 (S7637) :done, 2026-12-20 23:54, 6m
  ci-cd.yml line 641 (S7637) :done, 2026-12-21 00:01, 4m
  ci-cd.yml line 766 (S7637) :done, 2026-12-21 00:07, 9m
  ci-cd.yml line 807 (S7637) :done, 2026-12-21 00:17, 6m
  ci-cd.yml line 821 (S7637) :done, 2026-12-21 00:25, 9m
  ci-cd.yml line 828 (S7637) :done, 2026-12-21 00:35, 7m
  ci-cd.yml line 838 (S7637) :done, 2026-12-21 00:43, 4m
  reusable-cibuildwheel.yml line 106 (S7637) :done, 2026-12-21 00:48, 14m
  reusable-cibuildwheel.yml line 111 (S7637) :done, 2026-12-21 01:04, 7m
  reusable-codspeed.yml line 84 (S7637) :done, 2026-12-21 01:11, 6m
  reusable-codspeed.yml line 109 (S7637) :done, 2026-12-21 01:19, 5m
  reusable-codspeed.yml line 170 (S7637) :done, 2026-12-21 01:25, 4m
```

## merged

- githubactions:S7637 in `.github/workflows/aiohttp.yml`:53: [PR #1](https://github.com/arun0786-co/yarl/pull/1), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/auto-merge.yml`:20: [PR #2](https://github.com/arun0786-co/yarl/pull/2), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/ci-cd.yml`:391: [PR #3](https://github.com/arun0786-co/yarl/pull/3), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/ci-cd.yml`:409: [PR #4](https://github.com/arun0786-co/yarl/pull/4), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/ci-cd.yml`:471: [PR #5](https://github.com/arun0786-co/yarl/pull/5), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/ci-cd.yml`:521: [PR #6](https://github.com/arun0786-co/yarl/pull/6), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/ci-cd.yml`:551: [PR #7](https://github.com/arun0786-co/yarl/pull/7), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/ci-cd.yml`:623: [PR #8](https://github.com/arun0786-co/yarl/pull/8), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/ci-cd.yml`:641: [PR #9](https://github.com/arun0786-co/yarl/pull/9), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/ci-cd.yml`:766: [PR #10](https://github.com/arun0786-co/yarl/pull/10), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/ci-cd.yml`:807: [PR #11](https://github.com/arun0786-co/yarl/pull/11), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/ci-cd.yml`:821: [PR #12](https://github.com/arun0786-co/yarl/pull/12), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/ci-cd.yml`:828: [PR #13](https://github.com/arun0786-co/yarl/pull/13), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/ci-cd.yml`:838: [PR #14](https://github.com/arun0786-co/yarl/pull/14), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/reusable-cibuildwheel.yml`:106: [PR #15](https://github.com/arun0786-co/yarl/pull/15), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/reusable-cibuildwheel.yml`:111: [PR #16](https://github.com/arun0786-co/yarl/pull/16), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/reusable-codspeed.yml`:84: [PR #17](https://github.com/arun0786-co/yarl/pull/17), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/reusable-codspeed.yml`:109: [PR #18](https://github.com/arun0786-co/yarl/pull/18), fixed by laguna-xs-2.1
- githubactions:S7637 in `.github/workflows/reusable-codspeed.yml`:170: [PR #19](https://github.com/arun0786-co/yarl/pull/19), fixed by laguna-xs-2.1

## rejected

None.

## what went wrong

- Nothing.

## what the crew log shows (added by hand, 2026-12-21)

The ledger only records finished steps, so this report misses three failed attempts that are in
`crew.log`. The workflows for PR #10 and PR #12 failed while waiting for the SonarQube gate, and PR
#15's failed at the merge. Each time the crew resumed from the checkpoint, with no new fix and no
second PR, and merged on the second attempt. Every merged diff was read the next morning: each one
changes only the flagged `uses:` line, to the commit the old tag points to.
