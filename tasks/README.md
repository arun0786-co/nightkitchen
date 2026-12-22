# task cards

every change in this repo starts as a card here. Tirion gets the card as its whole prompt:

    tirion --prompt "$(cat tasks/NNN-name.md)" --mode build --access workspace \
      --prompt-permission-mode auto-approve-ask --format result-json \
      --result-file runs/build/NNN.json

the card fixes the files, the exact signatures and behaviour, the tests and the acceptance
commands. the diff is reviewed against the card; anything off-card is rejected and the card is
rerun. the few hand changes are listed in the main README. one commit per card.
