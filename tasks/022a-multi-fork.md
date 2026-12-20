# 022a several forks in one night, part a: exit when idle

A night can now work through several forks in turn (card 022d). For that, the crew needs to exit
when nothing on the allowlist is left, so the supervisor can start the next fork.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/loop.ts
- src/crew.ts

### edit 1: src/loop.ts
find:
```ts
  idleMs?: number;
```
replace:
```ts
  idleMs?: number;
  exitWhenIdle?: boolean;
```

### edit 2: src/loop.ts
find:
```ts
    if (!issue) {
      o.log("no open issue on the allowlist; waiting");
```
replace:
```ts
    if (!issue && o.exitWhenIdle) {
      o.log("no open issue on the allowlist; done");
      break;
    }
    if (!issue) {
      o.log("no open issue on the allowlist; waiting");
```

### edit 3: src/crew.ts
find:
```ts
  log,
  errorMs: 300_000
});
```
replace:
```ts
  log,
  errorMs: 300_000,
  exitWhenIdle: process.argv.includes("--exit-when-idle")
});
```

## do not
- do not change any other file.
- do not write a whole file.
- do not run git.

## acceptance
- `npx tsc --noEmit` exits 0
