# 022d several forks in one night, part d: supervisor and fork settings

`scripts/night.sh` takes fork settings files after the deadline and works the forks in order. A
crew started for a fork gets `--exit-when-idle`; when it exits with 0 (nothing left on the
allowlist, or the deadline), the next fork starts. A crew that dies is restarted on the same fork.
Each fork keeps its own state folder.

Write each file below with exactly the content of its block (this card replaces whole files, so
`write_file` is right here). The shell script is indented with 2 spaces.

## files allowed
- scripts/night.sh
- forks/yarl.env
- forks/rich.env
- forks/tqdm.env

### file: scripts/night.sh
```sh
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
```

### file: forks/yarl.env
```sh
NK_FORK_SLUG=arun0786-co/yarl
NK_FORK_PATH=$HOME/workspace/nk-fork-yarl
NK_BASE=master
NK_SONAR_PROJECT=arun0786-co_yarl
NK_STATE=state/yarl
```

### file: forks/rich.env
```sh
NK_FORK_SLUG=arun0786-co/rich
NK_FORK_PATH=$HOME/workspace/nk-fork-rich
NK_BASE=main
NK_SONAR_PROJECT=arun0786-co_rich
NK_STATE=state/rich
```

### file: forks/tqdm.env
```sh
NK_FORK_SLUG=arun0786-co/tqdm
NK_FORK_PATH=$HOME/workspace/nk-fork-tqdm
NK_BASE=master
NK_SONAR_PROJECT=arun0786-co_tqdm
NK_STATE=state/tqdm
```

## do not
- do not change any other file.
- do not run git.
- do not run the script.

## acceptance
- `zsh -n scripts/night.sh` exits 0
- `npx vitest run` passes (108 tests)
