import { describe, expect, it } from "vitest";
import { splitSentences, tokenize } from "../src/text/tokenize";

describe("tokenize", () => {
  it("keeps contractions and hyphenated words whole", () => {
    expect(tokenize("Don't use on-device AI!").map((t) => t.lower)).toEqual([
      "don't",
      "use",
      "on-device",
      "ai",
    ]);
  });

  it("normalises curly apostrophes and reports offsets", () => {
    const [t] = tokenize("  it’s");
    expect(t).toMatchObject({ lower: "it's", start: 2, end: 6 });
  });

  it("handles unicode letters and numbers", () => {
    expect(tokenize("café 42 naïve").map((t) => t.text)).toEqual(["café", "42", "naïve"]);
  });

  it("returns nothing for empty or punctuation-only input", () => {
    expect(tokenize("")).toEqual([]);
    expect(tokenize("... --- !!!")).toEqual([]);
  });
});

describe("splitSentences", () => {
  it("splits on terminators", () => {
    expect(splitSentences("One. Two? Three!")).toEqual(["One.", "Two?", "Three!"]);
  });

  it("does not split after common abbreviations", () => {
    expect(splitSentences("Ask Dr. Smith today. Then go.")).toEqual([
      "Ask Dr. Smith today.",
      "Then go.",
    ]);
  });

  it("returns unpunctuated text as one sentence", () => {
    expect(splitSentences("no punctuation here at all")).toEqual([
      "no punctuation here at all",
    ]);
  });

  it("returns [] for blank input", () => {
    expect(splitSentences("   ")).toEqual([]);
  });
});
