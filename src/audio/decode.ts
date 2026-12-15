import { TARGET_RATE, toWhisperInput } from "./resample";

/** Decode an audio/video file in the browser to 16 kHz mono Float32 samples. */
export async function decodeFile(file: Blob): Promise<Float32Array> {
  const bytes = await file.arrayBuffer();
  const ctx = new AudioContext();
  try {
    const buf = await ctx.decodeAudioData(bytes);
    const channels = Array.from({ length: buf.numberOfChannels }, (_, i) =>
      buf.getChannelData(i),
    );
    return toWhisperInput(channels, buf.sampleRate);
  } finally {
    void ctx.close();
  }
}

export { TARGET_RATE };
