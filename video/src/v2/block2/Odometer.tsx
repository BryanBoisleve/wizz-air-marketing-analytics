// Odometer number: each digit is a column that rolls upward and lands, left columns first.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {C, EASE, FONT} from '../../tokens';
import {prog} from '../shared';

const LH = 1.12;

export const Odometer: React.FC<{
  value: string;
  from?: string;
  start: number;
  dur?: number;
  size: number;
  color?: string;
  font?: string;
}> = ({value, from, start, dur = 30, size, color = C.ink, font = FONT.black}) => {
  const frame = useCurrentFrame();
  const fromStr = from ?? value.replace(/\d/g, '0');
  const chars = value.split('');
  const digitIdx = chars.map((ch, i) => (/\d/.test(ch) ? i : -1)).filter((i) => i >= 0);
  const nD = digitIdx.length;
  return (
    <span style={{display: 'inline-flex', fontFamily: font, fontSize: size, color, lineHeight: LH, height: `${LH}em`, verticalAlign: 'bottom'}}>
      {chars.map((ch, i) => {
        if (!/\d/.test(ch)) {
          return (
            <span key={i} style={{display: 'inline-block'}}>
              {ch}
            </span>
          );
        }
        const k = digitIdx.indexOf(i);
        const fromD = Number(fromStr[i]) || 0;
        const toD = Number(ch);
        const spins = 1 + k; // the right-hand columns spin more
        const end = start + dur * 0.55 + (k / Math.max(1, nD - 1)) * dur * 0.45;
        const t = prog(frame, start, end, EASE.out);
        const travel = (((toD - fromD) % 10) + 10) % 10 + 10 * spins;
        const pos = fromD + travel * t;
        const base = Math.floor(pos + 1e-6);
        const frac = Math.max(0, pos - base);
        return (
          <span key={i} style={{position: 'relative', display: 'inline-block', width: '0.68em', height: `${LH}em`, overflow: 'hidden'}}>
            {[0, 1].map((o) => (
              <span
                key={o}
                style={{position: 'absolute', left: 0, right: 0, textAlign: 'center', top: `${((o - frac) * LH).toFixed(4)}em`, opacity: o === 0 ? 1 - frac * 0.6 : 0.4 + frac * 0.6}}
              >
                {(base + o) % 10}
              </span>
            ))}
          </span>
        );
      })}
    </span>
  );
};
