#!/bin/zsh
# one unattended night: keep the mac awake and restart the crew if it dies, until the deadline.
# usage: scripts/night.sh [HH:MM]   (default 06:00)
set -u
cd "${0:A:h}/.."
mkdir -p state
until_hhmm=${1:-06:00}
end=$(date -j -f "%H:%M" "$until_hhmm" +%s)
[ $end -le $(date +%s) ] && end=$(( end + 86400 ))
while [ $(date +%s) -lt $end ]; do
  caffeinate -i node src/crew.ts --until $until_hhmm >> state/crew.log 2>&1
  echo "$(date -u +%FT%TZ) crew exited with $?" >> state/crew.log
  sleep 5
done
