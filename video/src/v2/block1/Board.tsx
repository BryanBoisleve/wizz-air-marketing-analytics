// Scenes A and B: "SUMMER 2022" slams in, grows into the background texture, and the camera
// pushes into a 3D departures board whose rows flip to CANCELLED. A faceless queue lines up.
import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {noise2D} from '@remotion/noise';
import {C, EASE, FONT, W} from '../../tokens';
import {CL, Letters, Punch, prog} from '../shared';
import {F, alpha, lerp, sp} from './cues';

// ------------------------------------------------------------------ Summer 2022

export const SummerType: React.FC = () => {
  const frame = useCurrentFrame();
  // anticipation (small pull back), then the type scales through the camera and becomes texture
  const s = interpolate(frame, [F.zoom - 8, F.zoom, F.zoom + 30, F.edge], [1, 0.95, 5.2, 5.7], {...CL, easing: EASE.inOut});
  const o = interpolate(frame, [F.zoom + 2, F.zoom + 18, F.collapse, F.edge], [1, 0.035, 0.035, 0], {...CL, easing: EASE.inOut});
  const drift = noise2D('sum', frame / 90, 0) * 30;
  return (
    <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', opacity: o}}>
      <div style={{transform: `translateX(${drift}px) scale(${s})`, transformOrigin: '52% 62%', display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        <Letters text="SUMMER" at={F.summer} size={300} color={C.cream} every={2} style={{lineHeight: 0.95}} />
        <Punch at={F.slam}>
          <div style={{fontFamily: FONT.black, fontSize: 300, lineHeight: 0.95, color: C.cream}}>2022</div>
        </Punch>
      </div>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ departures board

const ROWS = [
  {t: '21:05', f: 'XX 101', c: 'BUDAPEST', g: 'A12'},
  {t: '21:20', f: 'XX 214', c: 'WARSAW', g: 'B04'},
  {t: '21:35', f: 'XX 327', c: 'BUCHAREST', g: 'A07'},
  {t: '21:50', f: 'XX 438', c: 'VIENNA', g: 'C15'},
  {t: '22:10', f: 'XX 552', c: 'SOFIA', g: 'B09'},
  {t: '22:25', f: 'XX 619', c: 'GDANSK', g: 'A03'},
  {t: '22:45', f: 'XX 746', c: 'NAPLES', g: 'C02'},
  {t: '23:00', f: 'XX 883', c: 'ROME', g: 'B11'},
];
// order in which rows flip (row index -> position in the sequence)
const FLIP_POS = [1, 5, 0, 3, 7, 2, 6, 4];
export const flipAt = (row: number): number => F.flip0 + FLIP_POS[row] * F.flipEvery;
export const FLIP_FRAMES = ROWS.map((_, i) => flipAt(i));

const COLS = [180, 230, 450, 160, 340];
const BOARD_W = 1480;
const BOARD_H = 740;
const BOARD_TOP = 50;
const ROW_H = 62;
const CELL = {fontFamily: FONT.mono, fontSize: 40, color: C.cream} as const;

/** Split-flap status cell: ON TIME folds away, CANCELLED drops in (cream bold, magenta marker dot). */
const FlipCell: React.FC<{at: number}> = ({at}) => {
  const frame = useCurrentFrame();
  const a = prog(frame, at, at + 4, EASE.inOut);
  const b = sp(frame, at + 4, 'pop');
  const face: React.CSSProperties = {position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', paddingLeft: 18, backfaceVisibility: 'hidden'};
  return (
    <div style={{position: 'relative', width: COLS[4] - 20, height: ROW_H - 12, perspective: 400, background: alpha(C.cream, 0.07), borderRadius: 6}}>
      {a < 1 ? <div style={{...face, color: alpha(C.cream, 0.75), transform: `rotateX(${a * 90}deg)`}}>ON TIME</div> : null}
      {frame >= at + 4 ? (
        <div style={{...face, color: C.cream, fontWeight: 700, gap: 14, transform: `rotateX(${(1 - b) * -90}deg)`}}>
          <div style={{width: 16, height: 16, borderRadius: 8, background: C.accent, flexShrink: 0}} />
          CANCELLED
        </div>
      ) : null}
      <div style={{position: 'absolute', left: 0, right: 0, top: '50%', height: 2, background: C.ink, opacity: 0.6}} />
    </div>
  );
};

const Row: React.FC<{i: number}> = ({i}) => {
  const frame = useCurrentFrame();
  const r = ROWS[i];
  const p = sp(frame, F.boardIn + 10 + i * 2, 'snappy');
  const at = flipAt(i);
  const flash = interpolate(frame, [at + 3, at + 5, at + 20], [0, 0.32, 0], CL);
  return (
    <div
      style={{
        ...CELL,
        display: 'flex',
        alignItems: 'center',
        height: ROW_H,
        borderTop: `2px solid ${alpha(C.cream, 0.1)}`,
        background: alpha(C.accent, flash),
        opacity: Math.min(1, p * 1.4),
        transform: `translateX(${(1 - p) * 40}px)`,
      }}
    >
      <div style={{width: COLS[0]}}>{r.t}</div>
      <div style={{width: COLS[1]}}>{r.f}</div>
      <div style={{width: COLS[2]}}>{r.c}</div>
      <div style={{width: COLS[3], color: alpha(C.cream, 0.6)}}>{r.g}</div>
      <FlipCell at={at} />
    </div>
  );
};

const RefundStrip: React.FC = () => {
  const frame = useCurrentFrame();
  const dots = '...'.slice(0, Math.max(0, Math.floor((frame - F.refund) / 8) % 4));
  return (
    <div style={{position: 'absolute', left: 60, right: 60, bottom: 26, height: 56, display: 'flex', alignItems: 'center', borderTop: `2px solid ${alpha(C.cream, 0.25)}`}}>
      <Letters text="REFUND REQUESTS" at={F.refund} size={40} font={FONT.mono} color={C.cream} every={0.8} style={{fontWeight: 700}} />
      <div style={{marginLeft: 30, opacity: frame >= F.refund + 12 ? 1 : 0}}>
        <span style={{...CELL, color: alpha(C.cream, 0.7)}}>PENDING{dots}</span>
      </div>
    </div>
  );
};

/** Faceless pawn made of two shapes. */
const Pawn: React.FC<{i: number}> = ({i}) => {
  const frame = useCurrentFrame();
  const p = sp(frame, F.queue + i * 3, 'soft');
  const x = lerp(-260 - i * 40, 250 + i * 86, p);
  const bob = noise2D('pawn' + i, frame / 25, 0) * 4;
  return (
    <div style={{position: 'absolute', left: x, top: bob, width: 56, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6}}>
      <div style={{width: 34, height: 34, borderRadius: 17, background: alpha(C.cream, 0.5)}} />
      <div style={{width: 56, height: 64, borderRadius: '28px 28px 8px 8px', background: alpha(C.cream, 0.5)}} />
    </div>
  );
};

const Queue: React.FC = () => {
  const frame = useCurrentFrame();
  const out = prog(frame, F.collapse - 6, F.collapse + 10, EASE.inOut);
  const desk = sp(frame, F.queue + 6, 'soft');
  return (
    <div style={{position: 'absolute', left: 0, top: 832, width: W, height: 120, opacity: 1 - out, transform: `translateY(${out * 80}px)`}}>
      {Array.from({length: 14}, (_, i) => (
        <Pawn key={i} i={i} />
      ))}
      <div style={{position: 'absolute', left: 1480, top: 40, width: 200, height: 64, borderRadius: 8, background: alpha(C.cream, 0.22), opacity: desk, display: 'flex', alignItems: 'center', justifyContent: 'center', ...CELL, color: alpha(C.cream, 0.8)}}>
        DESK
      </div>
    </div>
  );
};

export const DepartureBoard: React.FC = () => {
  const frame = useCurrentFrame();
  const enter = sp(frame, F.boardIn, 'soft');
  const c = prog(frame, F.collapse, F.edge, EASE.inOut);
  // camera push over the scene, plus a small kick on each flip
  const push = interpolate(frame, [F.boardIn, F.collapse], [0.94, 1.03], {...CL, easing: EASE.inOut});
  const kick = FLIP_FRAMES.reduce((n, at) => n + interpolate(frame, [at + 3, at + 6, at + 18], [0, 0.014, 0], CL), 0);
  const rotX = lerp(9 + noise2D('bx', frame / 80, 0) * 1.5, 90, c);
  const rotY = lerp(-11 + (frame - F.boardIn) * 0.03 + noise2D('by', frame / 80, 0) * 2, 0, c);
  const z = (1 - enter) * -1400;
  const centreShift = c * (540 - (BOARD_TOP + BOARD_H / 2));
  const o = Math.min(1, enter * 1.5) * interpolate(frame, [F.edge - 5, F.edge], [1, 0], CL);
  return (
    <AbsoluteFill style={{perspective: 2000, perspectiveOrigin: '50% 45%'}}>
      <div
        style={{
          position: 'absolute',
          left: (W - BOARD_W) / 2,
          top: BOARD_TOP,
          width: BOARD_W,
          height: BOARD_H,
          boxSizing: 'border-box',
          padding: '28px 60px',
          borderRadius: 22,
          background: `linear-gradient(180deg, ${alpha(C.cream, 0.09)}, ${alpha(C.cream, 0.04)}), ${C.ink}`,
          border: `2px solid ${alpha(C.cream, 0.16)}`,
          boxShadow: `0 60px 120px ${alpha(C.ink, 0.9)}`,
          opacity: o,
          transform: `translateY(${centreShift}px) translateZ(${z}px) scale(${lerp(push + kick, 1, c)}) rotateX(${rotX}deg) rotateY(${rotY}deg)`,
        }}
      >
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', height: 76}}>
          <div style={{fontFamily: FONT.black, fontSize: 56, color: C.cream, letterSpacing: 8}}>DEPARTURES</div>
          <div style={{...CELL, color: alpha(C.cream, 0.6)}}>SUMMER 2022</div>
        </div>
        <div style={{...CELL, display: 'flex', alignItems: 'center', height: 52, color: alpha(C.cream, 0.45)}}>
          <div style={{width: COLS[0]}}>TIME</div>
          <div style={{width: COLS[1]}}>FLIGHT</div>
          <div style={{width: COLS[2]}}>TO</div>
          <div style={{width: COLS[3]}}>GATE</div>
          <div style={{width: COLS[4]}}>STATUS</div>
        </div>
        {ROWS.map((_, i) => (
          <Row key={i} i={i} />
        ))}
        {frame >= F.refund ? <RefundStrip /> : null}
      </div>
      {frame >= F.queue ? <Queue /> : null}
    </AbsoluteFill>
  );
};

/** Magenta colour flash over the whole screen on each flip. */
export const FlipFlash: React.FC = () => {
  const frame = useCurrentFrame();
  const v = FLIP_FRAMES.reduce((m, at) => Math.max(m, interpolate(frame, [at + 3, at + 5, at + 14], [0, 0.16, 0], CL)), 0);
  if (v <= 0) return null;
  return <AbsoluteFill style={{background: C.accent, opacity: v, mixBlendMode: 'screen'}} />;
};

/** The board seen edge-on: one cream line (handed over to the chart). */
export const BOARD_LINE = {x0: (W - BOARD_W) / 2, x1: (W + BOARD_W) / 2, y: 540};
