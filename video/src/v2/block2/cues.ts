// Block 2 V2: every cue (frames) and the shared geometry (camera, dots, cards).
// Cues are "estimated seconds into the spoken block" mapped with cue().
import {Easing, interpolate} from 'remotion';
import {C, EASE, H, W} from '../../tokens';
import {cue} from '../../timing';
import {CL, CamKey, prog} from '../shared';

const B = 2;
const c = (s: number): number => cue(B, s);

export const T = {
  // station 1: data
  n13: c(2.9),
  push0: c(4.0),
  push1: c(4.6),
  n18: c(4.4),
  n14: c(6.8),
  // camera to station 2
  pan2a: c(8.8),
  pan2b: c(9.1),
  pan2c: c(9.9),
  wizz: c(9.7),
  lowcost: c(11.7),
  network: c(13.1),
  volotea: c(15.3),
  // camera to station 3
  pan3a: c(19.5),
  pan3b: c(19.75),
  pan3c: c(20.4),
  sweep: c(20.6),
  winOpen: c(21.5),
  zoomA: c(21.9),
  text: c(21.8),
  zoomB: c(22.6),
  dive0: c(23.0),
  dive1: c(23.6),
  iris0: c(23.35),
  iris1: c(23.9),
  // station 4: methods. Cards enter in the row on "we used three methods", then each card owns the
  // screen for its whole phrase. Hand-off: collapse (COLLAPSE f), rest (REST f), expand (EXPAND f), no overlap.
  methods: c(23.6),
  fly: [c(23.6), c(23.8), c(24.0)],
  up: [0, 0, 0] as number[],
  down: [0, 0, 0] as number[],
  title: [c(24.45), c(25.95), c(29.4)], // each method is named
  fill: c(32.3),
  n84: c(34.3),
};

export const EXPAND = 30;
export const COLLAPSE = 26;
export const REST = 12;
// card A: "A positioning map" (21.8 s); B: "A topic model" (25.0 s); C: "And an AI sentiment model" (29.0 s)
T.up[0] = c(24.5);
T.down[0] = c(25.5); // about 24.3 s: the rest sits on the phrase boundary
T.up[1] = Math.max(c(26.3), T.down[0] + COLLAPSE + REST);
T.down[1] = c(28.6); // about 28.1 s
T.up[2] = Math.max(c(29.75), T.down[1] + COLLAPSE + REST);
T.down[2] = c(34.85); // about 35.1 s: back to the row, then a calm hold to the end

// ------------------------------------------------------------------ camera (world coordinates)

export const S1 = {x: 960, y: 540};
export const S2 = {x: 3600, y: 1300};
export const S3 = {x: 1500, y: 3000};

// Timeline geometry (station 3).
export const TL = {x0: 700, x1: 2300, y: 3000, y0: 2009, y1: 2023.5};
export const yearX = (y: number): number => TL.x0 + ((y - TL.y0) / (TL.y1 - TL.y0)) * (TL.x1 - TL.x0);
export const WIN_FROM = yearX(2021.5); // July 2021
export const WIN_TO = yearX(2023 + 2 / 12); // March 2023 (crawl)
export const WIN_H = 90;
const WIN_C = (WIN_FROM + WIN_TO) / 2;

export const CAM: CamKey[] = [
  {at: 0, x: S1.x, y: S1.y, s: 1},
  {at: T.pan2a, x: S1.x, y: S1.y, s: 1},
  {at: T.pan2b, x: S1.x - 60, y: S1.y - 20, s: 0.96}, // anticipation
  {at: T.pan2c, x: S2.x, y: S2.y, s: 1},
  {at: T.pan3a, x: S2.x, y: S2.y, s: 1.025},
  {at: T.pan3b, x: S2.x + 60, y: S2.y - 30, s: 1.04}, // anticipation
  {at: T.pan3c, x: S3.x, y: S3.y, s: 1},
  {at: T.zoomA, x: S3.x + 20, y: S3.y, s: 1.02},
  {at: T.zoomB, x: WIN_C, y: TL.y - 40, s: 2.2},
  {at: T.dive0, x: WIN_C, y: TL.y - 30, s: 2.3},
  {at: T.dive1, x: WIN_C, y: TL.y, s: 40},
];

