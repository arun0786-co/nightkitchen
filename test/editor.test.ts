import { functionModel } from "@future-agi/omega-core/testing";
import { describe, expect, it } from "vitest";
import { morningNote, noteProblem } from "../src/editor.ts";

const facts = { merged: "12", rejected: "1", sent_back: "2", retries: "0", projects: "jinja", first_look: "PR 4" };
const good = "{merged} fixes were merged. {rejected} was dropped, {sent_back} were redone and {retries} attempts failed. Start with {first_look}.";

describe("noteProblem", () => {
  it("accepts a note that leaves every count to the ledger", () => {
    expect(noteProblem(good, facts)).toBe("");
  });

  it("turns down counts the editor wrote itself", () => {
    expect(noteProblem(`${good} That is 12 in total.`, facts)).toContain('it says "1"');
    expect(noteProblem(`${good} Nothing broke.`, facts)).toContain('it says "Nothing"');
    expect(noteProblem(`${good} Thirty more wait.`, facts)).toContain('it says "Thirty"');
  });

  it("turns down claims about SonarQube that the facts do not cover", () => {
    expect(noteProblem(`${good} SonarQube is green.`, facts)).toBe('it says "green", and the facts do not cover that');
    expect(noteProblem(`${good} The gate passed.`, facts)).toContain('it says "gate"');
  });

  it("turns down unknown, missing and repeated facts and markup", () => {
    expect(noteProblem(`${good} {speed}`, facts)).toBe("{speed} is not one of the facts");
    expect(noteProblem("{merged} fixes were merged.", facts)).toBe("{rejected} is missing");
    expect(noteProblem(`${good} {merged}`, facts)).toBe("a placeholder is used twice");
    expect(noteProblem(`${good} <b>`, facts)).toBe("it must be a short plain paragraph");
  });
});

describe("morningNote", () => {
  it("fills the counts in", async () => {
    const model = functionModel({ id: "m", respond: () => good });
    expect(await morningNote(model, facts)).toBe("12 fixes were merged. 1 was dropped, 2 were redone and 0 attempts failed. Start with PR 4.");
  });

  it("sends a bad note back once with the reason", async () => {
    let n = 0;
    const model = functionModel({ id: "m", respond: () => (n++ === 0 ? "All good." : good) });
    expect(await morningNote(model, facts)).toContain("12 fixes were merged");
    expect(JSON.stringify(model.requests[1]?.messages)).toContain("Your last note was sent back: {merged} is missing.");
  });

  it("gives up after two bad notes", async () => {
    const model = functionModel({ id: "m", respond: () => "Everything went fine." });
    expect(await morningNote(model, facts)).toBe("");
    expect(model.requests).toHaveLength(2);
  });
});
