// Scene C (magenta): the positioning statement typed in a big cream panel that tilts in,
// typed in step with the voice ("the low-cost airline" ... "keeps its word"), then "keeps its word" gets a marker sweep.
import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {C, EASE, FONT} from '../../tokens';
import {Bg, CL, DotGrid, Letters, prog, useDrift} from '../shared';
import {T} from './t';

const TYPE_SIZE = 104;
const SEGMENTS: {text: string; mark?: boolean}[] = [{text: 'The low-cost airline\nthat '}, {text: 'keeps its word', mark: true}, {text: '.'}];
const HEAD_LEN = SEGMENTS[0].text.length; // "The low-cost airline\nthat " is typed while the voice says it
const TAIL_FRAMES = 20; // "keeps its word." is typed as it is spoken

/** Characters typed at a frame: the head between T.type and T.word, the tail from T.word. */
const typedAt = (frame: number, total: number): number => {
  const head = interpolate(frame, [T.type, T.word - 2], [0, HEAD_LEN], CL);
  const tail = interpolate(frame, [T.word - 2, T.word - 2 + TAIL_FRAMES], [0, total - HEAD_LEN], CL);
  return Math.floor(head + tail + 1e-6);
};

const Typed: React.FC = () => {
  const frame = useCurrentFrame();
  const total = SEGMENTS.reduce((n, s) => n + s.text.length, 0);
  const typed = typedAt(frame, total);
  const done = typed >= total;
  // the caret blinks in the empty panel while the voice leads in, stays solid while typing, blinks again at the end
  const typing = typed > 0 && !done;
  const caretOn = frame >= T.panel + 22 && (typing || Math.floor((frame - T.panel) / 14) % 2 === 0);
  // the marker sweeps just behind the last typed letters, done about 1 s before the doors close
  const mark = prog(frame, T.word + 10, T.word + 24, EASE.inOut);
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

export const ScenePosition: React.FC = () => {
  const frame = useCurrentFrame();
  const panel = prog(frame, T.panel, T.panel + 22, EASE.out);
  const pop = interpolate(frame, [T.panel + 14, T.panel + 20, T.panel + 28], [0.985, 1.02, 1], {...CL, easing: EASE.out});
  const drift = useDrift(6, 'panel');
  return (
    <AbsoluteFill>
      <Bg color={C.accent}>
        <DotGrid dark opacity={0.45} />
      </Bg>
      <div style={{position: 'absolute', left: 120, top: 84}}>
        <Letters text="POSITIONING" at={T.s3 + 6} size={42} color={C.cream} font={FONT.mono} every={0.8} style={{fontWeight: 700, letterSpacing: 3}} />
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
    </AbsoluteFill>
  );
};
