# 028c removed-line limit, grey bars

The 19-line limit in verify counted only added lines, so a change could delete any number of lines
and pass; removed lines now have the same limit. The morning report said merged bars are green, but
mermaid draws finished tasks grey; the caption now says grey.

Make exactly the edits below, in order. Each "find" block occurs exactly once in its file; replace it
with the "replace" block. Change nothing else.

The files are indented with 2 spaces. `read_slice` shows a tab after each line number; that tab is
not part of the file. Use `apply_patch` or a find-and-replace for each edit; never `write_file`.

## files allowed
- src/verify.ts
- test/verify.test.ts
- src/report.ts
- test/report.test.ts

### edit 1: src/verify.ts
find:
```ts
  if (stat.added > maxAdded) return { ok: false, reason: `${stat.added} added lines, limit ${maxAdded}` };
  return { ok: true, reason: "ok" };
```
replace:
```ts
  if (stat.added > maxAdded) return { ok: false, reason: `${stat.added} added lines, limit ${maxAdded}` };
  if (stat.removed > maxAdded) return { ok: false, reason: `${stat.removed} removed lines, limit ${maxAdded}` };
  return { ok: true, reason: "ok" };
```

### edit 2: test/verify.test.ts
find:
```ts
    expect(judgeDiff({ files: ["a.py"], added: 20, removed: 0 }, "a.py").reason).toBe("20 added lines, limit 19");
  });
});
```
replace:
```ts
    expect(judgeDiff({ files: ["a.py"], added: 20, removed: 0 }, "a.py").reason).toBe("20 added lines, limit 19");
  });

  it("rejects more than 19 removed lines", () => {
    expect(judgeDiff({ files: ["a.py"], added: 0, removed: 20 }, "a.py").reason).toBe("20 removed lines, limit 19");
  });
});
```

### edit 3: src/report.ts
find:
```ts
    "",
    "Green bars merged, red bars were rejected, diamonds are crew restarts.",
    "",
```
replace:
```ts
    "",
    "Grey bars merged, red bars were rejected, diamonds are crew restarts.",
    "",
```

### edit 4: test/report.test.ts
find:
```ts
        "",
        "Green bars merged, red bars were rejected, diamonds are crew restarts.",
        "",
```
replace:
```ts
        "",
        "Grey bars merged, red bars were rejected, diamonds are crew restarts.",
        "",
```

