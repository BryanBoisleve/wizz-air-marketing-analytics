// Shared toolbox for the V2 (advanced motion design) scenes.
// Same palette and fonts as V1 (src/tokens.ts) but with dark and magenta scenes, camera moves,
// full-screen transitions, grain and motion blur. Reuse these primitives; do not fork them.
import React from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {noise2D} from '@remotion/noise';
import {C, EASE, FONT, FPS, H, W} from '../tokens';

export const CL = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** Eased progress 0 -> 1 between two frames. */
export const prog = (frame: number, from: number, to: number, easing = EASE.inOut): number =>
  interpolate(frame, [from, to], [0, 1], {...CL, easing});

// ------------------------------------------------------------------ backgrounds

/** Scene background colours (V2 alternates cream, ink and magenta scenes). */
export const BG = {cream: C.cream, ink: C.ink, magenta: C.accent, pink: C.pink} as const;

/** Full-bleed coloured background. */
export const Bg: React.FC<{color?: string; children?: React.ReactNode}> = ({color = C.cream, children}) => (
  <AbsoluteFill style={{backgroundColor: color}}>{children}</AbsoluteFill>
);

/** Dot grid that drifts slowly (parallax feel). `dark` for ink/magenta backgrounds. */
export const DotGrid: React.FC<{dark?: boolean; speed?: number; size?: number; opacity?: number}> = ({dark = false, speed = 0.35, size = 56, opacity = 0.35}) => {
  const frame = useCurrentFrame();
  const dot = dark ? C.cream : C.ink;
  return (
    <AbsoluteFill
      style={{
        opacity,
        backgroundImage: `radial-gradient(${dot}22 2.2px, transparent 2.4px)`,
        backgroundSize: `${size}px ${size}px`,
        backgroundPosition: `${frame * speed}px ${frame * speed * 0.6}px`,
      }}
    />
  );
};

/** Film grain (static noise texture, re-seeded every 2 frames). Keep opacity low. */
export const Grain: React.FC<{opacity?: number}> = ({opacity = 0.07}) => {
  const frame = useCurrentFrame();
  const seed = Math.floor(frame / 2) % 8;
  return (
    <AbsoluteFill style={{pointerEvents: 'none', opacity, mixBlendMode: 'multiply'}}>
      <svg width="100%" height="100%">
        <filter id={`grain${seed}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={seed} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#grain${seed})`} />
      </svg>
    </AbsoluteFill>
  );
};

/** Huge faint word drifting behind the scene (typographic watermark). */
export const Watermark: React.FC<{text: string; dark?: boolean; y?: number; speed?: number}> = ({text, dark = false, y = 260, speed = 1.2}) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        position: 'absolute',
        left: -frame * speed,
        top: y,
        whiteSpace: 'nowrap',
        fontFamily: FONT.black,
        fontSize: 520,
        lineHeight: 1,
        color: dark ? C.cream : C.ink,
        opacity: dark ? 0.05 : 0.04,
      }}
    >
      {text} {text}
    </div>
  );
};

/** Slow organic drift of an element (breathing, never static). */
export const useDrift = (amp = 10, seed = 'd'): {x: number; y: number} => {
  const frame = useCurrentFrame();
  return {x: noise2D(seed + 'x', frame / 70, 0) * amp, y: noise2D(seed + 'y', 0, frame / 70) * amp};
};

// ------------------------------------------------------------------ camera

export type CamKey = {at: number; x: number; y: number; s: number};

/**
 * A "world" larger than the screen with a camera that glides between keyframes.
 * Put every element at absolute world coordinates inside `children` (world origin = top-left of the screen at x=0,y=0,s=1).
 * x,y = world point at the centre of the screen; s = zoom.
 */
