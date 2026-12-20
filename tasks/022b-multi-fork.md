# 022b several forks in one night, part b: pytest summary, report folder

tqdm's pytest config sets `-rxs`, which hides the `FAILED` summary lines the crew reads, so a fix
that breaks a test would pass verify. Both pytest calls now pass `-rfE`, which wins over the config.
With one state folder per fork, the report writes each fork's files to `runs/<night>/<fork>/`.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/night.ts
- src/cli/baseline.ts
- src/cli/report.ts

### edit 1: src/night.ts
find:
```ts
      const t = await d.exec(d.python, ["-m", "pytest", "-q", "-p", "no:cacheprovider"], { cwd: job.dir, timeoutMs: 600_000 });
```
replace:
```ts
      const t = await d.exec(d.python, ["-m", "pytest", "-q", "-rfE", "-p", "no:cacheprovider"], { cwd: job.dir, timeoutMs: 600_000 });
```

### edit 2: src/cli/baseline.ts
find:
```ts
const r = await realExec(cfg.python, ["-m", "pytest", "-q", "-p", "no:cacheprovider"], { cwd: cfg.forkPath, timeoutMs: 900_000 });
```
replace:
```ts
const r = await realExec(cfg.python, ["-m", "pytest", "-q", "-rfE", "-p", "no:cacheprovider"], { cwd: cfg.forkPath, timeoutMs: 900_000 });
```

### edit 3: src/cli/report.ts
find:
```ts
import { join } from "node:path";
```
replace:
```ts
import { basename, join } from "node:path";
```

### edit 4: src/cli/report.ts
find:
```ts
const dir = join("runs", night);
```
replace:
```ts
const dir = cfg.stateDir === "state" ? join("runs", night) : join("runs", night, basename(cfg.stateDir));
```

## do not
- do not change any other file.
- do not write a whole file.
- do not run git.

## acceptance
- `npx tsc --noEmit` exits 0
