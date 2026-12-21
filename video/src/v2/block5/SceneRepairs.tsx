// Scene B (cream): three full-width repair bars stack from the bottom; the camera rises one level per repair,
// then pulls back on the whole stack. Bar 1 is born from the magenta screen of scene A (shared element).
import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {C, EASE, FONT, H, SIZE, W} from '../../tokens';
import {Bg, CamKey, Camera, CL, DotGrid, Letters, Punch, prog, useDrift} from '../shared';
import {useEnter} from '../../components';
import {Odometer} from './parts';
import {T} from './t';

const BAR_H = 300;
const STEP = 330;
const BAR_X0 = -260;
const BAR_W = W + 520;
const barTop = (i: number) => 1700 - i * STEP;
const camAt = (i: number) => barTop(i) + BAR_H / 2 - 80;

// Overview: all three bars, slightly zoomed out.
export const OVERVIEW = {y: 1462, s: 0.8};

export const REPAIR_KEYS: CamKey[] = [
  {at: 0, x: W / 2, y: camAt(0), s: 1},
  // each repair holds while it is spoken; the camera rises slowly on "Then," and "And finally"
  {at: T.bar2 - 34, x: W / 2, y: camAt(0), s: 1},
  {at: T.bar2 - 24, x: W / 2, y: camAt(0) + 22, s: 1}, // anticipation: a small dip before rising
  {at: T.bar2 + 14, x: W / 2, y: camAt(1), s: 1},
  {at: T.bar3 - 34, x: W / 2, y: camAt(1), s: 1},
  {at: T.bar3 - 24, x: W / 2, y: camAt(1) + 22, s: 1},
  {at: T.bar3 + 14, x: W / 2, y: camAt(2), s: 1},
  {at: T.overview, x: W / 2, y: camAt(2), s: 1},
  {at: T.overview + 30, x: W / 2, y: OVERVIEW.y, s: OVERVIEW.s},
];

/** Screen position of a world point at the overview camera (for the iris that follows). */
export const overviewScreen = (wx: number, wy: number) => ({x: W / 2 + (wx - W / 2) * OVERVIEW.s, y: H / 2 + (wy - OVERVIEW.y) * OVERVIEW.s});
export const NUM_WORLD = {x: 250, y: barTop(0) + BAR_H / 2};

// Contrast rule: cream text on magenta and on ink, ink text (magenta key words) on cream.
type BarDef = {n: string; bg: string; fg: string; num: string; at: number; numAt: number; edge?: boolean; wipe: 'collapse' | 'right' | 'diag'};
const BARS: BarDef[] = [
  {n: '1', bg: C.accent, fg: C.cream, num: C.cream, at: T.bar1, numAt: T.s2 + 18, wipe: 'collapse'},
  {n: '2', bg: C.ink, fg: C.cream, num: C.cream, at: T.bar2, numAt: T.bar2 + 4, wipe: 'right'},
  {n: '3', bg: C.cream, fg: C.ink, num: C.accent, at: T.bar3, numAt: T.bar3 + 4, edge: true, wipe: 'diag'},
];
/** Frames before its cue at which a bar starts to wipe in (slow, glued to the camera move). */
const WIPE_LEAD = 22;

/** Giant numeral: outline first, then fills. */
const BigNum: React.FC<{n: string; color: string; at: number}> = ({n, color, at}) => {
  const frame = useCurrentFrame();
  const fill = prog(frame, at + 8, at + 20, EASE.inOut);
  return (
    <Punch at={at}>
      <div
        style={{
          fontFamily: FONT.black,
          fontSize: 250,
          lineHeight: 1,
          color: 'transparent',
          WebkitTextStroke: `5px ${color}`,
          position: 'relative',
        }}
      >
        {n}
        <span style={{position: 'absolute', left: 0, top: 0, color, clipPath: `inset(${(1 - fill) * 100}% 0 0 0)`}}>{n}</span>
      </div>
    </Punch>
  );
};

