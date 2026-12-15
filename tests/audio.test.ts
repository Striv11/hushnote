import { describe, expect, it } from "vitest";
import { planChunks } from "../src/audio/chunk";
import { resample, toMono, toWhisperInput } from "../src/audio/resample";
import { stitch, stitchAll, wordsToText, type Word } from "../src/audio/stitch";
import { detectSpeech, speechRatio } from "../src/audio/vad";

function tone(freq: number, rate: number, sec: number, amp = 0.5): Float32Array {
  const out = new Float32Array(Math.round(rate * sec));
  for (let i = 0; i < out.length; i++)
    out[i] = amp * Math.sin((2 * Math.PI * freq * i) / rate);
  return out;
}

/** Estimate frequency from positive-going zero crossings. */
function estimateFreq(x: Float32Array, rate: number): number {
  let crossings = 0;
  for (let i = 1; i < x.length; i++) if (x[i - 1]! < 0 && x[i]! >= 0) crossings++;
  return (crossings * rate) / x.length;
}

describe("resample", () => {
  it("preserves a 440 Hz tone when downsampling 48 kHz to 16 kHz", () => {
    const out = resample(tone(440, 48000, 1), 48000, 16000);
    expect(out.length).toBe(16000);
    expect(estimateFreq(out.subarray(200, out.length - 200), 16000)).toBeCloseTo(440, -1);
  });

  it("preserves a 440 Hz tone when upsampling 8 kHz", () => {
    const out = resample(tone(440, 8000, 1), 8000, 16000);
    expect(out.length).toBe(16000);
    expect(Math.abs(estimateFreq(out.subarray(200, 15800), 16000) - 440)).toBeLessThan(
      10,
    );
  });

  it("keeps amplitude and attenuates content above the new Nyquist", () => {
    const low = resample(tone(440, 48000, 1), 48000);
    const peak = Math.max(...low.subarray(500, 15500));
    expect(peak).toBeGreaterThan(0.45);
    expect(peak).toBeLessThan(0.55);
    const high = resample(tone(12000, 48000, 1), 48000);
    expect(Math.max(...high.subarray(500, 15500).map(Math.abs))).toBeLessThan(0.05);
  });

  it("returns a copy at equal rates and rejects bad rates", () => {
    const a = tone(100, 16000, 0.1);
    const b = resample(a, 16000);
    expect(b).not.toBe(a);
    expect(Array.from(b)).toEqual(Array.from(a));
    expect(() => resample(a, 0)).toThrow(RangeError);
  });

  it("downmixes channels by averaging", () => {
    const mono = toMono([Float32Array.of(1, 0.5), Float32Array.of(-1, 0.5)]);
    expect(Array.from(mono)).toEqual([0, 0.5]);
    expect(toMono([]).length).toBe(0);
    expect(toWhisperInput([tone(440, 32000, 0.5)], 32000).length).toBe(8000);
  });
});

describe("vad", () => {
  const rate = 16000;
  function signal(): Float32Array {
    // 1 s quiet noise, 1 s tone, 1 s quiet, 0.5 s tone
    const out = new Float32Array(rate * 3.5);
    for (let i = 0; i < out.length; i++) out[i] = 0.002 * Math.sin(i * 12.9898);
    out.set(tone(300, rate, 1), rate);
    out.set(tone(300, rate, 0.5), rate * 3);
    return out;
  }

  it("finds the two speech regions", () => {
    const spans = detectSpeech(signal());
    expect(spans).toHaveLength(2);
    expect(Math.abs(spans[0]!.start - rate)).toBeLessThan(rate * 0.06);
    expect(Math.abs(spans[0]!.end - 2 * rate)).toBeLessThan(rate * 0.06);
    expect(Math.abs(spans[1]!.start - 3 * rate)).toBeLessThan(rate * 0.06);
  });

  it("returns nothing for silence and empty input", () => {
    expect(detectSpeech(new Float32Array(rate))).toEqual([]);
    expect(detectSpeech(new Float32Array(0))).toEqual([]);
  });

  it("bridges short gaps and drops blips", () => {
    const x = new Float32Array(rate * 2);
    x.set(tone(300, rate, 0.5), 0);
    x.set(tone(300, rate, 0.5), Math.round(rate * 0.7)); // 200 ms gap
    x.set(tone(300, rate, 0.03), rate * 1.8); // 30 ms blip
    const spans = detectSpeech(x);
    expect(spans).toHaveLength(1);
    expect(speechRatio(x, spans)).toBeGreaterThan(0.5);
    expect(speechRatio(new Float32Array(0), [])).toBe(0);
  });
});

describe("planChunks", () => {
  const rate = 16000;
  it("covers every sample with 30 s windows and 5 s overlap", () => {
    const total = rate * 100;
    const chunks = planChunks(total);
    expect(chunks[0]).toEqual({ index: 0, start: 0, end: rate * 30 });
    expect(chunks[1]!.start).toBe(rate * 25);
    expect(chunks.at(-1)!.end).toBe(total);
    for (let i = 1; i < chunks.length; i++) {
      expect(chunks[i]!.start).toBeLessThan(chunks[i - 1]!.end);
      expect(chunks[i - 1]!.end - chunks[i]!.start).toBe(rate * 5);
    }
    const covered = new Uint8Array(total);
    for (const c of chunks) {
      expect(c.end - c.start).toBeLessThanOrEqual(rate * 30);
      covered.fill(1, c.start, c.end);
    }
    expect(covered.every((v) => v === 1)).toBe(true);
  });

  it("handles short, exact and empty inputs", () => {
    expect(planChunks(rate * 10)).toHaveLength(1);
    expect(planChunks(rate * 30)).toHaveLength(1);
    expect(planChunks(0)).toEqual([]);
    expect(planChunks(rate * 30 + 1)).toHaveLength(2);
    expect(() => planChunks(100, { windowSec: 5, overlapSec: 5 })).toThrow(RangeError);
  });
});

describe("stitch", () => {
  const w = (text: string, start: number): Word => ({ text, start, end: start + 0.4 });
  const words = (s: string, t0: number) => s.split(" ").map((t, i) => w(t, t0 + i * 0.5));

  it("removes duplicated overlap words", () => {
    const a = words("we should ship the beta next week", 0);
    const b = words("Next week and then review the metrics", 2.5);
    expect(wordsToText(stitch(a, b))).toBe(
      "we should ship the beta next week and then review the metrics",
    );
  });

  it("ignores case and punctuation when matching", () => {
    const a = words("so the plan is ready,", 0);
    const b = words("Plan is ready. Let's go", 1);
    expect(wordsToText(stitch(a, b))).toBe("so the plan is ready, Let's go");
  });

  it("falls back to timestamps when text does not match", () => {
    const a = [w("alpha", 0), w("beta", 1)];
    const b = [w("gamma", 1.1), w("delta", 1.2), w("epsilon", 2)];
    expect(stitch(a, b).map((x) => x.text)).toEqual(["alpha", "beta", "epsilon"]);
  });

  it("handles empty sides and many chunks", () => {
    expect(stitch([], words("a b", 0))).toHaveLength(2);
    expect(stitch(words("a b", 0), [])).toHaveLength(2);
    const out = stitchAll([
      words("one two three", 0),
      words("two three four", 0.5),
      words("three four five", 1),
    ]);
    expect(wordsToText(out)).toBe("one two three four five");
  });
});
