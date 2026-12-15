export interface Span {
  /** Start sample (inclusive). */
  start: number;
  /** End sample (exclusive). */
  end: number;
}

export interface VadOptions {
  sampleRate?: number;
  frameMs?: number;
  /** A frame is speech if its RMS exceeds `max(minRms, noiseFloor * factor)`. */
  factor?: number;
  minRms?: number;
  /** Gaps shorter than this are bridged. */
  minSilenceMs?: number;
  /** Speech spans shorter than this are dropped. */
  minSpeechMs?: number;
}

/** Energy-based voice activity detection with an adaptive noise floor (10th percentile of frame RMS). */
export function detectSpeech(samples: Float32Array, opts: VadOptions = {}): Span[] {
  const { sampleRate = 16000, frameMs = 30, factor = 3, minRms = 0.005 } = opts;
  const { minSilenceMs = 300, minSpeechMs = 100 } = opts;
  const frame = Math.max(1, Math.round((sampleRate * frameMs) / 1000));
  const count = Math.ceil(samples.length / frame);
  if (count === 0) return [];
  const rms = new Float64Array(count);
  for (let f = 0; f < count; f++) {
    const s = f * frame;
    const e = Math.min(samples.length, s + frame);
    let sum = 0;
    for (let i = s; i < e; i++) sum += samples[i]! * samples[i]!;
    rms[f] = Math.sqrt(sum / (e - s));
  }
  const sorted = Array.from(rms).sort((a, b) => a - b);
  const floor = sorted[Math.floor(count * 0.1)] ?? 0;
  const threshold = Math.max(minRms, floor * factor);

  const spans: Span[] = [];
  let cur: Span | null = null;
  for (let f = 0; f < count; f++) {
    if (rms[f]! > threshold) {
      const s = f * frame;
      const e = Math.min(samples.length, s + frame);
      if (cur) cur.end = e;
      else cur = { start: s, end: e };
    } else if (cur) {
      spans.push(cur);
      cur = null;
    }
  }
  if (cur) spans.push(cur);

  const maxGap = (minSilenceMs * sampleRate) / 1000;
  const merged: Span[] = [];
  for (const s of spans) {
    const last = merged[merged.length - 1];
    if (last && s.start - last.end <= maxGap) last.end = s.end;
    else merged.push({ ...s });
  }
  const minLen = (minSpeechMs * sampleRate) / 1000;
  return merged.filter((s) => s.end - s.start >= minLen);
}

/** Fraction of the signal covered by speech spans. */
export function speechRatio(samples: Float32Array, spans: Span[]): number {
  if (samples.length === 0) return 0;
  return spans.reduce((n, s) => n + (s.end - s.start), 0) / samples.length;
}
