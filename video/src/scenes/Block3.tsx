// Block 3: Findings, the position. Four beats: kinetic phrase, 1.9 vs 3.5, 89 % + ranking ladder, dumbbell.
import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {C, EASE, FONT, MARGIN_X, SIZE, STAGGER} from '../tokens';
import {cue} from '../timing';
import {Counter, useEnter, WordReveal} from '../components';
import {AIRLINES, Group} from './block3/data';

const B = 3;
const OUT = 12; // transition length in frames
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const groupColor = (g: Group): string => (g === 'focal' ? C.accent : g === 'low_cost' ? C.blue : C.grey);

/** 1 -> 0 between `at` and `at + OUT`. */
const useExit = (at: number): number => {
  const frame = useCurrentFrame();
  return interpolate(frame, [at, at + OUT], [1, 0], {...clamp, easing: EASE.inOut});
};

/** Progress 0 -> 1 eased over `frames` starting at `start`. */
const useProgress = (start: number, frames: number): number => {
  const frame = useCurrentFrame();
  return interpolate(frame, [start, start + frames], [0, 1], {...clamp, easing: EASE.out});
};

const Kicker: React.FC<{x: number; y: number; opacity?: number; children: React.ReactNode}> = ({x, y, opacity = 1, children}) => (
  <div style={{position: 'absolute', left: x, top: y, fontFamily: FONT.head, fontSize: SIZE.secondary, color: C.muted, opacity}}>
    {children}
  </div>
);

/* ---------- Scene 1: "The picture is clear." ---------- */
const S1: React.FC = () => {
  const frame = useCurrentFrame();
  const outAt = cue(B, 1.5) - OUT;
  const exit = useExit(outAt);
  if (frame > outAt + OUT) return null;
  return (
    <AbsoluteFill style={{opacity: exit, transform: `translateY(${(1 - exit) * -30}px)`}}>
      <div style={{position: 'absolute', left: MARGIN_X, top: 360}}>
        <WordReveal text="The picture is clear." delay={cue(B, 0)} every={5} size={SIZE.big} accentWords={['clear']} />
      </div>
    </AbsoluteFill>
  );
};

/* ---------- Scene 2: 1.9 vs 3.5 on a 0-10 scale ---------- */
const BAR_X = 600;
const BAR_W = 800;
const PX = BAR_W / 10;
const ROW1 = 250;
const ROW2 = 470;
const BAR_H = 100;

const RatingRow: React.FC<{y: number; label: React.ReactNode; value: number; color: string; start: number}> = ({y, label, value, color, start}) => {
  const enter = useEnter(start, 'soft');
  const grow = useProgress(start + 4, 40);
  return (
    <>
      <div
        style={{
          position: 'absolute', left: MARGIN_X, top: y, width: 440, height: BAR_H, display: 'flex', alignItems: 'center',
          fontFamily: FONT.head, fontWeight: 700, fontSize: SIZE.secondary, lineHeight: 1.15, color: C.ink,
          opacity: Math.min(1, enter * 1.4), transform: `translateX(${(1 - enter) * -30}px)`,
        }}
      >
        {label}
      </div>
      <div style={{position: 'absolute', left: BAR_X, top: y, width: BAR_W, height: BAR_H, background: C.rule, opacity: Math.min(1, enter * 1.4)}} />
      <div style={{position: 'absolute', left: BAR_X, top: y, width: value * PX * grow, height: BAR_H, background: color}} />
      <div
        style={{
          position: 'absolute', left: BAR_X + BAR_W + 40, top: y, height: BAR_H, display: 'flex', alignItems: 'center', gap: 16,
          opacity: Math.min(1, enter * 1.4),
        }}
      >
        <Counter to={value} start={start + 4} frames={40} decimals={1} size={SIZE.big} color={color} />
        <span style={{fontFamily: FONT.head, fontWeight: 700, fontSize: SIZE.secondary, color: C.muted}}>/ 10</span>
      </div>
    </>
  );
};

