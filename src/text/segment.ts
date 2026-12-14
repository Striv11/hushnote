import { contentWords } from "./tfidf";
import { splitSentences } from "./tokenize";

export interface SegmentOptions {
  /** Sentences per comparison block. */
  block?: number;
  /** Boundary threshold: mean(depth) + cutoff * stddev(depth). */
  cutoff?: number;
}

export interface Segmentation {
  sentences: string[];
  /** Sentence indices at which a new topic starts (never 0). */
  boundaries: number[];
  /** Depth score for each gap; gap g lies between sentence g and g+1. */
  depths: number[];
}

function bagCosine(a: string[], b: string[]): number {
  const ca = new Map<string, number>();
  const cb = new Map<string, number>();
  for (const w of a) ca.set(w, (ca.get(w) ?? 0) + 1);
  for (const w of b) cb.set(w, (cb.get(w) ?? 0) + 1);
  let dot = 0;
  for (const [w, x] of ca) dot += x * (cb.get(w) ?? 0);
  if (dot === 0) return 0;
  const norm = (m: Map<string, number>) =>
    Math.sqrt([...m.values()].reduce((s, x) => s + x * x, 0));
  return dot / (norm(ca) * norm(cb));
}

/**
 * TextTiling (Hearst 1997) on sentences: lexical cohesion between the blocks before and
 * after each gap, depth scores from the surrounding similarity peaks, and boundaries at
 * gaps whose depth exceeds mean + cutoff * stddev.
 */
export function segmentTopics(text: string, opts: SegmentOptions = {}): Segmentation {
  const { block = 3, cutoff = 0.5 } = opts;
  const sentences = splitSentences(text);
  const words = sentences.map(contentWords);
  const gaps = sentences.length - 1;
  if (gaps < 1) return { sentences, boundaries: [], depths: [] };

  const sims: number[] = [];
  for (let g = 0; g < gaps; g++) {
    const left = words.slice(Math.max(0, g + 1 - block), g + 1).flat();
    const right = words.slice(g + 1, g + 1 + block).flat();
    sims.push(bagCosine(left, right));
  }

  const depths = sims.map((s, g) => {
    let l = g;
    while (l > 0 && sims[l - 1]! >= sims[l]!) l--;
    let r = g;
    while (r < gaps - 1 && sims[r + 1]! >= sims[r]!) r++;
    return sims[l]! - s + (sims[r]! - s);
  });

  const mean = depths.reduce((s, d) => s + d, 0) / gaps;
  const sd = Math.sqrt(depths.reduce((s, d) => s + (d - mean) ** 2, 0) / gaps);
  const threshold = mean + cutoff * sd;
  const boundaries: number[] = [];
  for (let g = 0; g < gaps; g++) {
    if (depths[g]! <= threshold || depths[g]! <= 0) continue;
    // Keep only local maxima so a plateau yields one boundary, and keep topics >= 2 sentences.
    const isPeak =
      (depths[g - 1] ?? -1) < depths[g]! && (depths[g + 1] ?? -1) <= depths[g]!;
    const last = boundaries[boundaries.length - 1] ?? 0;
    if (isPeak && g + 1 - last >= 2) boundaries.push(g + 1);
  }
  return { sentences, boundaries, depths };
}

/** Group sentences into topic segments. */
export function topicSegments(text: string, opts: SegmentOptions = {}): string[][] {
  const { sentences, boundaries } = segmentTopics(text, opts);
  const cuts = [0, ...boundaries, sentences.length];
  return cuts.slice(0, -1).map((start, i) => sentences.slice(start, cuts[i + 1]));
}
