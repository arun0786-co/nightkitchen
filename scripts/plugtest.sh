#!/bin/zsh
# pull-the-plug test: run the crew under scripts/night.sh, kill -9 the crew process KILLS times at
# random moments, let it finish, then check GitHub and the ledger for duplicate merges.
# usage: KILLS=3 MINUTES=30 scripts/plugtest.sh   (GAP: mean seconds between kills; FORKS: fork env files)
set -u
cd "${0:A:h}/.."
kills=${KILLS:-3}
minutes=${MINUTES:-30}
gap=${GAP:-240}
state=${NK_STATE:-state}
mkdir -p $state
echo "before:"; node src/cli/audit.ts
zsh scripts/night.sh $(node -e 'const d = new Date(Date.now() + Number(process.argv[1]) * 60000); console.log(d.toTimeString().slice(0, 5))' $minutes) ${=FORKS:-} &
supervisor=$!
for i in $(seq 1 $kills); do
  sleep $(( gap / 2 + RANDOM % gap ))
  pid=$(cat $state/crew.pid 2>/dev/null) && kill -9 $pid && echo "$(date +%T) kill -9 crew $pid ($i/$kills)"
done
wait $supervisor
echo "after:"; node src/cli/audit.ts
