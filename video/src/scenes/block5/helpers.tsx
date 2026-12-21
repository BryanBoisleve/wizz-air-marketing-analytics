// Helpers local to block 5 (implications and end card).
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {C, EASE, FONT} from '../../tokens';
import {useEnter} from '../../components';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** 0 -> 1 over 12 frames from `at` (scene exit). */
export const useExit = (at: number, frames = 12): number => {
  const frame = useCurrentFrame();
  return interpolate(frame, [at, at + frames], [0, 1], {...clamp, easing: EASE.inOut});
};

/** Mono label, uppercase, magenta by default. */
export const MonoLabel: React.FC<{text: string; delay: number; color?: string; size?: number}> = ({
  text,
  delay,
  color = C.accent,
  size = 40,
}) => {
  const p = useEnter(delay, 'snappy');
  return (
    <div
      style={{
        fontFamily: FONT.mono,
        fontSize: size,
        fontWeight: 700,
        letterSpacing: 3,
        textTransform: 'uppercase',
        color,
        opacity: Math.min(1, p * 1.4),
        transform: `translateY(${(1 - p) * 20}px)`,
      }}
    >
      {text}
    </div>
  );
};

/** Text typed letter by letter. Hidden letters keep their space so lines never reflow. */
export const TypedText: React.FC<{
  segments: {text: string; accent?: boolean}[];
  start: number;
  charsPerFrame?: number;
  size: number;
}> = ({segments, start, charsPerFrame = 1.2, size}) => {
  const frame = useCurrentFrame();
  const total = segments.reduce((n, s) => n + s.text.length, 0);
  const typed = Math.max(0, Math.min(total, Math.floor((frame - start) * charsPerFrame)));
  const done = typed >= total;
  const caretOn = frame >= start && (!done || Math.floor((frame - start) / 15) % 2 === 0);
  let idx = 0;
  const nodes: React.ReactNode[] = [];
  segments.forEach((s, si) => {
    for (const ch of s.text) {
      if (idx === typed) nodes.push(<Caret key={`c${idx}`} size={size} on={caretOn} />);
      if (ch === '\n') {
        nodes.push(<br key={`br${idx}`} />);
        idx++;
        continue;
      }
      nodes.push(
        <span
          key={`${si}-${idx}`}
          style={{
            opacity: idx < typed ? 1 : 0,
            color: s.accent ? C.accent : C.ink,
            fontWeight: s.accent ? 700 : 400,
          }}
        >
          {ch}
        </span>,
      );
      idx++;
    }
  });
  if (typed === total) nodes.push(<Caret key="cend" size={size} on={caretOn} />);
  return <div style={{fontFamily: FONT.head, fontSize: size, lineHeight: 1.18, color: C.ink}}>{nodes}</div>;
};

const Caret: React.FC<{size: number; on: boolean}> = ({size, on}) => (
  <span style={{position: 'relative', display: 'inline-block', width: 0, height: size}}>
    <span
      style={{
        position: 'absolute',
        left: 2,
        top: size * 0.08,
        width: 5,
        height: size * 0.95,
        background: C.accent,
        opacity: on ? 1 : 0,
      }}
    />
  </span>
);

/** Abstract sparkline that draws itself (illustrative shape, not data). */
export const Sparkline: React.FC<{points: number[]; start: number; frames?: number; width: number; height: number}> = ({
  points,
  start,
  frames = 36,
  width,
  height,
}) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [start, start + frames], [0, 1], {...clamp, easing: EASE.inOut});
  const pad = 10;
  const xs = points.map((_, i) => pad + (i / (points.length - 1)) * (width - 2 * pad));
  const ys = points.map((v) => pad + (1 - v) * (height - 2 * pad));
  const d = xs.map((x, i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${ys[i].toFixed(1)}`).join(' ');
  const dot = interpolate(frame, [start + frames - 6, start + frames + 4], [0, 1], {...clamp, easing: EASE.outBack});
  return (
    <svg width={width} height={height} style={{overflow: 'visible'}}>
      <line x1={pad} x2={width - pad} y1={height - pad} y2={height - pad} stroke={C.rule} strokeWidth={2} />
      <path
        d={d}
        fill="none"
        stroke={C.accent}
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - t}
      />
      <circle cx={xs[xs.length - 1]} cy={ys[ys.length - 1]} r={10 * dot} fill={C.accent} />
    </svg>
  );
};

/** Small down arrow glyph. */
export const DownArrow: React.FC<{size: number; color?: string}> = ({size, color = C.accent}) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path d="M12 3 V19 M5 13 L12 20 L19 13" fill="none" stroke={color} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
