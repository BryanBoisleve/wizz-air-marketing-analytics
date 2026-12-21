// Small building blocks for Block 5 V2 (odometer digits, glyph roller, sparkline, arrows, marker).
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {C, EASE, FONT} from '../../tokens';
import {CL, prog} from '../shared';

/** Number whose digits roll in columns like an odometer. Non-digit characters stay still. */
export const Odometer: React.FC<{value: string; at: number; size: number; color: string; font?: string; every?: number; frames?: number}> = ({
  value,
  at,
  size,
  color,
  font = FONT.black,
  every = 4,
  frames = 26,
}) => {
  const frame = useCurrentFrame();
  const h = size * 1.05;
  let di = 0;
  return (
    <span style={{display: 'inline-flex', fontFamily: font, fontSize: size, color, lineHeight: 1.05, verticalAlign: 'bottom'}}>
      {value.split('').map((ch, i) => {
        if (!/[0-9]/.test(ch)) {
          const o = prog(frame, at, at + 8, EASE.out);
          return (
            <span key={i} style={{opacity: o, whiteSpace: 'pre'}}>
              {ch}
            </span>
          );
        }
        const d = Number(ch);
        const k = di++;
        const turns = 10 + d; // one full turn plus the target digit
        const p = prog(frame, at + k * every, at + k * every + frames, EASE.out);
        const pos = turns * p;
        return (
          <span key={i} style={{display: 'inline-block', height: h, overflow: 'hidden', position: 'relative'}}>
            <span style={{display: 'block', transform: `translateY(${-(pos % 20) * h}px)`}}>
              {Array.from({length: 21}, (_, n) => (
                <span key={n} style={{display: 'block', height: h, fontVariantNumeric: 'tabular-nums'}}>
                  {n % 10}
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
};

/** Arrow glyph (svg) pointing up or down. */
export const Arrow: React.FC<{dir: 'up' | 'down' | 'flat'; size: number; color?: string; stroke?: number}> = ({dir, size, color = C.accent, stroke = 3.2}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{display: 'block', transform: dir === 'up' ? 'rotate(180deg)' : dir === 'flat' ? 'rotate(-90deg)' : undefined}}>
    <path d="M12 3 V19 M5 13 L12 20 L19 13" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Abstract shapes for the glyph roller (no numbers). */
const Shape: React.FC<{k: number; size: number; color: string}> = ({k, size, color}) => {
  const s = size * 0.5;
  const shapes = [
    <circle key="c" cx={12} cy={12} r={6} fill={color} />,
    <rect key="r" x={6} y={6} width={12} height={12} fill={color} />,
    <path key="t" d="M12 5 L19 18 H5 Z" fill={color} />,
    <path key="d" d="M12 4 L20 12 L12 20 L4 12 Z" fill={color} />,
  ];
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" style={{display: 'block'}}>
      {shapes[k % shapes.length]}
    </svg>
  );
};

/** A slot that rolls through abstract shapes and lands on an arrow (direction of the past trend). */
export const GlyphRoller: React.FC<{at: number; size: number; dir: 'up' | 'down' | 'flat'; bg: string; fg: string}> = ({at, size, dir, bg, fg}) => {
  const frame = useCurrentFrame();
  const N = 9; // 8 shapes then the arrow
  const p = prog(frame, at, at + 30, EASE.out);
  const pos = p * (N - 1);
  const land = interpolate(frame, [at + 28, at + 33, at + 38], [1, 1.08, 1], {...CL, easing: EASE.out});
  return (
    <div style={{width: size, height: size, borderRadius: size * 0.22, background: bg, overflow: 'hidden', position: 'relative', flexShrink: 0}}>
      <div style={{position: 'absolute', left: 0, top: 0, width: size, transform: `translateY(${-pos * size}px)`}}>
        {Array.from({length: N}, (_, i) => (
          <div key={i} style={{width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            {i === N - 1 ? (
              <div style={{transform: `scale(${land})`}}>
                <Arrow dir={dir} size={size * 0.62} color={fg} stroke={3.4} />
              </div>
            ) : (
              <Shape k={i} size={size} color={fg} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

/** Illustrative sparkline that draws itself (shape only, no data). */
export const Sparkline: React.FC<{points: number[]; at: number; width: number; height: number; color?: string; frames?: number}> = ({
  points,
  at,
  width,
  height,
  color = C.accent,
  frames = 34,
}) => {
  const frame = useCurrentFrame();
  const t = prog(frame, at, at + frames, EASE.inOut);
  const pad = 12;
  const xs = points.map((_, i) => pad + (i / (points.length - 1)) * (width - 2 * pad));
  const ys = points.map((v) => pad + (1 - v) * (height - 2 * pad));
  const d = xs.map((x, i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${ys[i].toFixed(1)}`).join(' ');
  const area = `${d} L${xs[xs.length - 1].toFixed(1)},${height - pad} L${pad},${height - pad} Z`;
  const dot = interpolate(frame, [at + frames - 4, at + frames + 4, at + frames + 9], [0, 1.25, 1], {...CL, easing: EASE.out});
  return (
    <svg width={width} height={height} style={{overflow: 'visible', display: 'block'}}>
      <defs>
        <clipPath id={`spark-${at}`}>
          <rect x={0} y={0} width={width * t} height={height} />
        </clipPath>
      </defs>
      <line x1={pad} x2={width - pad} y1={height - pad} y2={height - pad} stroke={C.rule} strokeWidth={3} />
      <path d={area} fill={C.pink} opacity={0.7} clipPath={`url(#spark-${at})`} />
      <path d={d} fill="none" stroke={color} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - t} />
      <circle cx={xs[xs.length - 1]} cy={ys[ys.length - 1]} r={11 * dot} fill={color} />
    </svg>
  );
};
