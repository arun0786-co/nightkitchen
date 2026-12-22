# 033b write the summary when the night ends

Make exactly the edits below. Each "find" block occurs exactly once in its file; replace it with the
"replace" block. Change nothing else. Do not commit.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- package.json
- scripts/night.sh

### edit 1: package.json
find:
```json
    "report": "node src/cli/report.ts",
```
replace:
```json
    "report": "node src/cli/report.ts",
    "summary": "node src/cli/summary.ts",
```

### edit 2: scripts/night.sh
find:
```sh
  node src/cli/report.ts $night $since >> $state/crew.log 2>&1
done
```
replace:
```sh
  node src/cli/report.ts $night $since >> $state/crew.log 2>&1
done
node src/cli/summary.ts $night
```

acceptance:
- zsh -n scripts/night.sh
- npx tsc --noEmit
