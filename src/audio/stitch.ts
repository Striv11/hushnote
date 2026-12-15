export interface Word {
  text: string;
  /** Seconds from the start of the whole recording. */
  start: number;
  end: number;
}

const norm = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}']+/gu, "");

/**
 * Append the words of the next chunk, dropping those duplicated by the overlap. We find the
 * longest suffix of `prev` that equals a prefix of `next` (normalised), and also drop any
 * next-words that start before the previous chunk's last kept word ended (timestamp check)
 * when no textual match is found.
 */
export function stitch(prev: Word[], next: Word[]): Word[] {
  if (prev.length === 0) return next.slice();
  const max = Math.min(prev.length, next.length, 40);
  for (let n = max; n >= 1; n--) {
    let ok = true;
    for (let i = 0; i < n; i++) {
      const a = norm(prev[prev.length - n + i]!.text);
      const b = norm(next[i]!.text);
      if (a === "" || a !== b) {
        ok = false;
        break;
      }
    }
    if (ok) return [...prev, ...next.slice(n)];
  }
  const lastEnd = prev[prev.length - 1]!.end;
  return [...prev, ...next.filter((w) => w.start >= lastEnd)];
}

export function stitchAll(chunks: Word[][]): Word[] {
  return chunks.reduce<Word[]>((acc, c) => stitch(acc, c), []);
}

export function wordsToText(words: Word[]): string {
  return words.map((w) => w.text.trim()).join(" ");
}
