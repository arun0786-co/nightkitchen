# 021 audit only this night's pull requests

The audit counts every merged `nk/` pull request on the fork. After night 1's wrong pins were
reverted (PR #25), the 2026-12-20 run merged correct fixes for the same issues on the same branch
names, and the audit reported them as 8 duplicate merges. A second merge after a revert is not a
duplicate. The audit should look only at pull requests created since the current ledger began.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

The file is indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/cli/audit.ts

### edit 1: src/cli/audit.ts
find:
```ts
const r = await realExec("gh", ["pr", "list", "--repo", cfg.forkSlug, "--state", "merged", "--limit", "500", "--json", "number,headRefName"], { cwd: "." });
```
replace:
```ts
const since = ledger.read()[0]?.at ?? "";
const r = await realExec("gh", ["pr", "list", "--repo", cfg.forkSlug, "--state", "merged", "--limit", "500", "--json", "number,headRefName,createdAt"], { cwd: "." });
```

### edit 2: src/cli/audit.ts
find:
```ts
const prs = (JSON.parse(r.stdout) as { number: number; headRefName: string }[]).filter((p) => p.headRefName.startsWith("nk/"));
```
replace:
```ts
const prs = (JSON.parse(r.stdout) as { number: number; headRefName: string; createdAt: string }[]).filter((p) => p.headRefName.startsWith("nk/") && p.createdAt >= since);
```

## do not
- do not change any other file.
- do not write a whole file.
- do not run git.

## acceptance
- `npx tsc --noEmit` exits 0
- `npx vitest run` passes (107 tests)
