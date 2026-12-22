import { describe, expect, it } from "vitest";
import { judgeDiff, newFailures, parseNumstat, parsePytestFailures, strayEdit, touchesLine } from "../src/verify.ts";

describe("strayEdit", () => {
  const head = "--- a/x.py\n+++ b/x.py\n@@ -65 +65 @@\n";

  it("catches a number the change brought in", () => {
    expect(strayEdit(`${head}-print(f"{x:.1f} ms")\n+    print(f"{x:.2f} ms")\n`, "python:S9152")).toBe("the fix introduces the number .2f");
  });

  it("catches a lost final newline", () => {
    expect(strayEdit(`${head}-a\n+b\n\\ No newline at end of file\n`, "docker:S6500")).toBe("the file lost its final newline");
  });

  it("allows a dropped number, digits inside names and pins", () => {
    expect(strayEdit(`${head}-y = list(x)[0]\n+y2 = next(iter(x))\n`, "python:S8519")).toBe("");
    expect(strayEdit(`${head}-uses: a/b@v3\n+uses: a/b@25dd0e # v3\n`, "githubactions:S7637")).toBe("");
  });
});

describe("touchesLine", () => {
  const diff = "diff --git a/x b/x\n@@ -15 +15 @@ jobs:\n-a\n+b\n@@ -40,3 +40,4 @@\n@@ -60,0 +62,2 @@\n";

  it("finds a changed single line", () => {
    expect(touchesLine(diff, 15)).toBe(true);
  });

  it("finds a line inside a changed range", () => {
    expect(touchesLine(diff, 42)).toBe(true);
    expect(touchesLine(diff, 43)).toBe(false);
  });

  it("counts an insertion after the line", () => {
    expect(touchesLine(diff, 60)).toBe(true);
  });

  it("misses a line the diff does not change", () => {
    expect(touchesLine(diff, 21)).toBe(false);
  });
});

describe("parseNumstat", () => {
  it("sums added and removed lines over files", () => {
    expect(parseNumstat("3\t1\ttests/a.py\n2\t0\thttpie/b.py\n")).toEqual({ files: ["tests/a.py", "httpie/b.py"], added: 5, removed: 1 });
  });

  it("counts binary files as zero lines", () => {
    expect(parseNumstat("-\t-\timg.png\n")).toEqual({ files: ["img.png"], added: 0, removed: 0 });
  });

  it("reads empty output as no change", () => {
    expect(parseNumstat("")).toEqual({ files: [], added: 0, removed: 0 });
  });
});

describe("judgeDiff", () => {
  it("accepts a small change to the issue's file", () => {
    expect(judgeDiff({ files: ["a.py"], added: 19, removed: 4 }, "a.py")).toEqual({ ok: true, reason: "ok" });
  });

  it("rejects no change", () => {
    expect(judgeDiff({ files: [], added: 0, removed: 0 }, "a.py").reason).toBe("no change");
  });

  it("rejects another file", () => {
    expect(judgeDiff({ files: ["a.py", "b.py"], added: 2, removed: 0 }, "a.py").reason).toBe("touched a.py, b.py, only a.py allowed");
  });

  it("rejects more than 19 added lines", () => {
    expect(judgeDiff({ files: ["a.py"], added: 20, removed: 0 }, "a.py").reason).toBe("20 added lines, limit 19");
  });

  it("rejects more than 19 removed lines", () => {
    expect(judgeDiff({ files: ["a.py"], added: 0, removed: 20 }, "a.py").reason).toBe("20 removed lines, limit 19");
  });
});

describe("pytest failures", () => {
  const out = [
    "tests/test_x.py::test_a PASSED",
    "FAILED tests/test_cli_ui.py::test_naked[args3] - AssertionError",
    "ERROR tests/test_y.py::test_b - fixture missing",
    "FAILED tests/test_cli_ui.py::test_naked[args3] - AssertionError",
    "3 failed, 10 passed"
  ].join("\n");

  it("parses failed and errored test ids once each", () => {
    expect(parsePytestFailures(out)).toEqual(["tests/test_cli_ui.py::test_naked[args3]", "tests/test_y.py::test_b"]);
  });

  it("finds only failures missing from the baseline", () => {
    expect(newFailures(["tests/a.py::t1"], ["tests/a.py::t1", "tests/b.py::t2"])).toEqual(["tests/b.py::t2"]);
  });
});
