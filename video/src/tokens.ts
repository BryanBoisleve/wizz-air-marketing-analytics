// Design tokens: same palette and fonts as the deck (python/deck_lib.py).
// Every scene imports from here. No colour or font is hard-coded elsewhere.
import {Easing} from 'remotion';

export const W = 1920;
export const H = 1080;
export const FPS = 30;

export const C = {
  cream: '#FFF8E8',
  ink: '#141414',
  accent: '#C6007E', // Wizz Air magenta (focal colour in every figure)
  blue: '#2A6F97', // competing low-cost airlines
  grey: '#8A8F98', // network carriers
  pink: '#F5CFE5',
  rule: '#DDD6C2',
  muted: '#5E584B',
} as const;

export const FONT = {
  head: 'Arial, Helvetica, sans-serif',
  black: '"Arial Black", Arial, sans-serif',
  mono: '"Courier New", Courier, monospace',
} as const;

// Layout margins (px at 1920x1080).
export const MARGIN_X = 120;
export const MARGIN_TOP = 110;
export const SAFE_BOTTOM = 200; // keep clear for subtitles

// Type scale (px). Main text >= 64, secondary >= 36.
export const SIZE = {
  hero: 220,
  big: 120,
  title: 88,
  main: 64,
  secondary: 40,
  caption: 36,
} as const;

// Motion: never linear. Spring presets (damping, stiffness, mass) and easing curves.
export const SPRING = {
  soft: {damping: 22, stiffness: 120, mass: 1},
  snappy: {damping: 18, stiffness: 180, mass: 0.9},
  pop: {damping: 12, stiffness: 200, mass: 0.8},
} as const;

export const EASE = {
  out: Easing.out(Easing.cubic),
  inOut: Easing.inOut(Easing.cubic),
  outBack: Easing.out(Easing.back(1.4)),
} as const;

// One entrance every STAGGER frames inside a scene.
export const STAGGER = 4;
