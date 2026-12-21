// Scene D: three near full-screen question cards (ink, magenta, cream), each entering with a
// different 3D move timed to the spoken question, then flying away in a cascade.
import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {C, EASE, FONT} from '../../tokens';
import {CL, prog} from '../shared';
import {F, alpha, sp} from './cues';

// mark: key word highlighted with a magenta bar behind cream text (no magenta text on ink)
type Seg = {t: string; mark?: boolean};
type Card = {bg: string; fg: string; num: string; lines: Seg[][]};

const CARDS: Card[] = [
  {bg: C.ink, fg: C.cream, num: C.cream, lines: [[{t: 'Where does'}], [{t: 'Wizz Air', mark: true}, {t: ' stand'}], [{t: 'against its'}], [{t: 'competitors?'}]]},
  {bg: C.accent, fg: C.cream, num: C.cream, lines: [[{t: 'What drives'}], [{t: 'passenger'}], [{t: 'satisfaction?'}]]},
  {bg: C.cream, fg: C.ink, num: C.ink, lines: [[{t: 'What can'}], [{t: 'the brand'}], [{t: 'credibly'}], [{t: 'promise?'}]]},
];

const INSET = 50;
const CW = 1920 - 2 * INSET;
const CH = 1080 - 2 * INSET;
const TXT = 96;

const Line: React.FC<{segs: Seg[]; at: number; color: string}> = ({segs, at, color}) => {
  const frame = useCurrentFrame();
  const p = sp(frame, at, 'snappy');
  return (
    <div style={{overflow: 'hidden', height: TXT * 1.12}}>
      <div style={{fontFamily: FONT.black, fontSize: TXT, lineHeight: 1.12, color, whiteSpace: 'pre', transform: `translateY(${(1 - p) * 105}%)`}}>
        {segs.map((s, k) => (
          <span key={k} style={s.mark ? {color, boxShadow: `inset 0 -26px 0 ${C.accent}`} : {color}}>
            {s.t}
          </span>
        ))}
      </div>
    </div>
  );
};

const QuestionCard: React.FC<{i: number}> = ({i}) => {
  const frame = useCurrentFrame();
  const card = CARDS[i];
  const at = F.q[i];
  if (frame < at) return null;
  const p = sp(frame, at, 'pop');
  // entrance: 1 = door swinging shut (rotateY), 2 = flap rising (rotateX), 3 = diagonal wipe
  let enter = '';
  let clip: string | undefined;
  let origin = 'center center';
  if (i === 0) {
    origin = 'left center';
    enter = `rotateY(${(1 - p) * -96}deg)`;
  } else if (i === 1) {
    origin = 'center bottom';
    enter = `rotateX(${(1 - p) * -94}deg)`;
  } else {
    const w = prog(frame, at, at + 14, EASE.inOut);
    clip = `polygon(0 0, ${(w * 135).toFixed(2)}% 0, ${(w * 135 - 35).toFixed(2)}% 100%, 0 100%)`;
    enter = `scale(${interpolate(frame - at, [0, 10, 20], [1.06, 0.99, 1], {...CL, easing: EASE.out})})`;
  }
  // recede when the next card lands
  const next = F.q[i + 1];
  const r = next !== undefined ? sp(frame, next, 'soft') : 0;
  const recede = `translateY(${-34 * r}px) scale(${1 - 0.06 * r})`;
  // fly away in a cascade (top card first), with a small anticipation dip
  const k = frame - (F.fly + (2 - i) * 6);
  const fy = interpolate(k, [0, 6, 26], [0, 30, -1500], {...CL, easing: EASE.inOut});
  const fx = interpolate(k, [0, 26], [0, (i - 1) * 320], {...CL, easing: EASE.inOut});
  const fr = interpolate(k, [0, 26], [0, -14 + i * 7], {...CL, easing: EASE.inOut});
  const fry = interpolate(k, [0, 26], [0, 28], {...CL, easing: EASE.inOut});
  if (k > 27) return null;
  const numFill = prog(frame, at + 8, at + 22, EASE.out);
  const numIn = sp(frame, at + 4, 'pop');
  return (
    <div
      style={{
        position: 'absolute',
        left: INSET,
        top: INSET,
        width: CW,
        height: CH,
        borderRadius: 40,
        overflow: 'hidden',
        background: card.bg,
        boxShadow: `0 40px 90px ${alpha(C.ink, 0.45)}`,
        transformOrigin: origin,
        transform: `translate(${fx}px, ${fy}px) rotate(${fr}deg) rotateX(${fry}deg) ${recede} ${enter}`,
        clipPath: clip,
        zIndex: i,
      }}
    >
      <div style={{position: 'absolute', left: 90, top: 70, fontFamily: FONT.mono, fontSize: 40, color: card.bg === C.accent ? C.cream : alpha(card.fg, 0.7), fontWeight: card.bg === C.accent ? 700 : 400, letterSpacing: 4}}>
        QUESTION {i + 1} / 3
      </div>
      <div
        style={{
          position: 'absolute',
          left: 110,
          top: 150,
          width: 520,
          textAlign: 'center',
          fontFamily: FONT.black,
          fontSize: 640,
          lineHeight: 1,
          color: alpha(card.num, numFill),
          WebkitTextStroke: `8px ${card.num}`,
          transform: `scale(${0.6 + 0.4 * numIn})`,
        }}
      >
        {i + 1}
      </div>
      <div style={{position: 'absolute', left: 720, top: CH / 2 - (card.lines.length * TXT * 1.12) / 2}}>
        {card.lines.map((l, k2) => (
          <Line key={k2} segs={l} at={at + 6 + k2 * 9} color={card.fg} />
        ))}
      </div>
      {r > 0.01 ? <div style={{position: 'absolute', inset: 0, background: C.ink, opacity: 0.4 * r}} /> : null}
    </div>
  );
};

export const QuestionCards: React.FC = () => (
  <div style={{position: 'absolute', inset: 0, perspective: 2600}}>
    {CARDS.map((_, i) => (
      <QuestionCard key={i} i={i} />
    ))}
  </div>
);
