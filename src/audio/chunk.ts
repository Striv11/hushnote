export interface Chunk {
  index: number;
  /** Start sample (inclusive). */
  start: number;
  /** End sample (exclusive). */
  end: number;
}

export interface ChunkOptions {
  sampleRate?: number;
  windowSec?: number;
  overlapSec?: number;
}

/**
 * Split `total` samples into fixed windows that overlap, so words cut at a boundary appear
 * whole in at least one window. Windows cover [0, total) with no gaps; the last may be short.
 */
export function planChunks(total: number, opts: ChunkOptions = {}): Chunk[] {
  const { sampleRate = 16000, windowSec = 30, overlapSec = 5 } = opts;
  if (overlapSec >= windowSec)
    throw new RangeError("overlap must be smaller than the window");
  const win = Math.round(windowSec * sampleRate);
  const stride = win - Math.round(overlapSec * sampleRate);
  const chunks: Chunk[] = [];
  for (let start = 0; start < total; start += stride) {
    const end = Math.min(total, start + win);
    chunks.push({ index: chunks.length, start, end });
    if (end === total) break;
  }
  return chunks;
}

export function sliceChunk(samples: Float32Array, c: Chunk): Float32Array {
  return samples.subarray(c.start, c.end);
}
