// Single source of truth for durations. Scenes never hard-code seconds:
// they express cues as "estimated seconds into the spoken block" and this file
// maps them onto the real voice file. The mapping is piecewise linear between
// anchors: the start of every sentence (estimated start -> real start measured
// from the ElevenLabs word timestamps), so animations stay glued to the voice.
import timing from '../timing.json';

export type BlockTiming = {
  id: number;
  name: string;
  speaker: string;
  estSec: number; // estimated spoken length (script at 140 words per minute)
  audioSec: number | null; // real length of the voice file, once generated
  audio: string | null; // file name under public/audio/
  estStarts?: number[]; // estimated start of each sentence (seconds)
  starts?: number[]; // real start of each sentence (seconds)
  anchors?: [number, number][]; // dense [estimated, real] seconds pairs (key phrases); preferred over estStarts/starts
};

export const FPS_T: number = timing.fps;
export const GAP_SEC: number = timing.gapSec; // silence after each block
export const LEAD_SEC = 0.2; // speech starts this long after the block starts
export const blocks = timing.blocks as BlockTiming[];

const get = (id: number): BlockTiming => {
  const b = blocks.find((x) => x.id === id);
  if (!b) throw new Error(`Unknown block ${id}`);
  return b;
};

/** Spoken duration in seconds (real if known, else estimated). */
export const spokenSec = (id: number): number => get(id).audioSec ?? get(id).estSec;

/** Scale between real and estimated length: 1 while voices are still estimates. */
export const scaleOf = (id: number): number => spokenSec(id) / get(id).estSec;

/** Total frames of a block, including the lead-in and the closing gap. */
export const blockFrames = (id: number): number => Math.round((LEAD_SEC + spokenSec(id) + GAP_SEC) * FPS_T);

/** Real seconds into the speech for an estimated time, using the sentence anchors. */
export const realSec = (id: number, estSec: number): number => {
  const b = get(id);
  let est: number[];
  let real: number[];
  if (b.audioSec != null && b.anchors && b.anchors.length > 1) {
    est = b.anchors.map((a) => a[0]);
    real = b.anchors.map((a) => a[1]);
  } else if (b.audioSec != null && b.estStarts && b.starts && b.estStarts.length === b.starts.length) {
    est = [...b.estStarts, b.estSec];
    real = [...b.starts, b.audioSec];
  } else {
    return estSec * scaleOf(id);
  }
  if (estSec <= est[0]) return real[0] + (estSec - est[0]);
  for (let i = 0; i < est.length - 1; i++) {
    if (estSec <= est[i + 1]) {
      const t = (estSec - est[i]) / (est[i + 1] - est[i]);
      return real[i] + t * (real[i + 1] - real[i]);
    }
  }
  return real[real.length - 1] + (estSec - est[est.length - 1]);
};

/** Frame (inside the block) at which speech reaches `estSec` of the estimated script. */
export const cue = (id: number, estSec: number): number => Math.round((LEAD_SEC + realSec(id, estSec)) * FPS_T);

/** Start and end frame of each sentence, for subtitles. Uses real starts when known. */
export const sentenceWindows = (id: number, lengths: number[]): {from: number; to: number}[] => {
  const b = get(id);
  const spoken = spokenSec(id);
  let starts: number[];
  if (b.starts && b.starts.length === lengths.length) {
    starts = b.starts;
  } else {
    const total = lengths.reduce((n, l) => n + l, 0);
    let acc = 0;
    starts = lengths.map((l) => {
      const s = (acc / total) * spoken;
      acc += l;
      return s;
    });
  }
  return starts.map((s, i) => {
    const e = i + 1 < starts.length ? starts[i + 1] : spoken;
    return {from: Math.round((LEAD_SEC + s) * FPS_T), to: Math.round((LEAD_SEC + e) * FPS_T)};
  });
};

export const totalFrames = (): number => blocks.reduce((n, b) => n + blockFrames(b.id), 0);

export const blockStart = (id: number): number =>
  blocks.filter((b) => b.id < id).reduce((n, b) => n + blockFrames(b.id), 0);
