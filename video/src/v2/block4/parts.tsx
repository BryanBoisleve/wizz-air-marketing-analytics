// Block 4 V2 helpers: odometer numbers, weather/strike pictograms, tab glyphs.
import React from 'react';
import {spring, useCurrentFrame} from 'remotion';
import {C, FONT, FPS} from '../../tokens';

/** Spring progress helper (frame-based, never linear). */
export const sp = (frame: number, at: number, cfg: {damping: number; stiffness: number; mass?: number}): number =>
  spring({frame: frame - at, fps: FPS, config: {mass: 1, ...cfg}});

const ROLL = {damping: 15, stiffness: 70};

/**
 * Number that rolls like an odometer: each digit is a vertical strip that slides into place,
 * with a slight overshoot. Non-digit characters (".", " ", "%") are static and fade in.
 */
export const Odometer: React.FC<{value: string; at: number; size: number; color: string; stagger?: number}> = ({value, at, size, color, stagger = 3}) => {
  const frame = useCurrentFrame();
  const chars = value.split('');
  let digitIndex = 0;
  return (
    <div style={{display: 'inline-flex', fontFamily: FONT.black, fontSize: size, lineHeight: 1, color, whiteSpace: 'pre'}}>
      {chars.map((ch, i) => {
        const fade = Math.min(1, Math.max(0, (frame - at) / 6));
        if (!/[0-9]/.test(ch)) {
          return (
            <span key={i} style={{opacity: fade}}>
              {ch}
            </span>
          );
        }
        const d = Number(ch);
        const k = digitIndex++;
        const p = sp(frame, at + k * stagger, ROLL);
        const target = 10 + d; // roll through one full cycle before landing
        const pos = target * p;
        return (
          <span key={i} style={{position: 'relative', display: 'inline-block', overflow: 'hidden', height: size, opacity: fade}}>
            <span style={{visibility: 'hidden'}}>0</span>
            <span style={{position: 'absolute', left: 0, right: 0, top: 0, textAlign: 'center', transform: `translateY(${-pos * size}px)`}}>
              {Array.from({length: 20}, (_, j) => (
                <span key={j} style={{display: 'block', height: size}}>
                  {j % 10}
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </div>
  );
};

/** Sun, cloud with bolt and strike sign made of simple strokes. */
export const Sun: React.FC<{color: string}> = ({color}) => (
  <g>
    <circle r={22} fill="none" stroke={color} strokeWidth={5} />
    {Array.from({length: 8}).map((_, i) => {
      const a = (i * Math.PI) / 4;
      return <line key={i} x1={Math.cos(a) * 32} y1={Math.sin(a) * 32} x2={Math.cos(a) * 44} y2={Math.sin(a) * 44} stroke={color} strokeWidth={5} strokeLinecap="round" />;
    })}
  </g>
);

export const Cloud: React.FC<{color: string}> = ({color}) => (
  <g>
    <path
      d="M -40 14 A 18 18 0 0 1 -30 -16 A 24 24 0 0 1 14 -24 A 20 20 0 0 1 42 2 A 14 14 0 0 1 36 14 Z"
      fill="none"
      stroke={color}
      strokeWidth={5}
      strokeLinejoin="round"
    />
    <path d="M 2 18 L -8 36 L 4 36 L -4 54" fill="none" stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

export const Strike: React.FC<{color: string}> = ({color}) => (
  <g>
    <rect x={-34} y={-44} width={68} height={44} rx={4} fill="none" stroke={color} strokeWidth={5} />
    <line x1={0} y1={0} x2={0} y2={48} stroke={color} strokeWidth={5} strokeLinecap="round" />
    <line x1={0} y1={-35} x2={0} y2={-19} stroke={color} strokeWidth={6} strokeLinecap="round" />
    <circle cx={0} cy={-10} r={3.5} fill={color} />
  </g>
);

/** Tiny abstract glyph for each dashboard tab (no screenshot: just shapes). */
export const TabGlyph: React.FC<{index: number; color: string; accent: string}> = ({index, color, accent}) => {
  const box: React.CSSProperties = {position: 'relative', width: 200, height: 80};
  const abs = (s: React.CSSProperties): React.CSSProperties => ({position: 'absolute', ...s});
  if (index === 0) {
    // market overview: bars
    return (
      <div style={box}>
        {[34, 58, 26, 74, 46].map((h, i) => (
          <div key={i} style={abs({left: i * 40, bottom: 0, width: 26, height: h, background: i === 3 ? accent : color, borderRadius: 3})} />
        ))}
      </div>
    );
  }
  if (index === 1) {
    // positioning: scatter
    return (
      <div style={box}>
        {[
          [10, 50],
          [60, 20],
          [110, 44],
          [150, 10],
          [176, 56],
        ].map(([x, y], i) => (
          <div key={i} style={abs({left: x, top: y, width: 20, height: 20, borderRadius: 10, background: i === 2 ? accent : color})} />
        ))}
      </div>
    );
  }
  if (index === 2) {
    // topics and drivers: bubbles
    return (
      <div style={box}>
        <div style={abs({left: 6, top: 30, width: 40, height: 40, borderRadius: 20, border: `4px solid ${color}`})} />
        <div style={abs({left: 60, top: 4, width: 72, height: 72, borderRadius: 36, background: accent})} />
        <div style={abs({left: 146, top: 36, width: 30, height: 30, borderRadius: 15, border: `4px solid ${color}`})} />
      </div>
    );
  }
  if (index === 3) {
    // head-to-head: two opposing bars
    return (
      <div style={box}>
        <div style={abs({left: 96, top: 10, width: 4, height: 60, background: color})} />
        <div style={abs({left: 16, top: 14, width: 78, height: 22, background: accent, borderRadius: 3})} />
        <div style={abs({left: 102, top: 44, width: 60, height: 22, background: color, borderRadius: 3})} />
      </div>
    );
  }
  if (index === 4) {
    // simulation: slider
    return (
      <div style={box}>
        <div style={abs({left: 0, top: 36, width: 200, height: 8, borderRadius: 4, background: color, opacity: 0.5})} />
        <div style={abs({left: 0, top: 36, width: 120, height: 8, borderRadius: 4, background: accent})} />
        <div style={abs({left: 104, top: 22, width: 36, height: 36, borderRadius: 18, background: color})} />
      </div>
    );
  }
  // notes for users: text lines
  return (
    <div style={box}>
      {[180, 150, 170, 90].map((w, i) => (
        <div key={i} style={abs({left: 0, top: 6 + i * 20, width: w, height: 8, borderRadius: 4, background: i === 0 ? accent : color})} />
      ))}
    </div>
  );
};
