// The cream world the camera travels through: station 1 (data, depth push), station 2 (constellation
// lines and labels; the dots themselves live in the overlay), station 3 (timeline and July 2021 window).
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {C, EASE, FONT, H, W} from '../../tokens';
import {CL, Letters, prog} from '../shared';
import {Odometer} from './Odometer';
import {
  AIRLINES, GHOST, R1, R2, S2, SLOT, T, TL, WIN_FROM, WIN_H, WIN_TO, arc, ringPos, swapT, yearX,
} from './cues';

// ------------------------------------------------------------------ station 1: three odometers in depth

const P = 1000; // focal length of the fake depth
const BAR_X = 210;
const BAR_W = 1500;
const BAR_H = 44;
const ECO = 14223 / 18059; // 0.788

const Plane: React.FC<{z: number; camZ: number; children: React.ReactNode; fadeIn?: number}> = ({z, camZ, children, fadeIn = 1}) => {
  const depth = z - camZ;
  if (depth < -0.5 * P) return null;
  const s = P / (P + depth);
  const passOut = depth < 0 ? interpolate(depth, [-0.5 * P, -0.12 * P], [0, 1], CL) : 1;
  const o = passOut * fadeIn;
  if (o <= 0.001) return null;
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: W, height: H, transform: `scale(${s.toFixed(4)})`, transformOrigin: '50% 50%', opacity: o}}>
      {children}
    </div>
  );
};

const Row: React.FC<{top: number; children: React.ReactNode; style?: React.CSSProperties}> = ({top, children, style}) => (
  <div style={{position: 'absolute', left: 0, width: W, top, display: 'flex', justifyContent: 'center', alignItems: 'baseline', gap: 36, ...style}}>{children}</div>
);

export const Station1: React.FC = () => {
  const frame = useCurrentFrame();
  const camZ = prog(frame, T.push0, T.push1, EASE.inOut) * 1000 + prog(frame, T.push1, T.pan2c, EASE.out) * 70;
  const n13In = 0.14 + 0.86 * prog(frame, T.n13 - 6, T.n13 + 4, EASE.out);
  const far = interpolate(camZ, [450, 950], [0, 1], {...CL, easing: EASE.out});
  const grow = prog(frame, T.n18 + 4, T.n18 + 26, EASE.out);
  const sh = prog(frame, T.n14 - 6, T.n14 + 16, EASE.inOut);
  const row2 = prog(frame, T.n14 - 4, T.n14 + 8, EASE.out);
  const tag = prog(frame, T.n14 + 12, T.n14 + 24, EASE.out);
  const barW = BAR_W * grow * (1 - (1 - ECO) * sh);
  const barY = 450 + 92 * sh;
  return (
    <>
      <Plane z={0} camZ={camZ}>
        <div style={{position: 'absolute', left: 0, width: W, top: 150, textAlign: 'center', fontFamily: FONT.mono, fontSize: 40, color: C.muted, letterSpacing: 4}}>
          02 · ANALYTICS
        </div>
        <div style={{position: 'absolute', left: 0, width: W, top: 222, display: 'flex', justifyContent: 'center'}}>
          <Letters text="We crawled the review site ourselves" at={0} every={0.5} size={64} color={C.ink} />
        </div>
        <Row top={360} style={{opacity: n13In, transform: `translateY(${(1 - n13In) * 40}px)`}}>
          <Odometer value="13" start={T.n13} dur={26} size={400} />
          <span style={{fontFamily: FONT.black, fontSize: 96, color: C.ink}}>airlines</span>
        </Row>
      </Plane>
      <Plane z={1000} camZ={camZ} fadeIn={far}>
        <Row top={150} style={{opacity: 1 - 0.55 * sh}}>
          <Odometer value="18,059" start={T.n18 - 2} dur={32} size={220} />
          <span style={{fontFamily: FONT.black, fontSize: 64, color: C.ink}}>clean reviews</span>
        </Row>
        {/* ghost of the full set stays behind */}
        <div style={{position: 'absolute', left: BAR_X, top: 450, width: BAR_W, height: BAR_H, boxSizing: 'border-box', border: `4px dashed ${C.muted}`, borderRadius: 8, opacity: sh * 0.8}} />
        {/* shared element: the 18,059 bar shrinks and drops into the 14,223 bar */}
        <div style={{position: 'absolute', left: BAR_X, top: barY, width: barW, height: BAR_H, background: C.ink, borderRadius: 8}} />
        <div style={{position: 'absolute', left: BAR_X + BAR_W * ECO + 28, top: 450 + 92 - 8, fontFamily: FONT.black, fontSize: 52, color: C.ink, opacity: tag, transform: `translateX(${(1 - tag) * -30}px)`}}>
          78.8 %
        </div>
        <Row top={640} style={{opacity: row2, transform: `translateY(${(1 - row2) * 50}px)`}}>
          <Odometer value="14,223" start={T.n14} dur={32} size={220} />
          <span style={{fontFamily: FONT.black, fontSize: 64, color: C.ink}}>in Economy</span>
        </Row>
      </Plane>
    </>
  );
};