export const Camera: React.FC<{keys: CamKey[]; children: React.ReactNode; worldW?: number; worldH?: number}> = ({keys, children, worldW = 6000, worldH = 3400}) => {
  const frame = useCurrentFrame();
  const at = keys.map((k) => k.at);
  const val = (f: (k: CamKey) => number) => interpolate(frame, at, keys.map(f), {...CL, easing: EASE.inOut});
  const x = val((k) => k.x);
  const y = val((k) => k.y);
  const s = val((k) => k.s);
  return (
    <AbsoluteFill style={{overflow: 'hidden'}}>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          width: worldW,
          height: worldH,
          transformOrigin: '0 0',
          transform: `translate(${W / 2 - x * s}px, ${H / 2 - y * s}px) scale(${s})`,
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ transitions

export type FloodStyle = 'wipeX' | 'wipeY' | 'iris' | 'tiles' | 'bars' | 'fade';

/**
 * Full-screen transition overlay. Mount it inside a <Sequence from={boundary - half} durationInFrames={2*half}>.
 * First half: the colour covers the screen. Second half: it uncovers it. The scene change must happen at the middle.
 */
export const Flood: React.FC<{style: FloodStyle; color?: string; half?: number; accent?: string}> = ({style, color = C.accent, half = 14, accent = C.ink}) => {
  const frame = useCurrentFrame();
  const inP = prog(frame, 0, half, EASE.inOut);
  const outP = prog(frame, half, half * 2, EASE.inOut);
  if (style === 'fade') {
    // single-colour dip: the scene change happens at the middle, hidden behind the colour
    return <AbsoluteFill style={{pointerEvents: 'none', background: color, opacity: Math.max(0, inP - outP)}} />;
  }
  if (style === 'wipeX') {
    return (
      <AbsoluteFill style={{pointerEvents: 'none'}}>
        <div style={{position: 'absolute', top: 0, bottom: 0, left: `${(outP * 100).toFixed(2)}%`, width: `${((inP - outP) * 100).toFixed(2)}%`, background: color}} />
        <div style={{position: 'absolute', top: 0, bottom: 0, left: `${(inP * 100 - 3).toFixed(2)}%`, width: '3%', background: accent, opacity: inP < 1 && outP === 0 ? 1 : 0}} />
      </AbsoluteFill>
    );
  }
  if (style === 'wipeY') {
    return (
      <AbsoluteFill style={{pointerEvents: 'none'}}>
        <div style={{position: 'absolute', left: 0, right: 0, top: `${(outP * 100).toFixed(2)}%`, height: `${((inP - outP) * 100).toFixed(2)}%`, background: color}} />
      </AbsoluteFill>
    );
  }
  if (style === 'iris') {
    const r = Math.hypot(W, H);
    const cx = W / 2;
    const cy = H / 2;
    const outer = inP * r;
    const inner = outP * r;
    return (
      <AbsoluteFill style={{pointerEvents: 'none'}}>
        <svg width={W} height={H}>
          <defs>
            <mask id="irisMask">
              <rect width={W} height={H} fill="black" />
              <circle cx={cx} cy={cy} r={outer} fill="white" />
              <circle cx={cx} cy={cy} r={inner} fill="black" />
            </mask>
          </defs>
          <rect width={W} height={H} fill={color} mask="url(#irisMask)" />
        </svg>
      </AbsoluteFill>
    );
  }
  if (style === 'bars') {
    const N = 8;
    return (
      <AbsoluteFill style={{pointerEvents: 'none'}}>
        {Array.from({length: N}, (_, i) => {
          const a = prog(frame, (i * half) / (N * 2), (i * half) / (N * 2) + half * 0.6, EASE.inOut);
          const b = prog(frame, half + (i * half) / (N * 2), half + (i * half) / (N * 2) + half * 0.6, EASE.inOut);
          return <div key={i} style={{position: 'absolute', left: 0, right: 0, top: (H / N) * i, height: H / N + 1, background: i % 2 ? color : accent, transform: `scaleX(${a - b})`, transformOrigin: b > 0 ? 'right center' : 'left center'}} />;
        })}
      </AbsoluteFill>
    );
  }
  // tiles
  const cols = 12;
  const rows = 7;
  const tw = W / cols;
  const th = H / rows;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {Array.from({length: cols * rows}, (_, k) => {
        const cx = k % cols;
        const cy = Math.floor(k / cols);
        const d = (cx + cy) / (cols + rows);
        const a = prog(frame, d * half * 0.7, d * half * 0.7 + half * 0.4, EASE.out);
        const b = prog(frame, half + d * half * 0.7, half + d * half * 0.7 + half * 0.4, EASE.out);
        const sc = Math.max(0, a - b);
        return <div key={k} style={{position: 'absolute', left: cx * tw, top: cy * th, width: tw + 1, height: th + 1, background: (cx + cy) % 3 === 0 ? accent : color, transform: `scale(${sc})`}} />;
      })}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ type and sound

/** Text that punches in: scale overshoot at `at` then settles. */
export const Punch: React.FC<{at: number; children: React.ReactNode; style?: React.CSSProperties}> = ({at, children, style}) => {
  const frame = useCurrentFrame();
  const t = frame - at;
  const s = t < 0 ? 0.001 : interpolate(t, [0, 5, 12], [0.6, 1.14, 1], {...CL, easing: EASE.out});
  const o = interpolate(t, [0, 4], [0, 1], CL);
  return <div style={{display: 'inline-block', transform: `scale(${s})`, opacity: o, transformOrigin: 'center', ...style}}>{children}</div>;
};

/** Letter-by-letter reveal inside a mask (each letter rises from below its own baseline). */
export const Letters: React.FC<{text: string; at: number; size: number; color?: string; font?: string; every?: number; style?: React.CSSProperties}> = ({text, at, size, color = C.ink, font = FONT.black, every = 1.6, style}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{fontFamily: font, fontSize: size, color, lineHeight: 1.05, whiteSpace: 'pre', ...style}}>
      {text.split('').map((ch, i) => {
        const p = prog(frame, at + i * every, at + i * every + 12, EASE.out);
        return (
          <span key={i} style={{display: 'inline-block', overflow: 'hidden', verticalAlign: 'bottom', height: size * 1.1}}>
            <span style={{display: 'inline-block', transform: `translateY(${(1 - p) * 110}%)`}}>{ch === ' ' ? ' ' : ch}</span>
          </span>
        );
      })}
    </div>
  );
};

type Kind = 'whoosh' | 'flip' | 'tick' | 'pop' | 'thud' | 'chime';
const SFX_VOL: Record<Kind, number> = {whoosh: 0.32, flip: 0.38, tick: 0.26, pop: 0.32, thud: 0.42, chime: 0.36};
const SFX_LEN: Record<Kind, number> = {whoosh: 2, flip: 0.5, tick: 0.5, pop: 0.5, thud: 1, chime: 2};

/** Play a sound effect at a frame of the current block (use cue(block, est) for the frame). */
export const Sfx: React.FC<{kind: Kind; at: number}> = ({kind, at}) => (
  <Sequence from={Math.max(0, at)} durationInFrames={Math.round(SFX_LEN[kind] * FPS)} layout="none">
    <Audio src={staticFile(`sfx/${kind}.mp3`)} volume={SFX_VOL[kind]} />
  </Sequence>
);
