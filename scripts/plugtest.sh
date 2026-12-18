#!/bin/zsh
# pull-the-plug test: run the crew under scripts/night.sh, kill -9 the crew process KILLS times at
# random moments, let it finish, then check GitHub and the ledger for duplicate merges.
# usage: KILLS=3 MINUTES=30 scripts/plugtest.sh
set -u
cd "${0:A:h}/.."
kills=${KILLS:-3}
minutes=${MINUTES:-30}
mkdir -p state
echo "before:"; node src/cli/audit.ts
zsh scripts/night.sh $(date -v+${minutes}M +%H:%M) &
supervisor=$!
for i in $(seq 1 $kills); do
  sleep $(( 120 + RANDOM % 240 ))
  pid=$(cat state/crew.pid 2>/dev/null) && kill -9 $pid && echo "$(date +%T) kill -9 crew $pid ($i/$kills)"
done
wait $supervisor
echo "after:"; node src/cli/audit.ts
