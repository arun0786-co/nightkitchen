#!/bin/zsh
# run one task card through tirion, then check its files and the tests.
# usage: scripts/run-card.sh tasks/002-ledger.md
set -u
card=$1; n=${${card:t}%%-*}
mkdir -p runs/build
start=$(date +%s)
~/.local/bin/tirion --prompt "$(cat $card)" --mode build --access workspace \
  --prompt-permission-mode auto-approve-ask --format result-json \
  --result-file runs/build/$n.json --timeout 1800 > runs/build/$n.out 2>&1
echo "card $n tirion exit=$? secs=$(( $(date +%s) - start ))"
python3 -I scripts/card-check.py $card .
npx tsc --noEmit && echo "tsc ok"
npx vitest run 2>&1 | grep -E "Tests |FAIL" | head -20
