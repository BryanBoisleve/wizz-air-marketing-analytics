// Scene E: a wall of abstract review cards streams in on a tilted plane (three parallax layers),
// caption "What passengers wrote", then a calm held frame.
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {noise2D} from '@remotion/noise';
import {C, EASE, FONT} from '../../tokens';
import {DotGrid, Letters, prog} from '../shared';
import {F, alpha, sp} from './cues';

const STAR = 'M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z';
const RC_W = 400;
const RC_H = 230;

const Stars: React.FC<{n: number}> = ({n}) => (
  <svg width={5 * 36} height={34} viewBox="0 0 150 24">
    {Array.from({length: 5}, (_, k) => (
      <path key={k} d={STAR} transform={`translate(${k * 30},0)`} fill={k < n ? C.cream : alpha(C.cream, 0.18)} />
    ))}
  </svg>
);

const ReviewCard: React.FC<{x: number; y: number; n: number; lines: number[]; tone: number}> = ({x, y, n, lines, tone}) => (
  <div
    style={{
      position: 'absolute',
      left: x,
      top: y,
      width: RC_W,
      height: RC_H,
      boxSizing: 'border-box',
      padding: '28px 32px',
      borderRadius: 22,
      background: alpha(C.cream, tone),
      border: `2px solid ${alpha(C.cream, 0.14)}`,
      boxShadow: `0 24px 50px ${alpha(C.ink, 0.6)}`,
    }}
  >
    <Stars n={n} />
    {lines.map((w, k) => (
      <div key={k} style={{marginTop: k ? 16 : 26, width: `${w * 100}%`, height: 16, borderRadius: 8, background: alpha(C.cream, 0.2)}} />
    ))}
  </div>
);

const LW = [
  [0.92, 0.78, 0.55],
  [0.84, 0.95, 0.62],
  [0.9, 0.7, 0.8],
  [0.8, 0.92, 0.5],
  [0.95, 0.74, 0.6],
  [0.86, 0.9, 0.66],
];
const STARS = [1, 2, 1, 1, 3, 1, 2, 1, 1, 4, 1, 2];

type Layer = {speed: number; tone: number; scale: number; opacity: number; cols: number[]; rows: number; dy: number};
const LAYERS: Layer[] = [
  {speed: 0.6, tone: 0.05, scale: 0.78, opacity: 0.45, cols: [-120, 560, 1240, 1920], rows: 2, dy: 60},
  {speed: 1.0, tone: 0.08, scale: 0.92, opacity: 0.7, cols: [150, 700, 1250, 1800], rows: 2, dy: 330},
  {speed: 1.5, tone: 0.11, scale: 1.0, opacity: 1, cols: [-60, 520, 1100, 1680], rows: 2, dy: 140},
];

export const ReviewWall: React.FC = () => {
  const frame = useCurrentFrame();
  const s = prog(frame, F.revIn, F.revIn + 100, EASE.out);
  const cap = sp(frame, F.caption - 4, 'snappy');
  const settle = 1 - s;
  const calm = prog(frame, F.end - 60, F.end - 30, EASE.inOut);
  return (
    <AbsoluteFill style={{background: C.ink}}>
      <DotGrid dark opacity={0.3} speed={0.15} />
      <AbsoluteFill style={{perspective: 1600, perspectiveOrigin: '50% 30%'}}>
        <div style={{position: 'absolute', left: -340, top: -420, width: 2600, height: 1900, transform: `rotateX(30deg) rotateZ(-9deg)`}}>
          {LAYERS.map((L, li) => {
            // secondary drift fades out so the last second holds still
            const drift = noise2D('rw' + li, frame / 120, 0) * 6 * (1 - calm);
            const ty = settle * 1600 * L.speed + drift;
            let idx = 0;
            return (
              <div key={li} style={{position: 'absolute', inset: 0, opacity: L.opacity, transform: `translateY(${ty}px) scale(${L.scale})`}}>
                {L.cols.map((cx, ci) =>
                  Array.from({length: L.rows}, (_, ri) => {
                    const k = li * 11 + idx++;
                    return (
                      <ReviewCard
                        key={`${ci}-${ri}`}
                        x={cx}
                        y={L.dy + ri * (RC_H + 360) + (ci % 2) * 170}
                        n={STARS[k % STARS.length]}
                        lines={LW[k % LW.length]}
                        tone={L.tone}
                      />
                    );
                  }),
                )}
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
      {/* vignette so the caption reads */}
      <AbsoluteFill style={{background: `radial-gradient(ellipse at 50% 52%, ${alpha(C.ink, 0.85)} 0%, ${alpha(C.ink, 0.55)} 38%, ${alpha(C.ink, 0)} 72%)`}} />
      {frame >= F.caption - 4 ? (
        <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
          <div
            style={{
              padding: '44px 70px 50px',
              borderRadius: 30,
              background: C.ink,
              border: `2px solid ${alpha(C.cream, 0.2)}`,
              boxShadow: `0 40px 90px ${alpha(C.ink, 0.8)}`,
              transform: `scale(${0.9 + 0.1 * cap})`,
              opacity: Math.min(1, cap * 1.6),
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 18,
            }}
          >
            <Letters text="FROM THE REVIEWS" at={F.caption} size={40} font={FONT.mono} color={alpha(C.cream, 0.7)} every={0.8} style={{letterSpacing: 6}} />
            <Letters text="What passengers wrote" at={F.caption + 6} size={104} color={C.cream} every={1.4} />
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
