# 018d fetch before reset

Run 1 PR #5: the retry reused the issue's worktree and reset it to a stale `origin/master` (fetched
before PR #4 merged), so the PR branch lacked PR #4's fix and the SonarQube gate counted that issue as
new and failed. resetWorktree now fetches the base first. Make exactly these edits, nothing else.

## files allowed
- src/git.ts
- test/git.test.ts

### edit 1: src/git.ts
find:
```ts
export async function resetWorktree(exec: Exec, dir: string, base: string): Promise<void> {
  await run(exec, "git", ["reset", "--hard", `origin/${base}`], dir);
```
replace:
```ts
export async function resetWorktree(exec: Exec, dir: string, base: string): Promise<void> {
  await run(exec, "git", ["fetch", "origin", base], dir);
  await run(exec, "git", ["reset", "--hard", `origin/${base}`], dir);
```

### edit 2: test/git.test.ts
find:
```ts
  it("resets a worktree to the base", async () => {
    const { exec, calls } = fakeExec();
    await resetWorktree(exec, "/wt", "master");
    expect(calls.map((c) => c.args.join(" "))).toEqual(["reset --hard origin/master", "clean -fd"]);
```
replace:
```ts
  it("fetches, then resets a worktree to the base", async () => {
    const { exec, calls } = fakeExec();
    await resetWorktree(exec, "/wt", "master");
    expect(calls.map((c) => c.args.join(" "))).toEqual(["fetch origin master", "reset --hard origin/master", "clean -fd"]);
```

### edit 3: test/git.test.ts
find:
```ts
    await expect(resetWorktree(exec, "/wt", "master")).rejects.toThrow("git reset --hard: exit 128: fatal: bad ref");
```
replace:
```ts
    await expect(resetWorktree(exec, "/wt", "master")).rejects.toThrow("git fetch origin: exit 128: fatal: bad ref");
```

## do not
- do not change any other file.
- do not run git.

## acceptance
- `npx tsc --noEmit` exits 0
- `npx vitest run` passes (100 tests)