const S2: React.FC = () => {
  const frame = useCurrentFrame();
  const inAt = cue(B, 1.5);
  const outAt = cue(B, 8) - 10;
  const exit = useExit(outAt);
  const kick = useEnter(inAt, 'soft');
  const brStart = cue(B, 7.0);
  const br = useProgress(brStart, 14);
  const brLabel = useEnter(brStart + 8, 'pop');
  if (frame < inAt - 1 || frame > outAt + OUT) return null;
  const x1 = BAR_X + 1.9 * PX;
  const x2 = BAR_X + 3.5 * PX;
  const yb = (ROW1 + BAR_H + ROW2) / 2;
  const ticks = [0, 2, 4, 6, 8, 10];
  return (
    <AbsoluteFill style={{opacity: exit, transform: `translateY(${(1 - exit) * -30}px)`}}>
      <Kicker x={MARGIN_X} y={130} opacity={Math.min(1, kick * 1.4)}>Mean rating out of 10, Economy reviews since mid-2021</Kicker>
      <RatingRow y={ROW1} label={<span>Wizz Air<br />since mid-2021</span>} value={1.9} color={C.accent} start={cue(B, 2.0)} />
      <RatingRow y={ROW2} label={<span>Low-cost<br />competitors</span>} value={3.5} color={C.blue} start={cue(B, 5.8)} />
      {/* Scale */}
      <div style={{opacity: Math.min(1, kick * 1.4)}}>
        {ticks.map((t) => (
          <React.Fragment key={t}>
            <div style={{position: 'absolute', left: BAR_X + t * PX - 1, top: ROW2 + BAR_H + 8, width: 2, height: 14, background: C.muted}} />
            <div style={{position: 'absolute', left: BAR_X + t * PX - 40, width: 80, top: ROW2 + BAR_H + 26, textAlign: 'center', fontFamily: FONT.head, fontSize: SIZE.caption, color: C.muted}}>
              {t}
            </div>
          </React.Fragment>
        ))}
      </div>
      {/* Gap bracket */}
      <svg width={1920} height={1080} style={{position: 'absolute', left: 0, top: 0, opacity: br > 0.01 ? 1 : 0}}>
        <line x1={x1} y1={ROW1 + BAR_H} x2={x1} y2={ROW1 + BAR_H + (yb - ROW1 - BAR_H) * br} stroke={C.ink} strokeWidth={3} strokeDasharray="6 6" />
        <line x1={x2} y1={ROW2} x2={x2} y2={ROW2 - (ROW2 - yb) * br} stroke={C.ink} strokeWidth={3} strokeDasharray="6 6" />
        <line x1={x1} y1={yb} x2={x1 + (x2 - x1) * br} y2={yb} stroke={C.accent} strokeWidth={5} />
        <line x1={x1} y1={yb - 16} x2={x1} y2={yb + 16} stroke={C.accent} strokeWidth={5} opacity={br > 0 ? 1 : 0} />
        <line x1={x2} y1={yb - 16} x2={x2} y2={yb + 16} stroke={C.accent} strokeWidth={5} opacity={br > 0.95 ? 1 : 0} />
      </svg>
      <div
        style={{
          position: 'absolute', left: x2 + 28, top: yb - 40, height: 80, display: 'flex', alignItems: 'center',
          fontFamily: FONT.black, fontSize: SIZE.main, color: C.accent,
          opacity: Math.min(1, brLabel * 1.4), transform: `scale(${0.7 + 0.3 * brLabel})`, transformOrigin: 'left center',
        }}
      >
        -1.6
      </div>
    </AbsoluteFill>
  );
};

/* ---------- Scene 3: 89 % dot grid, then ranking ladder ---------- */
const GRID_X = MARGIN_X;
const GRID_Y = 200;
const PITCH = 60;
const DOT = 46;
const MINI = 0.45;

const DotGrid: React.FC<{start: number}> = ({start}) => {
  const frame = useCurrentFrame();
  return (
    <>
      {Array.from({length: 100}, (_, i) => {
        const r = Math.floor(i / 10);
        const c = i % 10;
        const filled = i < 89;
        const t = filled ? interpolate(frame, [start + (r + c) * 1.5, start + (r + c) * 1.5 + 8], [0, 1], {...clamp, easing: EASE.outBack}) : 0;
        return (
          <div key={i} style={{position: 'absolute', left: c * PITCH, top: r * PITCH, width: DOT, height: DOT, borderRadius: DOT / 2, border: `3px solid ${C.rule}`, boxSizing: 'border-box'}}>
            {filled ? (
              <div style={{position: 'absolute', left: -3, top: -3, width: DOT, height: DOT, borderRadius: DOT / 2, background: C.accent, transform: `scale(${t})`}} />
            ) : null}
          </div>
        );
      })}
    </>
  );
};

