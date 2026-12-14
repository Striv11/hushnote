/** A token with its offset in the source string. */
export interface Token {
  text: string;
  /** Lowercased form. */
  lower: string;
  start: number;
  end: number;
}

const WORD = /[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;

/** Split text into word tokens, keeping inner apostrophes and hyphens ("don't", "on-device"). */
export function tokenize(text: string): Token[] {
  const out: Token[] = [];
  for (const m of text.matchAll(WORD)) {
    const raw = m[0];
    const start = m.index ?? 0;
    out.push({
      text: raw,
      lower: raw.toLowerCase().replace(/’/g, "'"),
      start,
      end: start + raw.length,
    });
  }
  return out;
}

const ABBREVIATIONS = new Set([
  "mr",
  "mrs",
  "ms",
  "dr",
  "prof",
  "vs",
  "etc",
  "e.g",
  "i.e",
  "st",
]);

/**
 * Split text into sentences. Whisper output is usually punctuated, but may not be,
 * so a text without terminators is returned as a single sentence.
 */
export function splitSentences(text: string): string[] {
  const sentences: string[] = [];
  let buf = "";
  const parts = text.split(/(?<=[.!?…])\s+/u);
  for (const part of parts) {
    buf = buf ? `${buf} ${part}` : part;
    const lastWord =
      buf
        .replace(/[.!?…]+$/u, "")
        .split(/\s+/)
        .pop()
        ?.toLowerCase() ?? "";
    if (/[.!?…]$/u.test(buf) && ABBREVIATIONS.has(lastWord)) continue;
    if (buf.trim()) sentences.push(buf.trim());
    buf = "";
  }
  if (buf.trim()) sentences.push(buf.trim());
  return sentences;
}
