import { cosine, contentWords, tfidfVectors } from "./tfidf";
import { splitSentences } from "./tokenize";

export interface RankedSentence {
  index: number;
  sentence: string;
  /** TextRank centrality, normalised so the scores of all sentences sum to 1. */
  score: number;
}

export interface SummaryOptions {
  /** Number of sentences to keep. */
  count?: number;
  damping?: number;
  iterations?: number;
}

/** TextRank (Mihalcea & Tarau 2004): PageRank over a sentence-similarity graph. */
export function rankSentences(
  sentences: string[],
  opts: SummaryOptions = {},
): RankedSentence[] {
  const { damping = 0.85, iterations = 50 } = opts;
  const n = sentences.length;
  if (n === 0) return [];
  const vectors = tfidfVectors(sentences.map(contentWords));
  const sim: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      sim[i]![j] = sim[j]![i] = cosine(vectors[i]!, vectors[j]!);
  const outSum = sim.map((row) => row.reduce((s, x) => s + x, 0));

  let score = new Array<number>(n).fill(1 / n);
  for (let it = 0; it < iterations; it++) {
    const next = new Array<number>(n).fill((1 - damping) / n);
    let dangling = 0;
    for (let j = 0; j < n; j++) {
      if (outSum[j] === 0) dangling += score[j]!;
      else
        for (let i = 0; i < n; i++)
          next[i]! += (damping * score[j]! * sim[j]![i]!) / outSum[j]!;
    }
    // Isolated sentences spread their mass uniformly so the total stays 1.
    for (let i = 0; i < n; i++) next[i]! += (damping * dangling) / n;
    score = next;
  }
  return sentences.map((sentence, index) => ({ index, sentence, score: score[index]! }));
}

/** Extractive summary: the `count` most central sentences, in original order. */
export function summarize(text: string, opts: SummaryOptions = {}): RankedSentence[] {
  const { count = 3 } = opts;
  const ranked = rankSentences(splitSentences(text), opts);
  return [...ranked]
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, count)
    .sort((a, b) => a.index - b.index);
}
