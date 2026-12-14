import { describe, expect, it } from "vitest";
import { detectItems } from "../src/text/actions";
import { segmentTopics, topicSegments } from "../src/text/segment";
import { rankSentences, summarize } from "../src/text/summarize";
import {
  cosine,
  inverseDocumentFrequency,
  tfidfVectors,
  topTerms,
} from "../src/text/tfidf";
import { SENTENCES, TRANSCRIPT } from "./fixtures";

describe("tfidf", () => {
  const docs = [
    ["cat", "sat", "mat"],
    ["cat", "dog"],
    ["dog", "dog", "bone"],
  ];
  it("weights rarer terms higher", () => {
    const idf = inverseDocumentFrequency(docs);
    expect(idf.get("mat")!).toBeGreaterThan(idf.get("cat")!);
    expect(idf.get("cat")!).toBeGreaterThan(0);
  });
  it("cosine is 1 for identical, 0 for disjoint vectors", () => {
    const v = tfidfVectors([["a", "b"], ["a", "b"], ["c"]]);
    expect(cosine(v[0]!, v[1]!)).toBeCloseTo(1);
    expect(cosine(v[0]!, v[2]!)).toBe(0);
  });
  it("topTerms is sorted and deterministic", () => {
    const t = topTerms(docs, 3);
    expect(t).toEqual(topTerms(docs, 3));
    expect(t[0]!.weight).toBeGreaterThanOrEqual(t[1]!.weight);
  });
});

describe("textrank summary", () => {
  it("scores sum to 1 and the summary picks the most central sentences in order", () => {
    const ranked = rankSentences(SENTENCES);
    expect(ranked.reduce((s, r) => s + r.score, 0)).toBeCloseTo(1, 5);
    const top3 = [...ranked]
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((r) => r.index);
    const summary = summarize(TRANSCRIPT, { count: 3 });
    expect(summary.map((s) => s.index)).toEqual([...top3].sort((a, b) => a - b));
  });
  it("prefers a sentence sharing vocabulary with the rest over an unrelated one", () => {
    const s = [
      "The server migration moves the database.",
      "Database backups run before the server migration.",
      "The server database migration is tested first.",
      "Lunch is at noon.",
    ];
    const ranked = rankSentences(s);
    expect(ranked[3]!.score).toBeLessThan(
      Math.min(ranked[0]!.score, ranked[1]!.score, ranked[2]!.score),
    );
  });
  it("handles empty and single-sentence input", () => {
    expect(summarize("")).toEqual([]);
    expect(summarize("Just one sentence here.")).toHaveLength(1);
  });
});

describe("texttiling", () => {
  it("finds both topic boundaries within one sentence", () => {
    const { boundaries } = segmentTopics(TRANSCRIPT);
    expect(boundaries).toHaveLength(2);
    expect(Math.abs(boundaries[0]! - 5)).toBeLessThanOrEqual(1);
    expect(Math.abs(boundaries[1]! - 10)).toBeLessThanOrEqual(1);
  });
  it("groups sentences into segments covering everything", () => {
    const segs = topicSegments(TRANSCRIPT);
    expect(segs.flat()).toEqual(SENTENCES);
    expect(segs).toHaveLength(3);
  });
  it("returns no boundaries for a single-topic text", () => {
    expect(segmentTopics(SENTENCES.slice(0, 5).join(" ")).boundaries).toEqual([]);
    expect(segmentTopics("One.").boundaries).toEqual([]);
  });
});

describe("action items", () => {
  const items = detectItems(
    "We reviewed the numbers. I'll send the report by Friday. We need to book a room. " +
      "Can we ship by Friday? Who owns the migration? The weather was nice.",
  );
  it("flags commitments and deadlines", () => {
    const actions = items.filter((i) => i.kind === "action");
    expect(actions.map((a) => a.sentence)).toEqual([
      "I'll send the report by Friday.",
      "We need to book a room.",
    ]);
    expect(actions[0]!.due).toBe("by friday");
    expect(actions[1]!.due).toBeUndefined();
  });
  it("flags questions, including ones mentioning deadlines", () => {
    expect(items.filter((i) => i.kind === "question").map((q) => q.sentence)).toEqual([
      "Can we ship by Friday?",
      "Who owns the migration?",
    ]);
  });
  it("ignores plain statements", () => {
    expect(detectItems("The weather was nice.")).toEqual([]);
  });
});
