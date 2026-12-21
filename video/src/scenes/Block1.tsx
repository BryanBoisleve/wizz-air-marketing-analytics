// Block 1: Problem. Summer 2022, departures board, growth vs reputation,
// the three questions, then the review corpus.
import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, EASE, FONT, MARGIN_X, SIZE, SPRING, STAGGER, W} from '../tokens';
import {blockFrames, cue} from '../timing';
import {useEnter} from '../components';

const B = 1;
const T = (s: number) => cue(B, s);
const OUT = 12; // frames for an outgoing transition

/** Progress 0 -> 1 of an exit starting at `at`. */
const useExit = (at: number): number => {
  const frame = useCurrentFrame();
  return interpolate(frame, [at, at + OUT], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE.inOut});
};

/** Renders children only inside [from, to). */
const Window: React.FC<{from: number; to: number; children: React.ReactNode}> = ({from, to, children}) => {
  const frame = useCurrentFrame();
  if (frame < from || frame >= to) return null;
  return <>{children}</>;
};

// ---------------------------------------------------------------------------
// 1. "Summer 2022" hero, then a small mono label top-left for the rest of the block.
// ---------------------------------------------------------------------------
const HeroWord: React.FC<{delay: number; color: string; children: React.ReactNode}> = ({delay, color, children}) => {
  const p = useEnter(delay, 'snappy');
  return (
    <span style={{display: 'inline-block', color, opacity: Math.min(1, p * 1.5), transform: `translateY(${(1 - p) * 60}px)`}}>
      {children}
    </span>
  );
};

const SummerTitle: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const shrinkAt = T(0.95);
  const p = spring({frame: frame - shrinkAt, fps, config: SPRING.soft});
  // Hero: centred, then flies towards the label position and fades.
  const heroOpacity = interpolate(p, [0, 0.55], [1, 0], {extrapolateRight: 'clamp'});
  const labelOpacity = interpolate(p, [0.35, 0.9], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const scale = interpolate(p, [0, 1], [1, 0.18]);
  const tx = interpolate(p, [0, 1], [0, -700]);
  const ty = interpolate(p, [0, 1], [0, -410]);
  return (
    <>
      {heroOpacity > 0.001 ? (
        <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', paddingBottom: 120, opacity: heroOpacity}}>
          <div
            style={{
              fontFamily: FONT.black,
              fontSize: SIZE.hero,
              lineHeight: 1,
              display: 'flex',
              columnGap: SIZE.hero * 0.28,
              transform: `translate(${tx}px, ${ty}px) scale(${scale})`,
            }}
          >
            <HeroWord delay={T(0)} color={C.ink}>Summer</HeroWord>
            <HeroWord delay={T(0) + 8} color={C.accent}>2022</HeroWord>
          </div>
        </AbsoluteFill>
      ) : null}
      <div
        style={{
          position: 'absolute',
          left: MARGIN_X,
          top: 52,
          fontFamily: FONT.mono,
          fontSize: SIZE.secondary,
          color: C.muted,
          letterSpacing: 2,
          opacity: labelOpacity,
          transform: `translateY(${(1 - labelOpacity) * 10}px)`,
        }}
      >
        SUMMER <span style={{color: C.accent}}>2022</span>
      </div>
    </>
  );
};

// ---------------------------------------------------------------------------
// 2. Departures board (built in code) + abstract queue.
// ---------------------------------------------------------------------------
const ROWS = [
  {time: '06:10', code: 'XX 101', city: 'Budapest'},
  {time: '07:25', code: 'XX 215', city: 'Warsaw'},
  {time: '08:40', code: 'XX 342', city: 'Bucharest'},
  {time: '09:55', code: 'XX 418', city: 'Vienna'},
  {time: '11:20', code: 'XX 527', city: 'Sofia'},
  {time: '12:35', code: 'XX 603', city: 'Gdansk'},
  {time: '14:05', code: 'XX 784', city: 'Naples'},
];
const ROW_H = 62;
const COLS = [200, 240, 440, 360]; // time, flight, destination, status
const BOARD_W = 1400;
const BOARD_TOP = 140;

