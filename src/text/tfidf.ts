import { STOPWORDS } from "./stopwords";
import { tokenize } from "./tokenize";

/** Sparse term-weight vector. */
export type Vector = Map<string, number>;

/** Content words of a text: lowercased, no stopwords, no pure numbers. */
export function contentWords(text: string): string[] {
  return tokenize(text)
    .map((t) => t.lower)
    .filter((w) => !STOPWORDS.has(w) && !/^\d+$/.test(w) && w.length > 1);
}

/** Smoothed inverse document frequency: ln((1 + N) / (1 + df)) + 1, always positive. */
export function inverseDocumentFrequency(docs: string[][]): Map<string, number> {
  const df = new Map<string, number>();
  for (const doc of docs) for (const w of new Set(doc)) df.set(w, (df.get(w) ?? 0) + 1);
  const idf = new Map<string, number>();
  for (const [w, n] of df) idf.set(w, Math.log((1 + docs.length) / (1 + n)) + 1);
  return idf;
}

/** TF-IDF vectors (raw term count times smoothed idf), one per document. */
export function tfidfVectors(docs: string[][]): Vector[] {
  const idf = inverseDocumentFrequency(docs);
  return docs.map((doc) => {
    const v: Vector = new Map();
    for (const w of doc) v.set(w, (v.get(w) ?? 0) + 1);
    for (const [w, tf] of v) v.set(w, tf * (idf.get(w) ?? 0));
    return v;
  });
}

export function cosine(a: Vector, b: Vector): number {
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  let dot = 0;
  for (const [w, x] of small) dot += x * (large.get(w) ?? 0);
  if (dot === 0) return 0;
  const norm = (v: Vector) => Math.sqrt([...v.values()].reduce((s, x) => s + x * x, 0));
  return dot / (norm(a) * norm(b));
}

/** Top terms of a document set by summed tf-idf weight. */
export function topTerms(
  docs: string[][],
  limit = 10,
): { term: string; weight: number }[] {
  const total = new Map<string, number>();
  for (const v of tfidfVectors(docs))
    for (const [w, x] of v) total.set(w, (total.get(w) ?? 0) + x);
  return [...total]
    .map(([term, weight]) => ({ term, weight }))
    .sort((a, b) => b.weight - a.weight || a.term.localeCompare(b.term))
    .slice(0, limit);
}