const LAD_X = 640;
const LAD_Y = 200;
const RUNG = 48;
const LAD_BAR_X = 1110;
const LAD_BAR_PX = 980; // px per unit share (0..1)

const RANKED = [...AIRLINES].sort((a, b) => b.postSatisfied - a.postSatisfied);
const WIZZ_RANK = RANKED.findIndex((a) => a.group === 'focal') + 1;
const ordinal = (n: number): string => {
  const s = n % 100 >= 11 && n % 100 <= 13 ? 'th' : n % 10 === 1 ? 'st' : n % 10 === 2 ? 'nd' : n % 10 === 3 ? 'rd' : 'th';
  return `${n}${s}`;
};

const Rung: React.FC<{i: number; start: number; highlightAt: number}> = ({i, start, highlightAt}) => {
  const a = RANKED[i];
  const isW = a.group === 'focal';
  const enter = useEnter(start + i * STAGGER, 'snappy');
  const grow = useProgress(start + i * STAGGER + 4, 20);
  const hlP = useProgress(highlightAt, 12);
  const hl = isW ? hlP : 0;
  const y = LAD_Y + i * RUNG;
  const col = groupColor(a.group);
  return (
    <div style={{position: 'absolute', left: 0, top: y, width: 1920, height: RUNG, opacity: Math.min(1, enter * 1.4), transform: `translateX(${(1 - enter) * 40}px)`}}>
      {isW ? <div style={{position: 'absolute', left: LAD_X - 16, top: 2, width: 1800 - LAD_X + 16, height: RUNG - 4, background: C.pink, opacity: hl, borderRadius: 6}} /> : null}
      <div style={{position: 'absolute', left: LAD_X, top: 0, width: 50, height: RUNG, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', fontFamily: FONT.head, fontWeight: 700, fontSize: 30, color: isW ? C.accent : C.muted}}>
        {i + 1}
      </div>
      <div style={{position: 'absolute', left: LAD_X + 70, top: 0, height: RUNG, display: 'flex', alignItems: 'center', fontFamily: FONT.head, fontWeight: isW ? 700 : 400, fontSize: 30, color: isW ? C.accent : C.ink}}>
        {a.airline}
      </div>
      <div style={{position: 'absolute', left: LAD_BAR_X, top: (RUNG - 24) / 2, width: a.postSatisfied * LAD_BAR_PX * grow, height: 24, background: col, borderRadius: 3}} />
    </div>
  );
};

const S3: React.FC = () => {
  const frame = useCurrentFrame();
  const inAt = cue(B, 8);
  const fillAt = cue(B, 8.3);
  const asideAt = cue(B, 11.2);
  const ladderAt = cue(B, 11.6);
  const rankAt = cue(B, 12.6);
  const outAt = cue(B, 14.5) - OUT;
  const enter = useEnter(inAt + 2, 'soft');
  const exit = useExit(outAt);
  const aside = useProgress(asideAt, 16);
  const labelOut = useExit(asideAt);
  const label = useEnter(fillAt + 6, 'soft');
  const mini = useEnter(asideAt + 10, 'soft');
  const ladderKick = useEnter(ladderAt + 4, 'soft');
  const rank = useEnter(rankAt, 'pop');
  if (frame < inAt - 1 || frame > outAt + OUT) return null;
  const scale = 1 - (1 - MINI) * aside;
  return (
    <AbsoluteFill style={{opacity: exit, transform: `translateY(${(1 - exit) * -30}px)`}}>
      {/* Kickers */}
      <Kicker x={MARGIN_X} y={110} opacity={Math.min(1, enter * 1.4) * labelOut}>Wizz Air Economy reviews since mid-2021</Kicker>
      <Kicker x={LAD_X - 16} y={110} opacity={Math.min(1, ladderKick * 1.4)}>Share of satisfied passengers since mid-2021</Kicker>
      <div style={{position: 'absolute', right: MARGIN_X, top: 116, display: 'flex', alignItems: 'center', gap: 12, fontFamily: FONT.head, fontSize: 30, color: C.muted, opacity: Math.min(1, ladderKick * 1.4)}}>
        <span style={{width: 22, height: 22, background: C.blue, borderRadius: 3}} />
        <span>low-cost</span>
        <span style={{width: 12}} />
        <span style={{width: 22, height: 22, background: C.grey, borderRadius: 3}} />
        <span>network</span>
      </div>

      {/* Grid: full size, then moves aside (scales down from its top-left corner) */}
      <div style={{position: 'absolute', left: GRID_X, top: GRID_Y, width: 10 * PITCH, height: 10 * PITCH, transform: `scale(${scale})`, transformOrigin: 'top left', opacity: Math.min(1, enter * 1.4)}}>
        <DotGrid start={fillAt} />
      </div>

      {/* Big label next to the full grid */}
      <div style={{position: 'absolute', left: 860, top: 250, opacity: Math.min(1, label * 1.4) * labelOut, transform: `translateY(${(1 - label) * 30}px)`}}>
        <div style={{lineHeight: 1}}>
          <Counter to={89} start={fillAt + 6} frames={30} size={SIZE.hero} suffix=" %" />
        </div>
        <div style={{fontFamily: FONT.black, fontSize: SIZE.main, color: C.ink, marginTop: 20}}>dissatisfied</div>
        <div style={{fontFamily: FONT.head, fontSize: SIZE.secondary, color: C.muted, marginTop: 16}}>rating of 4 or less out of 10</div>
      </div>

      {/* Caption under the mini grid */}
      <div style={{position: 'absolute', left: GRID_X, top: GRID_Y + 10 * PITCH * MINI + 16, fontFamily: FONT.head, fontWeight: 700, fontSize: SIZE.secondary, color: C.accent, opacity: Math.min(1, mini * 1.4)}}>
        89 % dissatisfied
      </div>

      {/* Rank callout */}
      <div style={{position: 'absolute', left: GRID_X, top: 580, opacity: Math.min(1, rank * 1.4), transform: `scale(${0.8 + 0.2 * rank})`, transformOrigin: 'left top'}}>
        <div style={{fontFamily: FONT.black, fontSize: SIZE.big, color: C.accent, lineHeight: 1}}>{ordinal(WIZZ_RANK)}</div>
        <div style={{fontFamily: FONT.black, fontSize: SIZE.main, color: C.ink, marginTop: 8}}>of {RANKED.length}</div>
      </div>

      {/* Ladder */}
      {frame >= ladderAt - 1 ? RANKED.map((_, i) => <Rung key={i} i={i} start={ladderAt} highlightAt={rankAt} />) : null}
    </AbsoluteFill>
  );
};

/* ---------- Scene 4: dumbbell, mean rating before / after Covid ---------- */
const DB_Y = 190;
const DB_ROW = 48;
const AX_X = 600;
const AX_MAX = 7;
const AX_PX = 1080 / AX_MAX;
const ax = (v: number): number => AX_X + v * AX_PX;

const DB_ROWS = [
  ...AIRLINES.filter((a) => a.group !== 'focal').sort((a, b) => b.preMean - a.preMean),
  ...AIRLINES.filter((a) => a.group === 'focal'),
];

const DumbRow: React.FC<{i: number; start: number}> = ({i, start}) => {
  const frame = useCurrentFrame();
  const a = DB_ROWS[i];
  const isW = a.group === 'focal';
  const col = groupColor(a.group);
  const t0 = start + i * 6;
  const name = useEnter(t0 - 4, 'soft');
  const draw = useProgress(t0, 16);
  const cy = DB_Y + i * DB_ROW + DB_ROW / 2;
  const xl = ax(Math.min(a.preMean, a.postMean));
  const xr = ax(Math.max(a.preMean, a.postMean));
  const preIsLeft = a.preMean <= a.postMean;
  const popL = interpolate(frame, [t0, t0 + 8], [0, 1], {...clamp, easing: EASE.outBack});
  const popR = interpolate(frame, [t0 + 14, t0 + 22], [0, 1], {...clamp, easing: EASE.outBack});
  const dot = (x: number, pre: boolean, s: number) =>
    pre ? (
      <circle cx={x} cy={cy} r={11 * s} fill={C.cream} stroke={col} strokeWidth={4} />
    ) : (
      <circle cx={x} cy={cy} r={12 * s} fill={col} />
    );
  return (
    <>
      <div
        style={{
          position: 'absolute', left: MARGIN_X, top: cy - DB_ROW / 2, height: DB_ROW, display: 'flex', alignItems: 'center',
          fontFamily: FONT.head, fontSize: 32, fontWeight: isW ? 700 : 400, color: isW ? C.accent : C.ink, opacity: Math.min(1, name * 1.4),
        }}
      >
        {a.airline}
      </div>
      <svg width={1920} height={1080} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
        <line x1={xl} y1={cy} x2={xl + (xr - xl) * draw} y2={cy} stroke={col} strokeWidth={isW ? 6 : 4} opacity={draw > 0 ? 1 : 0} />
        {dot(xl, preIsLeft, popL)}
        {dot(xr, !preIsLeft, popR)}
      </svg>
    </>
  );
};

const S4: React.FC = () => {
  const frame = useCurrentFrame();
  const inAt = cue(B, 14.5);
  const rowsAt = cue(B, 14.8);
  const labelAt = Math.max(cue(B, 18.0), rowsAt + (DB_ROWS.length - 1) * 6 + 24);
  const head = useEnter(inAt, 'soft');
  const label = useEnter(labelAt, 'soft');
  if (frame < inAt - 1) return null;
  const wizz = DB_ROWS[DB_ROWS.length - 1];
  const wy = DB_Y + (DB_ROWS.length - 1) * DB_ROW + DB_ROW / 2;
  const axY = DB_Y + DB_ROWS.length * DB_ROW + 10;
  const ho = Math.min(1, head * 1.4);
  return (
    <AbsoluteFill>
      <Kicker x={MARGIN_X} y={110} opacity={ho}>Mean rating out of 10, before and after Covid</Kicker>
      {/* Legend */}
      <div style={{position: 'absolute', right: MARGIN_X, top: 110, display: 'flex', alignItems: 'center', gap: 16, fontFamily: FONT.head, fontSize: SIZE.caption, color: C.muted, opacity: ho}}>
        <svg width={28} height={28}><circle cx={14} cy={14} r={10} fill={C.cream} stroke={C.muted} strokeWidth={4} /></svg>
        <span>before Covid</span>
        <span style={{width: 24}} />
        <svg width={28} height={28}><circle cx={14} cy={14} r={11} fill={C.muted} /></svg>
        <span>since mid-2021</span>
      </div>
      {/* Wizz row band */}
      <div style={{position: 'absolute', left: MARGIN_X - 16, top: wy - DB_ROW / 2 + 2, width: 1920 - 2 * MARGIN_X + 32, height: DB_ROW - 4, background: C.pink, borderRadius: 6, opacity: Math.min(1, label * 1.4) * 0.8}} />
      {/* Axis */}
      <svg width={1920} height={1080} style={{position: 'absolute', left: 0, top: 0, opacity: ho}}>
        {Array.from({length: AX_MAX + 1}, (_, v) => (
          <line key={v} x1={ax(v)} y1={DB_Y - 6} x2={ax(v)} y2={axY} stroke={C.rule} strokeWidth={2} />
        ))}
      </svg>
      {Array.from({length: AX_MAX + 1}, (_, v) => (
        <div key={v} style={{position: 'absolute', left: ax(v) - 30, width: 60, top: axY + 4, textAlign: 'center', fontFamily: FONT.head, fontSize: 30, color: C.muted, opacity: ho}}>
          {v}
        </div>
      ))}
      {DB_ROWS.map((_, i) => (
        <DumbRow key={i} i={i} start={rowsAt} />
      ))}
      {/* Wizz label */}
      <div
        style={{
          position: 'absolute', left: ax(wizz.preMean) + 34, top: wy - 30, height: 60, display: 'flex', alignItems: 'center',
          fontFamily: FONT.head, fontWeight: 700, fontSize: SIZE.secondary, color: C.accent,
          opacity: Math.min(1, label * 1.4), transform: `translateX(${(1 - label) * 24}px)`,
        }}
      >
        {wizz.preMean.toFixed(1)} before, {wizz.postMean.toFixed(1)} after
      </div>
    </AbsoluteFill>
  );
};

export const Block3: React.FC = () => (
  <AbsoluteFill>
    <S1 />
    <S2 />
    <S3 />
    <S4 />
  </AbsoluteFill>
);
