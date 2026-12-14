import { STOPWORDS } from "./stopwords";
import { splitSentences, tokenize } from "./tokenize";

export interface Keyphrase {
  phrase: string;
  score: number;
  /** How many times the phrase occurs in the text. */
  count: number;
}

export interface RakeOptions {
  /** Maximum number of keyphrases to return. */
  limit?: number;
  /** Maximum words in a candidate phrase. */
  maxWords?: number;
}

function isNoise(word: string): boolean {
  return STOPWORDS.has(word) || /^\d+$/.test(word) || word.length < 2;
}

/**
 * RAKE (Rapid Automatic Keyword Extraction, Rose et al. 2010).
 * Candidate phrases are runs of non-stopwords inside a sentence (a punctuation mark also
 * ends a run). Each word scores deg(w)/freq(w); a phrase scores the sum of its words.
 */
export function rake(text: string, opts: RakeOptions = {}): Keyphrase[] {
  const { limit = 10, maxWords = 4 } = opts;
  const candidates: string[][] = [];

  for (const sentence of splitSentences(text)) {
    // Split on punctuation first so phrases never span commas, colons, etc.
    for (const clause of sentence.split(/[,;:()"“”—–]|\s-\s|\.\.\./u)) {
      let run: string[] = [];
      const flush = () => {
        if (run.length > 0 && run.length <= maxWords) candidates.push(run);
        run = [];
      };
      for (const tok of tokenize(clause)) {
        if (isNoise(tok.lower)) flush();
        else run.push(tok.lower);
      }
      flush();
    }
  }

  const freq = new Map<string, number>();
  const degree = new Map<string, number>();
  for (const phrase of candidates) {
    for (const w of phrase) {
      freq.set(w, (freq.get(w) ?? 0) + 1);
      degree.set(w, (degree.get(w) ?? 0) + phrase.length);
    }
  }

  const phrases = new Map<string, { score: number; count: number }>();
  for (const words of candidates) {
    const key = words.join(" ");
    const seen = phrases.get(key);
    if (seen) {
      seen.count++;
      continue;
    }
    let score = 0;
    for (const w of words) score += (degree.get(w) ?? 0) / (freq.get(w) ?? 1);
    phrases.set(key, { score, count: 1 });
  }

  return [...phrases.entries()]
    .map(([phrase, v]) => ({ phrase, score: v.score, count: v.count }))
    .sort(
      (a, b) =>
        b.score - a.score || b.count - a.count || a.phrase.localeCompare(b.phrase),
    )
    .slice(0, limit);
}
