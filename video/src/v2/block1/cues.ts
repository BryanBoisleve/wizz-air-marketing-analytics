// Block 1 V2: every frame cue, derived from cue(1, estimated seconds). No hard-coded seconds.
import {spring} from 'remotion';
import {blockFrames, cue} from '../../timing';
import {FPS, SPRING} from '../../tokens';

const T = (s: number) => cue(1, s);

export const F = {
  end: blockFrames(1),
  // Scene A: "Summer 2022."
  summer: T(0) - 4,
  slam: T(0) + 10,
  zoom: T(1.2) - 24, // the type grows into the background, camera pushes to the board
  // Scene B: departures board
  boardIn: T(1.2) - 18,
  flip0: T(1.45),
  flipEvery: 8,
  queue: T(2.6),
  refund: T(4.0),
  collapse: T(5.5) - 8, // board folds edge-on and becomes a line
  edge: T(5.5) + 10,
  // Scene C: growth, then reputation
  morph: T(5.5) + 10,
  growthLabel: T(6.6),
  covid: T(7.5),
  brk: T(8.1), // "but the restart"
  repLabel: T(9.6),
  panFrom: T(11.0) - 16,
  panTo: T(11.0) + 16,
  // Scene D: three questions
  ceo: T(11.0) + 10,
  three: T(13.0),
  q: [T(14.0), T(17.0), T(19.8)],
  // Scene E: what passengers wrote
  revIn: T(22.0) - 14,
  fly: T(22.0),
  caption: T(22.5),
};

/** Spring progress 0 -> 1 starting at `at`. */
export const sp = (frame: number, at: number, preset: keyof typeof SPRING = 'soft'): number =>
  spring({frame: frame - at, fps: FPS, config: SPRING[preset]});

/** Token colour with an alpha channel (0..1), e.g. alpha(C.cream, 0.2). */
export const alpha = (c: string, a: number): string =>
  c + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0');

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
