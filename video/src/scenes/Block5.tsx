// Block 5: implications and end card (speaker: Julien).
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C, FONT, H, MARGIN_TOP, MARGIN_X, SAFE_BOTTOM, SIZE, STAGGER, W} from '../tokens';
import {blockFrames, cue, FPS_T} from '../timing';
import {Reveal, WordReveal, useEnter} from '../components';
import {DownArrow, MonoLabel, Sparkline, TypedText, useExit} from './block5/helpers';

const B = 5;
const INNER_W = W - 2 * MARGIN_X;
const BORDER = `1.5px solid ${C.ink}`;

// Scene boundaries (frames inside the block).
const T = {
  s1: cue(B, 0),
  repair: cue(B, 2.2),
  promise: cue(B, 2.9),
  s2: cue(B, 4.2),
  card1: cue(B, 4.4),
  card2: cue(B, 6.8),
  card3: cue(B, 7.9),
  s3: cue(B, 13),
  type: cue(B, 15.4),
  chips: cue(B, 16.9),
  s4: cue(B, 19),
  kpi1: cue(B, 21.8),
  kpi2: cue(B, 23.2),
  kpi3: cue(B, 25.4),
  s5: cue(B, 29),
};
// End card holds the last 5 seconds of the block (closing gap included).
const END = Math.max(T.s5 + 10, blockFrames(B) - 5 * FPS_T);

/** Render children only inside [from, to). */
const Window: React.FC<{from: number; to: number; children: React.ReactNode}> = ({from, to, children}) => {
  const frame = useCurrentFrame();
  if (frame < from || frame >= to) return null;
  return <>{children}</>;
};

// ---------- Scene 1: repair first, promise second ----------
const SceneMotto: React.FC = () => {
  const out = useExit(T.s2 - 8);
  return (
    <AbsoluteFill
      style={{
        paddingLeft: MARGIN_X,
        paddingRight: MARGIN_X,
        paddingBottom: SAFE_BOTTOM,
        justifyContent: 'center',
        opacity: 1 - out,
        transform: `translateY(${-out * 60}px)`,
      }}
    >
      <MonoLabel text="So what should Wizz Air do?" delay={T.s1} />
      <div style={{height: 48}} />
      <WordReveal text="Repair first," delay={T.repair} every={6} size={SIZE.big} />
      <WordReveal text="promise second." delay={T.promise} every={6} size={SIZE.big} color={C.accent} />
    </AbsoluteFill>
  );
};

// ---------- Scene 2: three numbered repair cards ----------
const CARDS: {n: string; title: string; sub?: string; at: number}[] = [
  {n: '1', title: 'Cancellations, refunds, customer service', sub: '31.1 % of Wizz Air review content after Covid', at: T.card1},
  {n: '2', title: 'Delays and waiting', at: T.card2},
  {n: '3', title: 'Baggage and boarding fees', sub: 'Clear rules before purchase', at: T.card3},
];

const RepairCard: React.FC<{n: string; title: string; sub?: string; at: number}> = ({n, title, sub, at}) => {
  const p = useEnter(at, 'snappy');
  return (
    <div
      style={{
        height: 184,
        display: 'flex',
        alignItems: 'center',
        border: BORDER,
        borderRadius: 10,
        background: C.cream,
        opacity: Math.min(1, p * 1.4),
        transform: `translateY(${(1 - p) * -50}px)`,
      }}
    >
      <div
        style={{
          width: 160,
          textAlign: 'center',
          fontFamily: FONT.black,
          fontSize: SIZE.big,
          color: C.accent,
          lineHeight: 1,
        }}
      >
        {n}
      </div>
      <div style={{width: 1.5, alignSelf: 'stretch', background: C.rule, margin: '28px 0'}} />
      <div style={{paddingLeft: 44, display: 'flex', flexDirection: 'column', gap: 8}}>
        <div style={{fontFamily: FONT.head, fontWeight: 700, fontSize: SIZE.main, color: C.ink, lineHeight: 1.1}}>{title}</div>
        {sub ? <div style={{fontFamily: FONT.head, fontSize: SIZE.secondary, color: C.muted}}>{sub}</div> : null}
      </div>
    </div>
  );
};