// ------------------------------------------------------------------ station 2: constellation lines and labels

const Line: React.FC<{a: {x: number; y: number}; b: {x: number; y: number}; t: number; dash?: boolean; color?: string}> = ({a, b, t, dash, color = C.rule}) =>
  t <= 0 ? null : (
    <line
      x1={a.x} y1={a.y} x2={a.x + (b.x - a.x) * t} y2={a.y + (b.y - a.y) * t}
      stroke={color} strokeWidth={dash ? 3 : 4} strokeDasharray={dash ? '10 10' : undefined} strokeLinecap="round"
    />
  );

const LegendRow: React.FC<{y: number; at: number; color: string; text: string}> = ({y, at, color, text}) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, at + 14, EASE.out);
  return (
    <div style={{position: 'absolute', left: 4110, top: y, display: 'flex', alignItems: 'center', gap: 18, opacity: p, transform: `translateX(${(1 - p) * 40}px)`}}>
      <div style={{width: 26, height: 26, borderRadius: 13, background: color}} />
      <span style={{fontFamily: FONT.black, fontSize: 44, color: color === C.grey ? C.muted : color}}>{text}</span>
    </div>
  );
};

export const Station2: React.FC = () => {
  const frame = useCurrentFrame();
  const centre = ringPos(0, 0);
  const orbit1 = prog(frame, T.lowcost - 4, T.lowcost + 26, EASE.out);
  const orbit2 = prog(frame, T.network - 4, T.network + 26, EASE.out);
  const sw = swapT(frame);
  const ring = arc(SLOT, GHOST, sw, 70);
  const ringIn = prog(frame, T.lowcost + 16, T.lowcost + 28, EASE.out);
  const conn = prog(frame, T.volotea + 20, T.volotea + 32, EASE.out);
  const lab = prog(frame, T.volotea + 18, T.volotea + 32, EASE.out);
  const head = prog(frame, T.wizz, T.wizz + 16, EASE.out);
  const circ1 = 2 * Math.PI * R1;
  const circ2 = 2 * Math.PI * R2;
  return (
    <>
      <div style={{position: 'absolute', left: 2720, top: 845, fontFamily: FONT.black, fontSize: 64, color: C.ink, opacity: head, transform: `translateY(${(1 - head) * 30}px)`, whiteSpace: 'nowrap'}}>
        Wizz Air vs 12 airlines
      </div>
      <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width={1} height={1}>
        <circle cx={S2.x} cy={S2.y} r={R1} fill="none" stroke={C.rule} strokeWidth={3} strokeDasharray={`${circ1 * orbit1} ${circ1}`} transform={`rotate(-90 ${S2.x} ${S2.y})`} />
        <circle cx={S2.x} cy={S2.y} r={R2} fill="none" stroke={C.rule} strokeWidth={3} strokeDasharray={`${circ2 * orbit2} ${circ2}`} transform={`rotate(-60 ${S2.x} ${S2.y})`} />
        {Array.from({length: 6}, (_, i) => (
          <Line key={`s${i}`} a={centre} b={ringPos(1, i)} t={prog(frame, T.lowcost + i * 4, T.lowcost + i * 4 + 14, EASE.out)} color={C.blue} />
        ))}
        {Array.from({length: 6}, (_, j) => {
          const t = prog(frame, T.network + j * 4, T.network + j * 4 + 14, EASE.out);
          return (
            <React.Fragment key={`n${j}`}>
              <Line a={ringPos(2, j)} b={ringPos(1, j)} t={t} />
              <Line a={ringPos(2, j)} b={ringPos(1, (j + 1) % 6)} t={t} />
            </React.Fragment>
          );
        })}
        <Line a={SLOT} b={GHOST} t={conn} dash color={C.muted} />
        {/* Eurowings: dashed ring, first in the slot, then pushed out by Volotea */}
        <circle cx={ring.x} cy={ring.y} r={44} fill={C.cream} stroke={C.blue} strokeWidth={4} strokeDasharray="9 8" opacity={ringIn} />
      </svg>
      <div style={{position: 'absolute', left: SLOT.x - 38 - 16 - 400, width: 400, top: SLOT.y + 18, textAlign: 'right', fontFamily: FONT.black, fontSize: 44, color: C.blue, opacity: lab, transform: `translateX(${(1 - lab) * -20}px)`}}>
        Volotea
      </div>
      <div style={{position: 'absolute', left: GHOST.x - 400, width: 800, top: GHOST.y + 58, textAlign: 'center', fontFamily: FONT.mono, fontWeight: 700, fontSize: 38, color: C.muted, opacity: lab}}>
        Eurowings (not on the site)
      </div>
      <LegendRow y={1010} at={T.wizz + 8} color={C.accent} text="Wizz Air" />
      <LegendRow y={1080} at={T.lowcost + 10} color={C.blue} text="6 low-cost" />
      <LegendRow y={1150} at={T.network + 10} color={C.grey} text="6 network" />
    </>
  );
};

