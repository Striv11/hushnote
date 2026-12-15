export const TARGET_RATE = 16000;

/** Average all channels into one mono signal. */
export function toMono(channels: Float32Array[]): Float32Array {
  const first = channels[0];
  if (!first) return new Float32Array(0);
  if (channels.length === 1) return first;
  const out = new Float32Array(first.length);
  for (const ch of channels) for (let i = 0; i < out.length; i++) out[i]! += ch[i] ?? 0;
  for (let i = 0; i < out.length; i++) out[i]! /= channels.length;
  return out;
}

/**
 * Resample with a windowed-sinc low-pass (Hann window), which avoids aliasing when
 * downsampling. Cutoff is the lower of the two Nyquist frequencies.
 */
export function resample(
  input: Float32Array,
  from: number,
  to: number = TARGET_RATE,
): Float32Array {
  if (from <= 0 || to <= 0) throw new RangeError("sample rates must be positive");
  if (from === to) return input.slice();
  const outLen = Math.floor((input.length * to) / from);
  const out = new Float32Array(outLen);
  const ratio = from / to;
  const cutoff = Math.min(1, to / from); // normalised to input Nyquist
  const half = 16; // taps on each side, in units of the (stretched) kernel
  const support = half / cutoff;
  for (let n = 0; n < outLen; n++) {
    const center = n * ratio;
    const lo = Math.max(0, Math.ceil(center - support));
    const hi = Math.min(input.length - 1, Math.floor(center + support));
    let acc = 0;
    let norm = 0;
    for (let i = lo; i <= hi; i++) {
      const x = i - center;
      const arg = Math.PI * x * cutoff;
      const sinc = x === 0 ? 1 : Math.sin(arg) / arg;
      const w = 0.5 * (1 + Math.cos((Math.PI * x) / support));
      const k = sinc * w;
      acc += input[i]! * k;
      norm += k;
    }
    out[n] = norm === 0 ? 0 : acc / norm;
  }
  return out;
}

/** Convert any decoded audio to 16 kHz mono. */
export function toWhisperInput(
  channels: Float32Array[],
  sampleRate: number,
): Float32Array {
  return resample(toMono(channels), sampleRate, TARGET_RATE);
}
