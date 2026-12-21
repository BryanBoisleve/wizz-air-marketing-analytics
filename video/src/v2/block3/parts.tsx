// Helpers for Block 3 V2: odometer numerals, slam letters, screen shake, ranking order.
import React from 'react';
import {interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, FONT} from '../../tokens';
import {CL} from '../shared';
import {AIRLINES, AirlineRow, Group} from '../../scenes/block3/data';

export const groupColor = (g: Group): string => (g === 'focal' ? C.accent : g === 'low_cost' ? C.blue : C.grey);

/** Ranking on the share of satisfied passengers since mid-2021 (from satisfaction_shares.csv). */
export const RANKED: AirlineRow[] = [...AIRLINES].sort((a, b) => b.postSatisfied - a.postSatisfied);
export const WIZZ_RANK = RANKED.findIndex((a) => a.group === 'focal') + 1;
export const WIZZ = AIRLINES.find((a) => a.group === 'focal') as AirlineRow;

export const ordinal = (n: number): string => {
  const s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : n % 10 === 1 ? 'st' : n % 10 === 2 ? 'nd' : n % 10 === 3 ? 'rd' : 'th';
  return `${n}${s}`;
};

/** Screen shake that decays after `at` (amplitude in px). */
export const shake = (frame: number, at: number, amp = 4): {x: number; y: number} => {
  const t = frame - at;
  if (t < 0 || t > 16) return {x: 0, y: 0};
  const a = amp * Math.exp(-t / 4);
  return {x: a * Math.sin(t * 2.7), y: a * Math.cos(t * 3.3)};
};

/** Odometer numeral: every digit rolls in its own column and lands with a spring. */
export const Odometer: React.FC<{text: string; at: number; size: number; color: string; cycles?: number}> = ({text, at, size, color, cycles = 1}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  let digitIndex = 0;
  return (
    <div style={{display: 'flex', fontFamily: FONT.black, fontSize: size, lineHeight: 1, color, height: size}}>
      {text.split('').map((ch, i) => {
        if (!/[0-9]/.test(ch)) {
          const w = ch === '.' ? 0.34 : ch === ' ' ? 0.2 : 0.86;
          return (
            <span key={i} style={{display: 'inline-block', width: size * w, textAlign: 'center'}}>
              {ch}
            </span>
          );
        }
        const d = Number(ch);
        const k = digitIndex++;
        const p = spring({frame: frame - at - k * 3, fps, config: {damping: 13, stiffness: 110, mass: 0.9}});
        const target = cycles * 10 + d;
        const v = p * target;
        const n = target + 2;
        return (
          <span key={i} style={{display: 'inline-block', width: size * 0.7, height: size, overflow: 'hidden', position: 'relative'}}>
            <span style={{position: 'absolute', left: 0, top: 0, width: '100%', transform: `translateY(${-v * size}px)`}}>
              {Array.from({length: n}, (_, j) => (
                <span key={j} style={{display: 'block', height: size, textAlign: 'center'}}>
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

/** Letters that slam in one by one (scale down from big, quick overshoot). */
export const Slam: React.FC<{text: string; at: number; size: number; color: string; every?: number; accentFrom?: number; accent?: string}> = ({
  text,
  at,
  size,
  color,
  every = 1.6,
  accentFrom = 999,
  accent = C.accent,
}) => {
  const frame = useCurrentFrame();
  return (
    <div style={{fontFamily: FONT.black, fontSize: size, lineHeight: 1, whiteSpace: 'pre', display: 'flex'}}>
      {text.split('').map((ch, i) => {
        const t = frame - at - i * every;
        const s = interpolate(t, [0, 5, 9], [1.7, 0.95, 1], CL);
        const o = interpolate(t, [0, 3], [0, 1], CL);
        const y = interpolate(t, [0, 5], [-size * 0.25, 0], CL);
        return (
          <span key={i} style={{display: 'inline-block', opacity: o, transform: `translateY(${y}px) scale(${s})`, color: i >= accentFrom ? accent : color}}>
            {ch === ' ' ? ' ' : ch}
          </span>
        );
      })}
    </div>
  );
};