/** Same interpolation as <Camera>, so overlay elements can follow world points. */
export const camAt = (frame: number): {x: number; y: number; s: number} => {
  const at = CAM.map((k) => k.at);
  const v = (f: (k: CamKey) => number): number => interpolate(frame, at, CAM.map(f), {...CL, easing: EASE.inOut});
  return {x: v((k) => k.x), y: v((k) => k.y), s: v((k) => k.s)};
};

export const project = (frame: number, wx: number, wy: number): {x: number; y: number; s: number} => {
  const k = camAt(frame);
  return {x: W / 2 + (wx - k.x) * k.s, y: H / 2 + (wy - k.y) * k.s, s: k.s};
};

// ------------------------------------------------------------------ the 13 airlines

export type Group = 'focal' | 'low_cost' | 'network';
export type Air = {name: string; g: Group; px: number; py: number; ring: 0 | 1 | 2; idx: number};

// Positioning map: outputs/positioning/pca_scores.csv, period "all", method "pca_relative".
export const AIRLINES: Air[] = [
  {name: 'Wizz Air', g: 'focal', px: -3.2004, py: 0.1151, ring: 0, idx: 0},
  {name: 'Ryanair', g: 'low_cost', px: -0.9166, py: 0.6618, ring: 1, idx: 0},
  {name: 'easyJet', g: 'low_cost', px: 0.7623, py: 0.6202, ring: 1, idx: 1},
  {name: 'Jet2', g: 'low_cost', px: 3.6814, py: 0.0391, ring: 1, idx: 2},
  {name: 'Norwegian', g: 'low_cost', px: 1.2129, py: 0.415, ring: 1, idx: 3},
  {name: 'Volotea', g: 'low_cost', px: 1.6276, py: -0.3476, ring: 1, idx: 4},
  {name: 'Vueling', g: 'low_cost', px: -3.5783, py: -0.1338, ring: 1, idx: 5},
  {name: 'Air France', g: 'network', px: 0.4611, py: -0.1835, ring: 2, idx: 0},
  {name: 'Austrian Airlines', g: 'network', px: -0.0005, py: -0.1966, ring: 2, idx: 1},
  {name: 'British Airways', g: 'network', px: 0.0739, py: -0.5248, ring: 2, idx: 2},
  {name: 'LOT Polish Airlines', g: 'network', px: -0.4697, py: -0.4476, ring: 2, idx: 3},
  {name: 'Lufthansa', g: 'network', px: 1.1174, py: -0.0838, ring: 2, idx: 4},
  {name: 'Turkish Airlines', g: 'network', px: -0.7711, py: 0.0665, ring: 2, idx: 5},
];
export const VOLOTEA = 5; // index in AIRLINES
export const GROUP_COLOR: Record<Group, string> = {focal: C.accent, low_cost: C.blue, network: C.grey};

export const R1 = 200;
export const R2 = 360;
export const ringPos = (ring: 0 | 1 | 2, idx: number): {x: number; y: number} => {
  if (ring === 0) return {x: S2.x, y: S2.y};
  const r = ring === 1 ? R1 : R2;
  const a = (((ring === 1 ? -90 : -60) + 60 * idx) * Math.PI) / 180;
  return {x: S2.x + r * Math.cos(a), y: S2.y + r * Math.sin(a)};
};
export const SLOT = ringPos(1, 4); // Volotea slot (150 degrees)
export const GHOST = {x: 3250, y: 1620}; // where Eurowings ends up (dashed ring)

/** Volotea and the Eurowings ring exchange places along two opposite arcs. */
export const swapT = (frame: number): number => prog(frame, T.volotea + 2, T.volotea + 22, EASE.inOut);
export const arc = (a: {x: number; y: number}, b: {x: number; y: number}, t: number, bulge: number): {x: number; y: number} => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const k = Math.sin(Math.PI * t) * bulge;
  return {x: a.x + dx * t + (-dy / len) * k, y: a.y + dy * t + (dx / len) * k};
};

