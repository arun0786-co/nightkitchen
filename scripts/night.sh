#!/bin/zsh
# one unattended night: keep the mac awake and restart the crew if it dies, until the deadline.
# each crew runs in its own process group, so a killed crew never leaves tirion or pytest running.
# usage: scripts/night.sh [HH:MM] [forks/a.env forks/b.env ...]   (default 06:00, current settings)
# with fork files, the forks are worked in order: a crew that exits cleanly with nothing left on the
# allowlist hands over to the next fork; a crew that dies is restarted on the same fork.
# when a fork is done, its morning report goes to runs/<start date>/, with only the events and log
# lines from this launch.
set -u
cd "${0:A:h}/.."
until_hhmm=${1:-06:00}
[ $# -gt 0 ] && shift
end=$(node -e 'const [h, m] = process.argv[1].split(":").map(Number); const d = new Date(); d.setHours(h, m, 0, 0); if (d <= new Date()) d.setDate(d.getDate() + 1); console.log(Math.floor(d / 1000))' $until_hhmm)
night=$(date +%F)
since=$(date -u +%FT%TZ)
awake=$(command -v caffeinate >/dev/null && echo "caffeinate -i")
pg=0
trap '[ $pg -gt 0 ] && kill -KILL -- -$pg 2>/dev/null; exit 130' INT TERM HUP
for fork in ${@:-none}; do
  flag=
  if [ $fork != none ]; then
    set -a; source $fork; set +a
    flag=--exit-when-idle
  fi
  state=${NK_STATE:-state}
  mkdir -p $state
  while [ $(date +%s) -lt $end ]; do
    perl -e 'setpgrp(0, 0); exec @ARGV' ${=awake} node src/crew.ts --until $until_hhmm $flag >> $state/crew.log 2>&1 &
    pg=$!
    wait $pg
    rc=$?
    kill -KILL -- -$pg 2>/dev/null
    echo "$(date -u +%FT%TZ) crew exited with $rc" >> $state/crew.log
    [ -n "$flag" ] && [ $rc -eq 0 ] && break
    sleep 5
  done
  node src/cli/report.ts $night $since >> $state/crew.log 2>&1
done
node src/cli/summary.ts $night
