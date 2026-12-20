# 029b tests for card 029a, sandbox reviewer says OK

Two tests: a `REJECT` from the reviewer rejects the job before any pull request, and the reviewer
sees the issue line while the PR note loses its `OK:`. The sandbox's stand-in model now answers in
the new format.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- test/night.test.ts
- scripts/sandbox/server.ts

### edit 1: test/night.test.ts
find:
```ts

  it("tries the next model when tirion fails on one", async () => {
```
replace:
```ts

  it("rejects before any pr when the reviewer says REJECT", async () => {
    const { d, calls } = setup();
    d.model = functionModel({ id: "reviewer-model", respond: () => "REJECT: it also changes line 9." });
    expect((await runIssue(d, issue)).rejected).toBe("reviewer: it also changes line 9.");
    expect(count(calls, "gh", "create")).toBe(0);
  });

  it("gives the reviewer the issue and drops OK from the pr note", async () => {
    const { d, calls } = setup();
    const model = functionModel({ id: "reviewer-model", respond: () => "OK: Uses next(iter(x))." });
    d.model = model;
    expect((await runIssue(d, issue)).merged).toBe(true);
    expect(JSON.stringify(model.requests[0]?.messages)).toContain("SonarQube issue python:S8519 on line 3 of tests/test_cli.py: use next(iter())");
    const create = calls.find((c) => c.cmd === "gh" && c.args[1] === "create");
    expect(create?.args.join(" ")).toContain("Reviewer: Uses next(iter(x)).");
  });

  it("tries the next model when tirion fails on one", async () => {
```

### edit 2: scripts/sandbox/server.ts
find:
```ts

const NOTE = "The change removes verify=False, so the certificate is checked again.";

```
replace:
```ts

const NOTE = "OK: The change removes verify=False, so the certificate is checked again.";

```