const BOARD_IN = T(1.2);
const ROWS_IN = BOARD_IN + 8;
const FLIP_AT = T(2.1);
const FLIP_EVERY = 7;
const QUEUE_IN = T(2.4);
const BOARD_OUT = T(5.3);

const StatusCell: React.FC<{flipAt: number}> = ({flipAt}) => {
  const p = useEnter(flipAt, 'snappy');
  const cellStyle: React.CSSProperties = {position: 'absolute', left: 0, top: 0, height: ROW_H, display: 'flex', alignItems: 'center'};
  return (
    <div style={{position: 'relative', width: COLS[3], height: ROW_H, overflow: 'hidden'}}>
      <div style={{...cellStyle, color: C.cream, opacity: 1 - p, transform: `translateY(${-p * ROW_H * 0.6}px) scaleY(${1 - p * 0.6})`}}>ON TIME</div>
      <div
        style={{
          ...cellStyle,
          color: C.accent,
          fontWeight: 700,
          opacity: Math.min(1, p * 1.4),
          transform: `translateY(${(1 - p) * ROW_H * 0.6}px) scaleY(${0.4 + p * 0.6})`,
        }}
      >
        CANCELLED
      </div>
    </div>
  );
};

const BoardRow: React.FC<{i: number}> = ({i}) => {
  const r = ROWS[i];
  const p = useEnter(ROWS_IN + i * STAGGER, 'soft');
  return (
    <div
      style={{
        display: 'flex',
        height: ROW_H,
        alignItems: 'center',
        borderTop: `2px solid ${C.muted}`,
        opacity: Math.min(1, p * 1.4),
        transform: `translateX(${(1 - p) * 40}px)`,
      }}
    >
      <div style={{width: COLS[0]}}>{r.time}</div>
      <div style={{width: COLS[1]}}>{r.code}</div>
      <div style={{width: COLS[2]}}>{r.city.toUpperCase()}</div>
      <StatusCell flipAt={FLIP_AT + i * FLIP_EVERY} />
    </div>
  );
};

const Pawn: React.FC<{i: number}> = ({i}) => {
  const p = useEnter(QUEUE_IN + i * STAGGER, 'soft');
  const x = i * 78;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        bottom: 0,
        width: 52,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
        opacity: Math.min(1, p * 1.5),
        transform: `translateX(${(1 - p) * 260}px)`,
      }}
    >
      <div style={{width: 30, height: 30, borderRadius: 15, background: C.muted}} />
      <div style={{width: 50, height: 52, borderRadius: '18px 18px 8px 8px', background: C.muted}} />
    </div>
  );
};

const Board: React.FC = () => {
  const enter = useEnter(BOARD_IN, 'soft');
  const exit = useExit(BOARD_OUT);
  const left = (W - BOARD_W) / 2;
  return (
    <AbsoluteFill style={{opacity: Math.min(1, enter * 1.4) * (1 - exit), transform: `translateY(${(1 - enter) * 40 - exit * 40}px)`}}>
      <div
        style={{
          position: 'absolute',
          left,
          top: BOARD_TOP,
          width: BOARD_W,
          background: C.ink,
          borderRadius: 18,
          padding: '28px 60px 18px',
          boxSizing: 'border-box',
          fontFamily: FONT.mono,
          fontSize: SIZE.secondary,
          color: C.cream,
        }}
      >
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10}}>
          <div style={{fontWeight: 700, letterSpacing: 6}}>DEPARTURES</div>
          <div style={{opacity: 0.6, fontSize: SIZE.caption}}>SUMMER 2022</div>
        </div>
        <div style={{display: 'flex', height: 48, alignItems: 'center', fontSize: SIZE.caption, opacity: 0.55}}>
          <div style={{width: COLS[0]}}>TIME</div>
          <div style={{width: COLS[1]}}>FLIGHT</div>
          <div style={{width: COLS[2]}}>DESTINATION</div>
          <div style={{width: COLS[3]}}>STATUS</div>
        </div>
        {ROWS.map((_, i) => (
          <BoardRow key={i} i={i} />
        ))}
      </div>
      {/* Queue under the board */}
      <div style={{position: 'absolute', left: left + 60, top: 742, width: 10 * 78, height: 92}}>
        {Array.from({length: 10}).map((_, i) => (
          <Pawn key={i} i={i} />
        ))}
      </div>
      <QueueDesk left={left + 60 + 10 * 78 + 20} />
    </AbsoluteFill>
  );
};