const BarContent: React.FC<{i: number; d: BarDef}> = ({i, d}) => {
  const t0 = d.at + 4;
  const sub = useEnter(t0 + 16, 'snappy');
  return (
    <div style={{position: 'absolute', left: 120 - BAR_X0, top: 0, height: BAR_H, display: 'flex', alignItems: 'center', gap: 70}}>
      <div style={{width: 230, display: 'flex', justifyContent: 'center'}}>
        <BigNum n={d.n} color={d.num} at={d.numAt} />
      </div>
      <div style={{display: 'flex', flexDirection: 'column', gap: 14, color: d.fg}}>
        {i === 0 ? (
          <>
            <Letters text="Cancellations, refunds" at={t0 + 2} size={76} color={d.fg} font={FONT.head} every={0.7} style={{fontWeight: 700}} />
            <Letters text="and customer service" at={t0 + 10} size={76} color={d.fg} font={FONT.head} every={0.7} style={{fontWeight: 700}} />
            <div style={{display: 'flex', alignItems: 'flex-end', gap: 16, opacity: Math.min(1, sub * 1.4), transform: `translateY(${(1 - sub) * 24}px)`, marginTop: 4}}>
              <Odometer value="31.1" at={t0 + 18} size={60} color={C.cream} />
              <span style={{fontFamily: FONT.head, fontSize: 52, lineHeight: 1.2}}>% of Wizz Air review content after Covid</span>
            </div>
          </>
        ) : null}
        {i === 1 ? (
          <>
            <Letters text="Delays and waiting" at={t0 + 2} size={104} color={d.fg} font={FONT.black} every={0.9} />
            <div style={{fontFamily: FONT.mono, fontSize: 52, fontWeight: 700, letterSpacing: 3, color: C.cream, opacity: Math.min(1, sub * 1.4), transform: `translateY(${(1 - sub) * 24}px)`}}>
              THEN
            </div>
          </>
        ) : null}
        {i === 2 ? (
          <>
            <Letters text="Baggage and boarding fees" at={t0 + 2} size={88} color={d.fg} font={FONT.head} every={0.7} style={{fontWeight: 700}} />
            <div style={{fontFamily: FONT.head, fontSize: 54, color: C.ink, opacity: Math.min(1, sub * 1.4), transform: `translateY(${(1 - sub) * 24}px)`}}>
              Clear rules <span style={{fontWeight: 700, color: C.accent}}>before purchase</span>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
};

const Bar: React.FC<{i: number; d: BarDef}> = ({i, d}) => {
  const frame = useCurrentFrame();
  const drift = useDrift(4, `bar${i}`);
  const top = barTop(i);
  let clip = 'none';
  let rectTop = top;
  let rectH = BAR_H;
  let rectX = BAR_X0;
  let rectW = BAR_W;
  let contentO = 1;
  if (d.wipe === 'collapse') {
    // starts as the full screen (camera at level 0, scale 1), collapses into the bar
    const p = interpolate(frame, [T.s2, T.s2 + 16, T.s2 + 22], [0, 1.03, 1], {...CL, easing: EASE.out});
    const fullTop = camAt(0) - H / 2;
    rectTop = fullTop + (top - fullTop) * p;
    rectH = H + (BAR_H - H) * p;
    rectX = 0 + (BAR_X0 - 0) * Math.min(1, p);
    rectW = W + (BAR_W - W) * Math.min(1, p);
    contentO = prog(frame, T.s2 + 10, T.s2 + 16, EASE.out);
  } else if (d.wipe === 'right') {
    const p = prog(frame, d.at - WIPE_LEAD, d.at + 10, EASE.inOut);
    // reveal from the right edge of the screen (the bar overhangs the screen by -BAR_X0 on each side)
    clip = `inset(0 0 0 ${((1 - p) * (W - BAR_X0)).toFixed(1)}px)`;
  } else {
    const p = prog(frame, d.at - WIPE_LEAD, d.at + 12, EASE.inOut);
    const a = (p * 1.3 * BAR_W).toFixed(1);
    const b = (p * 1.3 * BAR_W - 0.3 * BAR_W).toFixed(1);
    clip = `polygon(0 0, ${a}px 0, ${b}px 100%, 0 100%)`;
  }
  return (
    <div
      style={{
        position: 'absolute',
        left: rectX,
        top: rectTop,
        transform: `translateY(${drift.y * (i === 0 ? prog(frame, T.s2 + 22, T.s2 + 40) : 1)}px)`,
        width: rectW,
        height: rectH,
        background: d.bg,
        clipPath: clip,
        boxShadow: d.edge ? `inset 0 5px 0 ${C.ink}, inset 0 -5px 0 ${C.ink}, 0 24px 50px ${C.ink}22` : `0 24px 50px ${C.ink}22`,
        overflow: 'hidden',
      }}
    >
      <div style={{position: 'absolute', left: BAR_X0 - rectX, top: top - rectTop, width: BAR_W, height: BAR_H, opacity: contentO}}>
        <div style={{position: 'absolute', right: 260, top: -40, fontFamily: FONT.black, fontSize: 420, lineHeight: 1, color: d.fg, opacity: 0.07}}>{d.n}</div>
        <BarContent i={i} d={d} />
      </div>
    </div>
  );
};

export const SceneRepairs: React.FC = () => {
  const frame = useCurrentFrame();
  const head = prog(frame, T.s2 + 12, T.s2 + 24, EASE.out);
  return (
    <AbsoluteFill>
      <Bg color={C.cream}>
        <DotGrid />
      </Bg>
      <Camera keys={REPAIR_KEYS} worldW={W} worldH={2400}>
        {BARS.map((d, i) => (frame >= d.at - WIPE_LEAD - 2 || i === 0 ? <Bar key={d.n} i={i} d={d} /> : null))}
      </Camera>
      <div style={{position: 'absolute', left: 120, top: 84, display: 'flex', alignItems: 'center', gap: 22, opacity: head, transform: `translateY(${(1 - head) * -20}px)`}}>
        <div style={{width: 72, height: 10, background: C.accent}} />
        <div style={{fontFamily: FONT.mono, fontWeight: 700, fontSize: SIZE.secondary + 4, letterSpacing: 4, color: C.ink}}>REPAIR FIRST, IN THIS ORDER</div>
      </div>
    </AbsoluteFill>
  );
};
