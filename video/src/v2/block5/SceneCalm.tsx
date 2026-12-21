// Scene E (ink, calm): the caveat fades up in large type and holds to the last frame;
// a single magenta arrow draws itself when the voice says "they all point in the same direction".
import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {C, EASE, FONT, W} from '../../tokens';
import {Bg, CL, DotGrid, prog} from '../shared';
import {LINE_IN, T} from './t';

// Cream on ink only; "not proof." is underlined by a magenta stroke (a shape, not text colour).
const LINES: {text: string; color: string; under?: boolean}[] = [
  {text: 'Signals from', color: C.cream},
  {text: 'self-selected reviews,', color: C.cream},
  {text: 'not proof.', color: C.cream, under: true},
];
const SIZE_L = 112;

const Line: React.FC<{text: string; color: string; at: number; under?: boolean}> = ({text, color, at, under}) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at, at + 26, EASE.out);
  const u = under ? prog(frame, at + 22, at + 40, EASE.inOut) : 0;
  return (
    <div style={{overflow: 'hidden', paddingBottom: 22, position: 'relative'}}>
      <div
        style={{
          fontFamily: FONT.black,
          fontSize: SIZE_L,
          lineHeight: 1.08,
          color,
          whiteSpace: 'nowrap',
          opacity: p,
          transform: `translateY(${(1 - p) * 70}px)`,
          filter: `blur(${(1 - p) * 6}px)`,
        }}
      >
        {text}
      </div>
      {under ? <div style={{position: 'absolute', left: 0, bottom: 6, width: 640, height: 12, background: C.accent, borderRadius: 4, transform: `scaleX(${u})`, transformOrigin: 'left center'}} /> : null}
    </div>
  );
};

export const SceneCalm: React.FC = () => {
  const frame = useCurrentFrame();
  // very slow push-in: something always moves, nothing demands attention
  const push = interpolate(frame, [LINE_IN, T.end], [1, 1.035], {...CL, easing: EASE.out});
  const arrow = prog(frame, T.arrow, T.arrow + 30, EASE.inOut);
  const head = prog(frame, T.arrow + 24, T.arrow + 34, EASE.outBack);
  const cap = prog(frame, T.arrow + 8, T.arrow + 26, EASE.out);
  const AX = 120;
  const AW = 980;
  const AY = 852;
  return (
    <AbsoluteFill>
      <Bg color={C.ink}>
        <DotGrid dark opacity={0.4} speed={0.15} />
      </Bg>
      <AbsoluteFill style={{transform: `scale(${push})`, transformOrigin: '20% 50%'}}>
        <div style={{position: 'absolute', left: 120, top: 250}}>
          {LINES.map((l, i) => (
            <Line key={l.text} text={l.text} color={l.color} under={l.under} at={LINE_IN + i * 10} />
          ))}
        </div>
        <svg width={W} height={200} style={{position: 'absolute', left: 0, top: AY - 100}}>
          {arrow > 0.002 ? <line x1={AX} y1={100} x2={AX + AW * arrow} y2={100} stroke={C.accent} strokeWidth={10} strokeLinecap="round" /> : null}
          <g transform={`translate(${AX + AW * arrow}, 100) scale(${head})`}>
            <path d="M -34 -30 L 4 0 L -34 30" fill="none" stroke={C.accent} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
        <div style={{position: 'absolute', left: AX + AW + 60, top: AY - 24, fontFamily: FONT.mono, fontWeight: 700, fontSize: 40, letterSpacing: 3, color: C.cream, opacity: cap, transform: `translateX(${(1 - cap) * -20}px)`}}>
          SAME DIRECTION
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