const QueueDesk: React.FC<{left: number}> = ({left}) => {
  const p = useEnter(QUEUE_IN, 'soft');
  return (
    <div style={{position: 'absolute', left, top: 742, height: 92, display: 'flex', alignItems: 'flex-end', gap: 24, opacity: Math.min(1, p * 1.4)}}>
      <div style={{width: 200, height: 56, background: C.rule, borderRadius: 8}} />
      <div style={{fontFamily: FONT.mono, fontSize: SIZE.caption, color: C.muted, paddingBottom: 10}}>DESK</div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// 3. Growth line rises, then the reputation line drops (abstract, no data).
// ---------------------------------------------------------------------------
const G_IN = T(5.5);
const G_DROP = T(8.1);
const G_OUT = T(10.8);
const P0 = {x: 220, y: 760};
const P1 = {x: 620, y: 730};
const P2 = {x: 950, y: 480};
const P3 = {x: 1300, y: 290};
const bez = (t: number) => {
  const u = 1 - t;
  const f = (a: number, b: number, c: number, d: number) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
  return {x: f(P0.x, P1.x, P2.x, P3.x), y: f(P0.y, P1.y, P2.y, P3.y)};
};
const GROWTH_PATH = `M${P0.x},${P0.y} C${P1.x},${P1.y} ${P2.x},${P2.y} ${P3.x},${P3.y}`;
const REP_PATH = 'M220,330 C480,320 760,315 900,335 C1040,360 1120,690 1300,770';
const RESTART_X = 900;

const Milestone: React.FC<{t: number; at: number; label: string; dx: number; dy: number}> = ({t, at, label, dx, dy}) => {
  const p = useEnter(at, 'pop');
  const pt = bez(t);
  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: pt.x - 12,
          top: pt.y - 12,
          width: 24,
          height: 24,
          borderRadius: 12,
          background: C.ink,
          transform: `scale(${p})`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: pt.x + dx,
          top: pt.y + dy,
          fontFamily: FONT.head,
          fontSize: SIZE.secondary,
          color: C.muted,
          whiteSpace: 'nowrap',
          opacity: Math.min(1, p * 1.3),
          transform: `translateY(${(1 - p) * 16}px)`,
        }}
      >
        {label}
      </div>
    </>
  );
};

