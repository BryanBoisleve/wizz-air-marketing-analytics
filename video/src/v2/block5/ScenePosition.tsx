// Scene C (magenta): the positioning statement typed in a big cream panel that tilts in,
// "keeps its word" gets a marker sweep, three chips pop around it and orbit slightly.
import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {C, EASE, FONT, W} from '../../tokens';
import {Bg, CL, DotGrid, Letters, Watermark, prog, useDrift} from '../shared';
import {T} from './t';

const TYPE_SIZE = 104;
const SEGMENTS: {text: string; mark?: boolean}[] = [{text: 'The low-cost airline\nthat '}, {text: 'keeps its word', mark: true}, {text: '.'}];
const CPF = 1.25; // characters per frame

const Typed: React.FC = () => {
  const frame = useCurrentFrame();
  const total = SEGMENTS.reduce((n, s) => n + s.text.length, 0);
  const typed = Math.max(0, Math.min(total, Math.floor((frame - T.type) * CPF)));
  const done = typed >= total;
  const caretOn = frame >= T.type - 10 && (!done || Math.floor((frame - T.type) / 14) % 2 === 0);
  const mark = prog(frame, T.word, T.word + 12, EASE.inOut);
  let idx = 0;
  const caret = (k: string) => (
    <span key={k} style={{position: 'relative', display: 'inline-block', width: 0, height: TYPE_SIZE}}>
      <span style={{position: 'absolute', left: 3, top: TYPE_SIZE * 0.1, width: 7, height: TYPE_SIZE * 0.92, background: C.accent, opacity: caretOn ? 1 : 0}} />
    </span>
  );
  const out: React.ReactNode[] = [];
  SEGMENTS.forEach((s, si) => {
    const chars: React.ReactNode[] = [];
    let j = 0;
    for (const ch of s.text) {
      if (idx === typed) chars.push(caret(`c${idx}`));
      if (ch === '\n') {
        chars.push(<br key={`br${idx}`} />);
        idx++;
        continue;
      }
      chars.push(
        <span key={`${si}-${idx}`} style={{opacity: idx < typed ? 1 : 0, color: s.mark && (j + 0.5) / s.text.length < mark ? C.cream : undefined}}>
          {ch}
        </span>,
      );
      idx++;
      j++;
    }
    if (s.mark) {
      out.push(
        <span key={`m${si}`} style={{position: 'relative', display: 'inline-block'}}>
          <span
            style={{
              position: 'absolute',
              left: -12,
              right: -4,
              top: TYPE_SIZE * 0.08,
              bottom: -TYPE_SIZE * 0.04,
              background: C.accent,
              borderRadius: 10,
              transform: `scaleX(${mark}) skewX(-8deg)`,
              transformOrigin: 'left center',
            }}
          />
          <span style={{position: 'relative'}}>{chars}</span>
        </span>,
      );
    } else {
      out.push(<React.Fragment key={`s${si}`}>{chars}</React.Fragment>);
    }
  });
  if (done) out.push(caret('cend'));
  return <div style={{fontFamily: FONT.head, fontWeight: 700, fontSize: TYPE_SIZE, lineHeight: 1.22, color: C.ink, whiteSpace: 'pre'}}>{out}</div>;
};

const CHIPS: {text: string; x: number; y: number; phase: number}[] = [
  {text: 'Low prices', x: 330, y: 228, phase: 0},
  {text: 'Clear rules', x: 1600, y: 240, phase: 2.1},
  {text: 'Quick help when a flight changes', x: W / 2, y: 900, phase: 4.2},
];

const Chip: React.FC<{c: (typeof CHIPS)[number]; i: number}> = ({c, i}) => {
  const frame = useCurrentFrame();
  const at = T.chips + i * 7;
  const t = frame - at;
  const s = t < 0 ? 0 : interpolate(t, [0, 6, 12], [0.4, 1.06, 1], {...CL, easing: EASE.out});
  const o = interpolate(t, [0, 4], [0, 1], CL);
  const a = frame / 38 + c.phase;
  const ox = Math.cos(a) * 14;
  const oy = Math.sin(a) * 9;
  return (
    <div
      style={{
        position: 'absolute',
        left: c.x,
        top: c.y,
        transform: `translate(-50%, -50%) translate(${ox}px, ${oy}px) scale(${s})`,
        opacity: o,
        display: 'flex',
        alignItems: 'center',
        gap: 18,
        padding: '18px 38px',
        borderRadius: 999,
        background: C.ink,
        color: C.cream,
        fontFamily: FONT.head,
        fontWeight: 700,
        fontSize: 46,
        whiteSpace: 'nowrap',
        boxShadow: `0 18px 40px ${C.ink}55`,
      }}
    >
      <span style={{width: 18, height: 18, borderRadius: 9, background: C.pink}} />
      {c.text}
    </div>
  );
};

export const ScenePosition: React.FC = () => {
  const frame = useCurrentFrame();
  const panel = prog(frame, T.panel, T.panel + 22, EASE.out);
  const pop = interpolate(frame, [T.panel + 14, T.panel + 20, T.panel + 28], [0.985, 1.02, 1], {...CL, easing: EASE.out});
  const drift = useDrift(6, 'panel');
  return (
    <AbsoluteFill>
      <Bg color={C.accent}>
        <DotGrid dark opacity={0.45} />
        <Watermark text="KEEPS ITS WORD" dark y={600} speed={1.4} />
      </Bg>
      <div style={{position: 'absolute', left: 120, top: 84}}>
        <Letters text="THE POSITIONING THAT CAN BECOME CREDIBLE" at={T.s3 + 6} size={42} color={C.cream} font={FONT.mono} every={0.8} style={{fontWeight: 700, letterSpacing: 3}} />
      </div>
      <AbsoluteFill style={{perspective: 1600, alignItems: 'center', justifyContent: 'center'}}>
        <div
          style={{
            width: 1360,
            height: 420,
            boxSizing: 'border-box',
            padding: '64px 84px',
            marginTop: 60,
            background: C.cream,
            borderRadius: 18,
            boxShadow: `0 40px 90px ${C.ink}66`,
            opacity: Math.min(1, panel * 2),
            transform: `translate(${drift.x}px, ${drift.y + (1 - panel) * 260}px) rotateX(${(1 - panel) * 38}deg) scale(${pop})`,
            transformOrigin: 'center bottom',
          }}
        >
          <Typed />
        </div>
      </AbsoluteFill>
      {CHIPS.map((c, i) => (
        <Chip key={c.text} c={c} i={i} />
      ))}
    </AbsoluteFill>
  );
};