const SceneCards: React.FC = () => {
  const out = useExit(T.s3 - 8);
  return (
    <AbsoluteFill
      style={{
        paddingLeft: MARGIN_X,
        paddingRight: MARGIN_X,
        paddingTop: MARGIN_TOP,
        opacity: 1 - out,
        transform: `translateX(${-out * 220}px)`,
      }}
    >
      <MonoLabel text="Repair first, in this order" delay={T.s2} />
      <div style={{height: 40}} />
      <div style={{display: 'flex', flexDirection: 'column', gap: 26}}>
        {CARDS.map((c) => (
          <RepairCard key={c.n} {...c} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ---------- Scene 3: positioning statement ----------
const CHIPS = ['Low prices', 'Clear rules', 'Quick help when a flight changes'];

const ScenePositioning: React.FC = () => {
  const out = useExit(T.s4 - 8);
  const panel = useEnter(T.s3 + STAGGER, 'soft');
  return (
    <AbsoluteFill
      style={{
        paddingLeft: MARGIN_X,
        paddingRight: MARGIN_X,
        paddingTop: MARGIN_TOP + 40,
        opacity: 1 - out,
        transform: `translateY(${-out * 60}px)`,
      }}
    >
      <MonoLabel text="Positioning" delay={T.s3} />
      <div style={{height: 32}} />
      <div
        style={{
          border: BORDER,
          borderRadius: 10,
          padding: '56px 64px',
          boxSizing: 'border-box',
          opacity: Math.min(1, panel * 1.4),
          transform: `scale(${0.97 + 0.03 * panel})`,
          transformOrigin: 'left top',
        }}
      >
        <TypedText
          start={T.type}
          size={SIZE.title}
          segments={[{text: 'The low-cost airline\nthat '}, {text: 'keeps its word', accent: true}, {text: '.'}]}
        />
      </div>
      <div style={{height: 44}} />
      <div style={{display: 'flex', gap: 28}}>
        {CHIPS.map((c, i) => (
          <Reveal key={c} delay={T.chips} index={i * 2} dy={30} preset="snappy">
            <div
              style={{
                border: BORDER,
                borderRadius: 999,
                padding: '16px 36px',
                fontFamily: FONT.head,
                fontSize: SIZE.secondary,
                color: C.ink,
                background: C.cream,
              }}
            >
              {c}
            </div>
          </Reveal>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ---------- Scene 4: three KPIs tracked monthly ----------
// Abstract sparkline shapes (illustrative only, no data).
const KPIS: {title: string; sub: string; at: number; pts: number[]; arrow?: boolean}[] = [
  {title: 'Mean rating', sub: 'Average review score, out of 10', at: T.kpi1, pts: [0.85, 0.8, 0.82, 0.6, 0.45, 0.3, 0.28, 0.22], arrow: true},
  {title: 'Share of dissatisfied', sub: 'Reviews rated 4 or less', at: T.kpi2, pts: [0.3, 0.35, 0.32, 0.5, 0.62, 0.7, 0.74, 0.8]},
  {title: 'Cancellations and refunds', sub: 'Share of reviews about this topic', at: T.kpi3, pts: [0.25, 0.28, 0.3, 0.55, 0.7, 0.66, 0.72, 0.78]},
];

const KpiTile: React.FC<(typeof KPIS)[number]> = ({title, sub, at, pts, arrow}) => {
  const p = useEnter(at, 'snappy');
  return (
    <div
      style={{
        height: 184,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        border: BORDER,
        borderRadius: 10,
        padding: '0 56px',
        opacity: Math.min(1, p * 1.4),
        transform: `translateY(${(1 - p) * 40}px)`,
      }}
    >
      <div style={{display: 'flex', flexDirection: 'column', gap: 8}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 20}}>
          <div style={{fontFamily: FONT.head, fontWeight: 700, fontSize: SIZE.main, color: C.ink, lineHeight: 1.1}}>{title}</div>
          {arrow ? <DownArrow size={56} /> : null}
        </div>
        <div style={{fontFamily: FONT.head, fontSize: SIZE.secondary, color: C.muted}}>{sub}</div>
      </div>
      <Sparkline points={pts} start={at + 6} width={440} height={120} />
    </div>
  );
};

const SceneKpis: React.FC = () => {
  const out = useExit(T.s5 - 8);
  return (
    <AbsoluteFill
      style={{
        paddingLeft: MARGIN_X,
        paddingRight: MARGIN_X,
        paddingTop: MARGIN_TOP,
        opacity: 1 - out,
        transform: `translateY(${-out * 60}px)`,
      }}
    >
      <MonoLabel text="Tracked monthly in the dashboard" delay={T.s4} />
      <div style={{height: 40}} />
      <div style={{display: 'flex', flexDirection: 'column', gap: 26}}>
        {KPIS.map((k) => (
          <KpiTile key={k.title} {...k} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ---------- Scene 5: caveat, then end card ----------
// The closing card (names, group, dashboard address, AI note) is switched off on request.
const SHOW_END_CARD = false;
const CALM_TOP = 400;
const CALM_SMALL = SIZE.secondary / SIZE.main;

const CalmLine: React.FC = () => {
  const p = useEnter(T.s5, 'soft');
  const liftE = SHOW_END_CARD ? useEnter(END, 'snappy') : 0;
  return (
    <div
      style={{
        position: 'absolute',
        left: MARGIN_X,
        top: CALM_TOP + (MARGIN_TOP - CALM_TOP) * liftE,
        fontFamily: FONT.head,
        fontSize: SIZE.main,
        color: C.muted,
        opacity: Math.min(1, p * 1.4),
        transform: `translateY(${(1 - p) * 30}px) scale(${1 + (CALM_SMALL - 1) * liftE})`,
        transformOrigin: 'left top',
        whiteSpace: 'nowrap',
      }}
    >
      Signals from self-selected reviews, not proof.
    </div>
  );
};

const NAMES_1 = 'Bryan Boislève · Mizaan-Abbas Katchera · Alfred Lévèque de Vilmorin';
const NAMES_2 = 'Paul-Elie Péraudeau · Julien Rous';

const EndCard: React.FC = () => {
  const s = (i: number) => END + 6 + i * STAGGER;
  return (
    <div
      style={{
        position: 'absolute',
        left: MARGIN_X,
        top: MARGIN_TOP + 90,
        width: INNER_W,
        maxHeight: H - SAFE_BOTTOM - (MARGIN_TOP + 90),
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Reveal delay={s(0)} preset="snappy">
        <div style={{width: 120, height: 8, background: C.accent, marginBottom: 28}} />
        <div style={{fontFamily: FONT.black, fontSize: SIZE.title, lineHeight: 1.08, color: C.ink}}>
          <span style={{color: C.accent}}>Wizz Air:</span> rebuilding the brand
          <br />
          after Covid
        </div>
      </Reveal>
      <div style={{height: 40}} />
      <Reveal delay={s(1)} preset="snappy">
        <div style={{fontFamily: FONT.head, fontSize: 44, lineHeight: 1.3, color: C.ink}}>
          <div>{NAMES_1}</div>
          <div>{NAMES_2}</div>
        </div>
      </Reveal>
      <div style={{height: 26}} />
      <Reveal delay={s(2)} preset="snappy">
        <div style={{fontFamily: FONT.head, fontSize: SIZE.secondary, color: C.ink}}>
          <span style={{fontWeight: 700, color: C.accent}}>Group P</span>
          <span style={{color: C.muted}}>{'   ·   '}</span>
          Marketing Analytics, ESSEC x CentraleSupélec, December 2026
        </div>
      </Reveal>
      <div style={{height: 34}} />
      <Reveal delay={s(3)} preset="snappy">
        <div
          style={{
            display: 'inline-block',
            border: BORDER,
            borderRadius: 8,
            padding: '12px 24px',
            fontFamily: FONT.mono,
            fontWeight: 700,
            fontSize: SIZE.secondary,
            color: C.ink,
          }}
        >
          bryan-boisleve.shinyapps.io/wizz-air-review-monitor
        </div>
      </Reveal>
      <div style={{height: 26}} />
      <Reveal delay={s(4)} preset="snappy">
        <div style={{fontFamily: FONT.mono, fontSize: SIZE.secondary, color: C.muted}}>
          Voices generated with AI (ElevenLabs).
        </div>
      </Reveal>
    </div>
  );
};

export const Block5: React.FC = () => {
  const total = blockFrames(B);
  return (
    <AbsoluteFill>
      <Window from={0} to={T.s2 + 6}>
        <SceneMotto />
      </Window>
      <Window from={T.s2 - 8} to={T.s3 + 6}>
        <SceneCards />
      </Window>
      <Window from={T.s3 - 8} to={T.s4 + 6}>
        <ScenePositioning />
      </Window>
      <Window from={T.s4 - 8} to={T.s5 + 6}>
        <SceneKpis />
      </Window>
      <Window from={T.s5 - 8} to={total}>
        <CalmLine />
      </Window>
      {SHOW_END_CARD ? (
        <Window from={END} to={total}>
          <EndCard />
        </Window>
      ) : null}
    </AbsoluteFill>
  );
};
