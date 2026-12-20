# 026a pull-the-plug test on any machine

Judges run `scripts/plugtest.sh` on their own machines, maybe on Linux. `date -j` and `date -v` are BSD only,
so both scripts compute times with node; `caffeinate` is used only where it exists. The plug test takes
`GAP` (mean seconds between kills, default 240), `FORKS` (fork settings files passed to night.sh) and
reads the crew pid from `$NK_STATE`, so the sandbox run (card 026b) can drive it. When a fork is done,
night.sh writes its morning report, so nobody has to run `npm run report` in the morning.

Write each file below with exactly the content of its block (this card writes whole files, so
`write_file` is right here). Indent with 2 spaces where the block does. Files under `scripts/sandbox/bin/`
and `.sh` files must be executable (`chmod +x`).

## files allowed
- scripts/night.sh
- scripts/plugtest.sh

### file: scripts/night.sh
```sh
#!/bin/zsh
# one unattended night: keep the mac awake and restart the crew if it dies, until the deadline.
# each crew runs in its own process group, so a killed crew never leaves tirion or pytest running.
# usage: scripts/night.sh [HH:MM] [forks/a.env forks/b.env ...]   (default 06:00, current settings)
# with fork files, the forks are worked in order: a crew that exits cleanly with nothing left on the
# allowlist hands over to the next fork; a crew that dies is restarted on the same fork.
# when a fork is done, its morning report goes to runs/<date>/.
set -u
cd "${0:A:h}/.."
until_hhmm=${1:-06:00}
[ $# -gt 0 ] && shift
end=$(node -e 'const [h, m] = process.argv[1].split(":").map(Number); const d = new Date(); d.setHours(h, m, 0, 0); if (d <= new Date()) d.setDate(d.getDate() + 1); console.log(Math.floor(d / 1000))' $until_hhmm)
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
  node src/cli/report.ts >> $state/crew.log 2>&1
done
```

### file: scripts/plugtest.sh
```sh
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
```
