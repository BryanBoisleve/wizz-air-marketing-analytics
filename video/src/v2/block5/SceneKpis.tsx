// Scene D (ink / cream split): two doors close over the magenta scene; three KPI tiles swing in with a 3D tilt,
// one per figure as it is spoken. At the end the ink door widens to the whole screen (shared element into scene E).
import React from 'react';
import {AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, EASE, FONT, H, SPRING, W} from '../../tokens';
import {CL, DotGrid, prog} from '../shared';
import {GlyphRoller, Sparkline} from './parts';
import {T} from './t';

export const SPLIT = 560;
const DOOR_IN = 14;

// Illustrative shapes only (direction of the past trend, no data).
const KPIS: {title: string; sub: string; at: number; dir: 'up' | 'down' | 'flat'; pts: number[]}[] = [
  {title: 'Mean rating', sub: 'Average score out of 10', at: T.kpi1, dir: 'down', pts: [0.82, 0.86, 0.78, 0.8, 0.58, 0.42, 0.3, 0.26, 0.2]},
  {title: 'Share of dissatisfied', sub: 'Reviews rated 4 or less', at: T.kpi2, dir: 'flat', pts: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5]},
  {title: 'Cancellations and refunds', sub: 'Share of reviews on this topic', at: T.kpi3, dir: 'up', pts: [0.22, 0.26, 0.24, 0.3, 0.52, 0.7, 0.64, 0.72, 0.78]},
];

const TILE_X = SPLIT + 70;
const TILE_W = W - TILE_X - 80;
const TILE_H = 236;
const TILE_GAP = 38;
const TILE_TOP = (H - (3 * TILE_H + 2 * TILE_GAP)) / 2;

const Tile: React.FC<{k: (typeof KPIS)[number]; i: number}> = ({k, i}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = spring({frame: frame - k.at, fps, config: SPRING.snappy});
  const e = prog(frame, T.s5 + i * 3, T.s5 + 16 + i * 3, Easing.in(Easing.cubic));
  if (frame < k.at - 1) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: TILE_X,
        top: TILE_TOP + i * (TILE_H + TILE_GAP),
        width: TILE_W,
        height: TILE_H,
        boxSizing: 'border-box',
        padding: '0 44px',
        display: 'flex',
        alignItems: 'center',
        gap: 40,
        background: C.cream,
        border: `2px solid ${C.ink}`,
        borderRadius: 16,
        boxShadow: `0 ${18 + (1 - p) * 30}px ${40 + (1 - p) * 30}px ${C.ink}26`,
        opacity: Math.min(1, p * 2) * (1 - e),
        transform: `translateX(${(1 - p) * 520 + e * 260}px) rotateY(${(1 - p) * -48}deg) rotateX(${(1 - p) * 10}deg)`,
        transformOrigin: 'right center',
      }}
    >
      <GlyphRoller at={k.at + 4} size={128} dir={k.dir} bg={C.pink} fg={C.accent} />
      <div style={{display: 'flex', flexDirection: 'column', gap: 12, flex: 1}}>
        <div style={{fontFamily: FONT.head, fontWeight: 700, fontSize: 64, lineHeight: 1.08, color: C.ink, whiteSpace: 'nowrap'}}>{k.title}</div>
        <div style={{fontFamily: FONT.head, fontSize: 40, lineHeight: 1.2, color: C.muted, whiteSpace: 'nowrap'}}>{k.sub}</div>
      </div>
      <div style={{position: 'absolute', right: 40, bottom: 26}}>
        <Sparkline points={k.pts} at={k.at + 10} width={270} height={92} />
      </div>
    </div>
  );
};