const GrowthDrop: React.FC = () => {
  const frame = useCurrentFrame();
  const exit = useExit(G_OUT);
  const draw = interpolate(frame, [G_IN, G_IN + 45], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE.inOut});
  const drop = interpolate(frame, [G_DROP + 6, G_DROP + 50], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE.inOut});
  const restart = useEnter(G_DROP, 'soft');
  const gLabel = useEnter(G_IN + 40, 'snappy');
  const rLabel = useEnter(G_DROP + 44, 'snappy');
  const base = useEnter(G_IN, 'soft');
  return (
    <AbsoluteFill style={{opacity: 1 - exit, transform: `translateX(${-exit * 60}px)`}}>
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        {/* baseline */}
        <line x1={220} y1={820} x2={220 + 1080 * base} y2={820} stroke={C.rule} strokeWidth={3} />
        {/* restart marker */}
        <line
          x1={RESTART_X}
          x2={RESTART_X}
          y1={820}
          y2={820 - 600 * restart}
          stroke={C.muted}
          strokeWidth={2}
          strokeDasharray="10 12"
          opacity={0.7}
        />
        <path d={GROWTH_PATH} fill="none" stroke={C.ink} strokeWidth={10} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - draw} />
        <path
          d={REP_PATH}
          fill="none"
          stroke={C.accent}
          strokeWidth={10}
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray="1 1"
          strokeDashoffset={1 - drop}
          opacity={drop > 0 ? 1 : 0}
        />
      </svg>
      <Milestone t={0.42} at={G_IN + 26} label="aircraft ordered" dx={-300} dy={-78} />
      <Milestone t={0.78} at={G_IN + 34} label="bases opened" dx={24} dy={10} />
      <div
        style={{
          position: 'absolute',
          left: RESTART_X - 90,
          top: 180,
          width: 180,
          textAlign: 'center',
          fontFamily: FONT.mono,
          fontSize: SIZE.secondary,
          color: C.muted,
          opacity: restart,
        }}
      >
        restart
      </div>
      <div
        style={{
          position: 'absolute',
          left: 1340,
          top: 290 - 40,
          fontFamily: FONT.black,
          fontSize: SIZE.main,
          color: C.ink,
          opacity: gLabel,
          transform: `translateX(${(1 - gLabel) * 30}px)`,
        }}
      >
        growth
      </div>
      <div
        style={{
          position: 'absolute',
          left: 1340,
          top: 770 - 40,
          fontFamily: FONT.black,
          fontSize: SIZE.main,
          color: C.accent,
          opacity: rLabel,
          transform: `translateX(${(1 - rLabel) * 30}px)`,
        }}
      >
        reputation
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 4. Three questions, one card per question, timed to the words.
// ---------------------------------------------------------------------------
const Q_IN = T(11.0);
const Q_OUT = T(21.9);
const QUESTIONS = [
  {at: T(14.6), lines: ['Where does', 'Wizz Air stand', 'against its', 'competitors?']},
  {at: T(18.1), lines: ['What drives', 'passenger', 'satisfaction?']},
  {at: T(20.4), lines: ['What can', 'the brand', 'credibly', 'promise?']},
];
const CARD_GAP = 40;
const CARD_W = (W - 2 * MARGIN_X - 2 * CARD_GAP) / 3;

const QuestionCard: React.FC<{i: number}> = ({i}) => {
  const q = QUESTIONS[i];
  const p = useEnter(q.at, 'soft');
  const exit = useExit(Q_OUT + i * STAGGER);
  return (
    <div
      style={{
        width: CARD_W,
        height: 540,
        boxSizing: 'border-box',
        padding: '36px 40px',
        border: `3px solid ${C.rule}`,
        borderTop: `8px solid ${C.ink}`,
        borderRadius: 16,
        opacity: Math.min(1, p * 1.4) * (1 - exit),
        transform: `translateY(${(1 - p) * 60}px) translateX(${-exit * 160}px)`,
      }}
    >
      <div style={{fontFamily: FONT.black, fontSize: SIZE.big, color: C.accent, lineHeight: 1}}>{i + 1}</div>
      <div style={{marginTop: 34, fontFamily: FONT.head, fontWeight: 700, fontSize: SIZE.main, lineHeight: 1.15, color: C.ink}}>
        {q.lines.map((l, k) => (
          <div key={k}>{l}</div>
        ))}
      </div>
    </div>
  );
};

