#!/bin/zsh
# one unattended night: keep the mac awake and restart the crew if it dies, until the deadline.
# each crew runs in its own process group, so a killed crew never leaves tirion or pytest running.
# usage: scripts/night.sh [HH:MM] [forks/a.env forks/b.env ...]   (default 06:00, current settings)
# with fork files, the forks are worked in order: a crew that exits cleanly with nothing left on the
# allowlist hands over to the next fork; a crew that dies is restarted on the same fork.
set -u
cd "${0:A:h}/.."
until_hhmm=${1:-06:00}
[ $# -gt 0 ] && shift
end=$(date -j -f "%H:%M:%S" "$until_hhmm:00" +%s)
[ $end -le $(date +%s) ] && end=$(( end + 86400 ))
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
    perl -e 'setpgrp(0, 0); exec @ARGV' caffeinate -i node src/crew.ts --until $until_hhmm $flag >> $state/crew.log 2>&1 &
    pg=$!
    wait $pg
    rc=$?
    kill -KILL -- -$pg 2>/dev/null
    echo "$(date -u +%FT%TZ) crew exited with $rc" >> $state/crew.log
    [ -n "$flag" ] && [ $rc -eq 0 ] && break
    sleep 5
  done
done