/** Dashed landing slot shown before its tile swings in (keeps the cream half structured while the voice introduces the figures). */
const Slot: React.FC<{i: number}> = ({i}) => {
  const frame = useCurrentFrame();
  const inP = prog(frame, T.s4 + 8 + i * 6, T.s4 + 24 + i * 6, EASE.out);
  const outP = prog(frame, KPIS[i].at, KPIS[i].at + 8, EASE.inOut);
  return (
    <div
      style={{
        position: 'absolute',
        left: TILE_X,
        top: TILE_TOP + i * (TILE_H + TILE_GAP),
        width: TILE_W,
        height: TILE_H,
        boxSizing: 'border-box',
        border: `3px dashed ${C.grey}`,
        borderRadius: 16,
        display: 'flex',
        alignItems: 'center',
        paddingLeft: 44,
        opacity: inP * (1 - outP),
        transform: `translateY(${(1 - inP) * 30}px)`,
      }}
    >
      <div style={{fontFamily: FONT.mono, fontWeight: 700, fontSize: 44, letterSpacing: 4, color: C.muted}}>FIGURE {i + 1}</div>
    </div>
  );
};

export const SceneKpis: React.FC = () => {
  const frame = useCurrentFrame();
  // doors close over the magenta scene (ink from the left, cream from the right)
  const d = prog(frame, T.s4 - DOOR_IN, T.s4, EASE.inOut);
  // finale: the ink door widens to the whole screen
  const grow = prog(frame, T.s5 + 2, T.s5 + 26, EASE.inOut);
  const inkW = SPLIT + (W - SPLIT) * grow;
  const leftOut = prog(frame, T.s5, T.s5 + 12, EASE.inOut);
  const head = prog(frame, T.s4 + 2, T.s4 + 18, EASE.out);
  const three = spring({frame: frame - (T.s4 + 8), fps: 30, config: SPRING.pop});
  const fill = prog(frame, T.s4 + 20, T.s4 + 40, EASE.inOut);
  return (
    <AbsoluteFill>
      {/* cream door */}
      <div style={{position: 'absolute', top: 0, height: H, left: SPLIT + (1 - d) * (W - SPLIT), width: W - SPLIT, background: C.cream, overflow: 'hidden'}}>
        <DotGrid />
      </div>
      {/* tiles live in the cream half */}
      <AbsoluteFill style={{perspective: 1500, perspectiveOrigin: '70% 50%'}}>
        {KPIS.map((k, i) => (
          <Slot key={`slot${i}`} i={i} />
        ))}
        {KPIS.map((k, i) => (
          <Tile key={k.title} k={k} i={i} />
        ))}
      </AbsoluteFill>
      {/* ink door */}
      <div style={{position: 'absolute', top: 0, height: H, left: -(1 - d) * SPLIT, width: inkW, background: C.ink, overflow: 'hidden'}}>
        <DotGrid dark opacity={0.5} />
        <div style={{position: 'absolute', left: 80, top: 150, width: SPLIT - 140, opacity: head * (1 - leftOut), transform: `translateY(${(1 - head) * 30 - leftOut * 40}px)`}}>
          <div style={{fontFamily: FONT.mono, fontWeight: 700, fontSize: 40, letterSpacing: 3, color: C.cream}}>THE CMO TRACKS</div>
          <div
            style={{
              position: 'relative',
              fontFamily: FONT.black,
              fontSize: 400,
              lineHeight: 1,
              marginTop: 10,
              color: 'transparent',
              WebkitTextStroke: `6px ${C.cream}`,
              transform: `scale(${0.7 + 0.3 * three})`,
              transformOrigin: 'left center',
            }}
          >
            3
            <span style={{position: 'absolute', left: 0, top: 0, color: C.cream, clipPath: `inset(${(1 - fill) * 100}% 0 0 0)`}}>3</span>
          </div>
          <div style={{fontFamily: FONT.head, fontWeight: 700, fontSize: 68, lineHeight: 1.1, color: C.cream, marginTop: 6}}>
            figures,
            <br />
            each month
          </div>
        </div>
      </div>
      {/* seam */}
      <div style={{position: 'absolute', top: 0, height: H, left: inkW - 4 - (1 - d) * SPLIT, width: 8, background: C.accent, opacity: interpolate(grow, [0.85, 1], [1, 0], CL)}} />
    </AbsoluteFill>
  );
};