// ------------------------------------------------------------------ station 3: timeline 2009 to 2023

const YEARS = Array.from({length: 15}, (_, i) => 2009 + i);

export const Station3: React.FC = () => {
  const frame = useCurrentFrame();
  const draw = prog(frame, T.pan3b, T.pan3c + 10, EASE.out);
  const head = prog(frame, T.pan3c - 6, T.pan3c + 10, EASE.out);
  const sweep = prog(frame, T.sweep, T.winOpen, EASE.inOut);
  const open = prog(frame, T.winOpen, T.winOpen + 16, EASE.out);
  const headX = TL.x0 + (WIN_FROM - TL.x0) * sweep;
  const headO = sweep > 0 && open < 1 ? 1 - open : 0;
  const dive = 1 - prog(frame, T.dive0 - 2, T.dive0 + 8, EASE.out);
  const winH = WIN_H * (1 + 0.8 * prog(frame, T.dive0, T.dive0 + 8, EASE.out));
  return (
    <>
      <div style={{position: 'absolute', left: TL.x0, top: 2620, fontFamily: FONT.mono, fontSize: 40, color: C.muted, letterSpacing: 3, opacity: head}}>
        REVIEWS 2009 TO 2023
      </div>
      {/* magenta window: July 2021 to March 2023 */}
      <div style={{position: 'absolute', left: WIN_FROM, top: TL.y - winH / 2, width: (WIN_TO - WIN_FROM) * open, height: winH, background: C.accent, borderRadius: 6}} />
      <div style={{position: 'absolute', left: TL.x0, top: TL.y - 2, width: (TL.x1 - TL.x0) * draw, height: 4, background: C.ink, opacity: dive}} />
      {YEARS.map((y, i) => {
        const x = yearX(y);
        const p = prog(frame, T.pan3b + i * 1.5, T.pan3b + i * 1.5 + 12, EASE.out);
        const major = (y - 2009) % 2 === 0;
        return (
          <React.Fragment key={y}>
            <div style={{position: 'absolute', left: x - 2, top: TL.y - (major ? 16 : 9), width: 4, height: major ? 32 : 18, background: C.ink, opacity: p * dive}} />
            {major ? (
              <div style={{position: 'absolute', left: x - 80, width: 160, top: TL.y + 62, textAlign: 'center', fontFamily: FONT.mono, fontWeight: 700, fontSize: 40, color: C.ink, opacity: p}}>
                {y}
              </div>
            ) : null}
          </React.Fragment>
        );
      })}
      {/* sweeping playhead */}
      <div style={{position: 'absolute', left: headX - 3, top: TL.y - 70, width: 6, height: 140, background: C.accent, borderRadius: 3, opacity: headO}} />
      <div style={{position: 'absolute', left: (WIN_FROM + WIN_TO) / 2 - 500, width: 1000, top: TL.y - WIN_H / 2 - 98, display: 'flex', justifyContent: 'center', opacity: 1 - prog(frame, T.dive0 - 2, T.dive0 + 5, EASE.out)}}>
        <Letters text="Since July 2021" at={T.text} every={0.8} size={64} color={C.ink} />
      </div>
    </>
  );
};

export const AIR_COUNT = AIRLINES.length;