export const popAt = (a: Air): number => {
  if (a.g === 'focal') return T.wizz + 4;
  if (a.name === 'Volotea') return T.volotea - 6;
  return (a.g === 'low_cost' ? T.lowcost : T.network) + a.idx * 4;
};

/** World position of a constellation dot at a frame (Volotea flies in from the ghost spot). */
export const worldOf = (a: Air, frame: number): {x: number; y: number} => {
  if (a.name === 'Volotea') return arc(GHOST, SLOT, swapT(frame), 70);
  return ringPos(a.ring, a.idx);
};

// HUD badge: the 13 dots park in a row (top right) between stations 3 and 4.
export const BADGE_Y = 124;
export const badgePos = (j: number): {x: number; y: number} => ({x: W - 128 - (12 - j) * 30, y: BADGE_Y});
export const BADGE_R = 10;

// ------------------------------------------------------------------ method cards

export const CARD_W = 500;
export const CARD_H = 620;
export const CARD_GAP = 60;
export const CARD_X0 = (W - 3 * CARD_W - 2 * CARD_GAP) / 2;
export const CARD_Y0 = 260;
export const K_MAX = 1.55;

/** Expansion progress of card i (0 = in the row, 1 = full screen) */
const EASE_EXPAND = Easing.bezier(0.45, 0, 0.15, 1);
const EASE_COLLAPSE = Easing.bezier(0.5, 0, 0.3, 1);
export const expandOf = (i: number, frame: number): number => {
  const up = prog(frame, T.up[i], T.up[i] + EXPAND, EASE_EXPAND);
  const down = prog(frame, T.down[i], T.down[i] + COLLAPSE, EASE_COLLAPSE);
  return up - down;
};

export type CardGeom = {x: number; y: number; w: number; h: number; k: number; radius: number};
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const geomOf = (i: number, e: number): CardGeom => {
  const sx = CARD_X0 + i * (CARD_W + CARD_GAP);
  return {x: lerp(sx, 0, e), y: lerp(CARD_Y0, 0, e), w: lerp(CARD_W, W, e), h: lerp(CARD_H, H, e), k: lerp(1, K_MAX, e), radius: lerp(26, 0, Math.max(0, e))};
};
/** Screen point of a point (lx, ly) of the card's 500x620 content box. */
export const cardToScreen = (g: CardGeom, lx: number, ly: number): {x: number; y: number} => ({
  x: g.x + g.w / 2 + (lx - CARD_W / 2) * g.k,
  y: g.y + g.h / 2 + (ly - CARD_H / 2) * g.k,
});

// Card content layout (local px).
export const PAD = 36;
export const VIS = {x: PAD, y: 200, w: CARD_W - 2 * PAD, h: 290};

// Scatter mapping of the positioning map inside card A.
export const SC_R = 13;
const xs = AIRLINES.map((a) => a.px);
const ys = AIRLINES.map((a) => a.py);
const [XMIN, XMAX, YMIN, YMAX] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
export const scatterLocal = (a: Air): {x: number; y: number} => {
  const m = SC_R + 10;
  const mt = SC_R + 50; // room for the Wizz Air label on top
  return {
    x: VIS.x + m + ((a.px - XMIN) / (XMAX - XMIN)) * (VIS.w - 2 * m),
    y: VIS.y + VIS.h - m - ((a.py - YMIN) / (YMAX - YMIN)) * (VIS.h - m - mt),
  };
};

// Flight order into the scatter: Wizz Air lands last.
export const flightStart = (j: number): number => T.up[0] + 4 + (j === 0 ? 14 : j - 1) * 0.8;
export const FLIGHT = 18;
export const SWITCH = T.down[0] + 4; // from here the dots are drawn inside card A
export const collapseStart = (j: number): number => T.pan3a - 6 + j;