const Questions: React.FC = () => {
  const head = useEnter(Q_IN, 'soft');
  const exit = useExit(Q_OUT);
  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          left: MARGIN_X,
          top: 130,
          fontFamily: FONT.head,
          fontSize: SIZE.main,
          color: C.ink,
          opacity: Math.min(1, head * 1.4) * (1 - exit),
          transform: `translateY(${(1 - head) * 30}px)`,
        }}
      >
        The CEO and the CMO ask <span style={{fontWeight: 700}}>three questions</span>
      </div>
      <div style={{position: 'absolute', left: MARGIN_X, top: 250, display: 'flex', gap: CARD_GAP}}>
        {QUESTIONS.map((_, i) => (
          <QuestionCard key={i} i={i} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// 5. "What passengers wrote": a cascade of abstract review cards.
// ---------------------------------------------------------------------------
const R_TITLE = T(22.3);
const R_CARDS = T(22.8);
const REVIEW_STARS = [1, 2, 1, 4, 1, 3, 1, 2];
const LINE_WIDTHS = [
  [0.92, 0.78, 0.86, 0.5],
  [0.84, 0.95, 0.62],
  [0.9, 0.7, 0.88, 0.66],
  [0.8, 0.92, 0.54],
  [0.95, 0.74, 0.82, 0.58],
  [0.86, 0.9, 0.6],
  [0.78, 0.94, 0.7, 0.48],
  [0.9, 0.82, 0.64],
];
const RC_GAP = 40;
const RC_W = (W - 2 * MARGIN_X - 3 * RC_GAP) / 4;
const RC_H = 240;

const Star: React.FC<{filled: boolean}> = ({filled}) => (
  <svg width={34} height={34} viewBox="0 0 24 24">
    <path
      d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"
      fill={filled ? C.ink : C.rule}
    />
  </svg>
);

const ReviewCard: React.FC<{i: number}> = ({i}) => {
  const p = useEnter(R_CARDS + ((i % 4) * 2 + Math.floor(i / 4)) * 5, 'soft');
  const col = i % 4;
  const row = Math.floor(i / 4);
  return (
    <div
      style={{
        position: 'absolute',
        left: MARGIN_X + col * (RC_W + RC_GAP),
        top: 300 + row * (RC_H + 36) + (col % 2) * 22,
        width: RC_W,
        height: RC_H,
        boxSizing: 'border-box',
        padding: '26px 30px',
        background: C.cream,
        border: `3px solid ${C.rule}`,
        borderRadius: 16,
        boxShadow: `0 14px 30px ${C.ink}12`,
        opacity: Math.min(1, p * 1.5),
        transform: `translateX(${(1 - p) * 700}px) rotate(${(1 - p) * 3}deg)`,
      }}
    >
      <div style={{display: 'flex', gap: 4}}>
        {Array.from({length: 5}).map((_, k) => (
          <Star key={k} filled={k < REVIEW_STARS[i]} />
        ))}
      </div>
      <div style={{marginTop: 22, display: 'flex', flexDirection: 'column', gap: 16}}>
        {LINE_WIDTHS[i].map((w, k) => (
          <div key={k} style={{width: `${w * 100}%`, height: 16, borderRadius: 8, background: C.rule}} />
        ))}
      </div>
    </div>
  );
};

const Reviews: React.FC = () => {
  const t = useEnter(R_TITLE, 'soft');
  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          left: MARGIN_X,
          top: 130,
          fontFamily: FONT.black,
          fontSize: SIZE.title,
          color: C.ink,
          opacity: Math.min(1, t * 1.4),
          transform: `translateY(${(1 - t) * 30}px)`,
        }}
      >
        What passengers <span style={{color: C.accent}}>wrote</span>
      </div>
      {REVIEW_STARS.map((_, i) => (
        <ReviewCard key={i} i={i} />
      ))}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
export const Block1: React.FC = () => {
  const end = blockFrames(B);
  return (
    <AbsoluteFill>
      <Window from={BOARD_IN} to={BOARD_OUT + OUT + 1}>
        <Board />
      </Window>
      <Window from={G_IN} to={G_OUT + OUT + 1}>
        <GrowthDrop />
      </Window>
      <Window from={Q_IN} to={Q_OUT + OUT + 3 * STAGGER + 1}>
        <Questions />
      </Window>
      <Window from={R_TITLE} to={end}>
        <Reviews />
      </Window>
      <SummerTitle />
    </AbsoluteFill>
  );
};
