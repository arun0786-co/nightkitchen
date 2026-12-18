import { tmpdir } from "node:os";
import { describe, expect, it } from "vitest";
import { realExec } from "../src/exec.ts";

describe("realExec", () => {
  it("captures stdout and the exit code", async () => {
    const r = await realExec("node", ["-e", "process.stdout.write('hi'); process.exit(3)"], { cwd: tmpdir() });
    expect(r).toEqual({ code: 3, stdout: "hi", stderr: "" });
  });

  it("captures stderr", async () => {
    const r = await realExec("node", ["-e", "process.stderr.write('oops')"], { cwd: tmpdir() });
    expect(r.code).toBe(0);
    expect(r.stderr).toBe("oops");
  });

  it("kills a command past its timeout and returns 124", async () => {
    const r = await realExec("node", ["-e", "setTimeout(() => {}, 10000)"], { cwd: tmpdir(), timeoutMs: 200 });
    expect(r.code).toBe(124);
  });

  it("returns 127 when the command does not exist", async () => {
    const r = await realExec("nk-no-such-command", [], { cwd: tmpdir() });
    expect(r.code).toBe(127);
  });
});
