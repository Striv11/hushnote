import { describe, expect, it } from "vitest";
import { rake } from "../src/text/rake";

const TEXT =
  "Today we discuss compatibility of systems of linear constraints over the set of natural numbers. " +
  "Criteria of compatibility of a system of linear Diophantine equations are considered. " +
  "Upper bounds for components of a minimal set of solutions are given.";

describe("rake", () => {
  it("ranks multi-word technical phrases first", () => {
    const top = rake(TEXT, { limit: 6 }).map((k) => k.phrase);
    expect(top[0]).toBe("linear diophantine equations");
    expect(top).toContain("minimal set");
  });

  it("never returns stopword-only or numeric phrases", () => {
    const phrases = rake("Yeah so um 42 and the thing is, budget planning matters.").map(
      (k) => k.phrase,
    );
    expect(phrases).toContain("budget planning matters");
    expect(phrases.join(" ")).not.toMatch(/\b(yeah|um|42)\b/);
  });

  it("counts repeated phrases", () => {
    const r = rake("Ship the roadmap. Review the roadmap. Share the roadmap.");
    expect(r.find((k) => k.phrase === "roadmap")?.count).toBe(3);
  });

  it("does not cross punctuation boundaries", () => {
    const phrases = rake("We need coffee, sugar and milk.").map((k) => k.phrase);
    expect(phrases).toContain("need coffee");
    expect(phrases).toContain("sugar");
    expect(phrases.some((p) => p.includes("coffee sugar"))).toBe(false);
  });

  it("respects limit and maxWords", () => {
    const r = rake(TEXT, { limit: 2, maxWords: 2 });
    expect(r).toHaveLength(2);
    expect(r.every((k) => k.phrase.split(" ").length <= 2)).toBe(true);
  });

  it("is deterministic and handles empty input", () => {
    expect(rake(TEXT)).toEqual(rake(TEXT));
    expect(rake("")).toEqual([]);
  });
});
