# nightkitchen morning report, 2026-12-21

Window: 2026-12-21 09:10 to 13:45 IST (275 min).
Merged 0, rejected 0, crew starts 3, duplicate merges 0.

## the night at a glance

Grey bars merged, red bars were rejected, diamonds are crew restarts.

```mermaid
gantt
  dateFormat YYYY-MM-DD HH:mm
  axisFormat %H:%M
  crew restart :milestone, 2026-12-21 11:30, 0m
  crew restart :milestone, 2026-12-21 13:45, 0m
```

## merged

None.

## rejected

None.

## what went wrong

- The crew started 3 times; each restart resumed the open issue from its last checkpoint.

## what the crew log shows (added by hand, 2026-12-21)

- The crew ran from 09:10 to 15:30 IST and exited with 0 at its deadline. Waiting writes nothing to
  the ledger, so the window above ends at the last restart.
- No issue was open at either restart; the two restarts were `kill -9`s sent on purpose at 11:30 and
  13:45, and each new crew was up 6 seconds later.
- SonarQube or GitHub could not be reached at 10:00 and 15:25 IST (network errors). The crew logged
  each and checked again 10 minutes later.
