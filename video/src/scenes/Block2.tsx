// Block 2: Analytics. Data (counters + funnel), the 13 airlines, the period, the three methods.
import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {C, EASE, FONT, MARGIN_TOP, MARGIN_X, SIZE, STAGGER, W} from '../tokens';
import {cue} from '../timing';
import {Counter, GrowBar, Reveal, useEnter} from '../components';

const B = 2;
const TRANS = 12; // frames for a scene-to-scene transition

// Cues (estimated seconds into the spoken block), placed on the word that is said.
const T = {
  title1: cue(B, 0.1),
  n13: cue(B, 3.1),
  n18k: cue(B, 4.2),
  n14k: cue(B, 6.5),
  out1: cue(B, 9.3),
  wizz: cue(B, 9.6),
  lowcost: cue(B, 11.7),
  network: cue(B, 13.1),
  volotea: cue(B, 15.3),
  out2: cue(B, 19.7),
  timeline: cue(B, 20.0),
  window: cue(B, 20.9),
  out3: cue(B, 23.2),
  methods: cue(B, 23.5),
  cardA: cue(B, 24.4),
  cardB: cue(B, 25.6),
  cardC: cue(B, 29.6),
  agree: cue(B, 32.6),
};

/** 0 -> 1 progress of a scene's exit, eased, over TRANS frames. */
const useExit = (at: number): number => {
  const frame = useCurrentFrame();
  return interpolate(frame, [at, at + TRANS], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE.inOut});
};

/** Visible only between `from` and `until` (exit included). */
const Window: React.FC<{from: number; until?: number; children: React.ReactNode}> = ({from, until, children}) => {
  const frame = useCurrentFrame();
  if (frame < from - 1) return null;
  if (until !== undefined && frame > until + TRANS) return null;
  return <>{children}</>;
};

/** Scene wrapper that fades and lifts away on exit. */
const SceneOut: React.FC<{at?: number; scaleTo?: number; children: React.ReactNode}> = ({at, scaleTo = 1, children}) => {
  const e = useExit(at ?? 1e9);
  return (
    <AbsoluteFill style={{opacity: 1 - e, transform: `translateY(${-30 * e}px) scale(${1 + (scaleTo - 1) * e})`}}>
      {children}
    </AbsoluteFill>
  );
};

const Header: React.FC<{text: string; at: number}> = ({text, at}) => (
  <div style={{position: 'absolute', left: MARGIN_X, top: MARGIN_TOP - 30}}>
    <Reveal delay={at} dy={24}>
      <div style={{fontFamily: FONT.mono, fontSize: SIZE.caption, color: C.muted, letterSpacing: 2}}>02 · ANALYTICS</div>
      <div style={{fontFamily: FONT.black, fontSize: SIZE.main, color: C.ink, marginTop: 6}}>{text}</div>
    </Reveal>
  </div>
);

// ---------- Scene 1: counters and funnel ----------
const RIGHT_X = 760;
const RIGHT_W = W - MARGIN_X - RIGHT_X; // 1040
const BAR_H = 30;
const ECO_SHARE = 14223 / 18059;

const Funnel: React.FC = () => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [T.n14k, T.n14k + 24], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE.out});
  const inset = ((1 - ECO_SHARE) / 2) * RIGHT_W * t;
  const h = 70;
  return (
    <svg width={RIGHT_W} height={h} style={{display: 'block', opacity: t}}>
      <polygon points={`0,0 ${RIGHT_W},0 ${RIGHT_W - inset},${h} ${inset},${h}`} fill={C.rule} />
    </svg>
  );
};

const Scene1: React.FC = () => (
  <SceneOut at={T.out1} scaleTo={0.92}>
    <Header text="We built the dataset ourselves" at={T.title1} />
    {/* 13 airlines */}
    <div style={{position: 'absolute', left: MARGIN_X, top: 300, width: 560}}>
      <Reveal delay={T.n13} preset="snappy">
        <div style={{lineHeight: 1}}>
          <Counter to={13} start={T.n13} frames={24} size={SIZE.hero} />
        </div>
        <div style={{fontFamily: FONT.head, fontSize: 56, color: C.ink, marginTop: 8, fontWeight: 700}}>airlines</div>
      </Reveal>
    </div>
    {/* 18,059 then 14,223 as a funnel */}
    <div style={{position: 'absolute', left: RIGHT_X, top: 270, width: RIGHT_W, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      <Reveal delay={T.n18k} preset="snappy">
        <div style={{display: 'flex', alignItems: 'baseline', gap: 24, lineHeight: 1.05}}>
          <Counter to={18059} start={T.n18k} frames={36} thousands size={SIZE.big} />
          <span style={{fontFamily: FONT.head, fontSize: 44, color: C.ink, fontWeight: 700}}>clean reviews</span>
        </div>
      </Reveal>
      <div style={{marginTop: 18}}>
        <GrowBar value={1} width={RIGHT_W} height={BAR_H} start={T.n18k + 6} frames={30} color={C.ink} track="transparent" />
      </div>
      <Funnel />
      <div style={{width: RIGHT_W, display: 'flex', justifyContent: 'center'}}>
        <GrowBar value={1} width={RIGHT_W * ECO_SHARE} height={BAR_H} start={T.n14k + 10} frames={24} color={C.ink} track="transparent" />
      </div>
      <Reveal delay={T.n14k} preset="snappy" style={{marginTop: 18}}>
        <div style={{display: 'flex', alignItems: 'baseline', gap: 24, lineHeight: 1.05}}>
          <Counter to={14223} start={T.n14k} frames={36} thousands size={SIZE.big} />
          <span style={{fontFamily: FONT.head, fontSize: 44, color: C.ink, fontWeight: 700}}>Economy reviews</span>
        </div>
      </Reveal>
    </div>
  </SceneOut>
);

// ---------- Scene 2: the 13 airlines as dots ----------
const D = 84; // dot diameter
const GAP = 28;
const GROUP_GAP = 90;
const ROW_W = 13 * D + 10 * GAP + 2 * GROUP_GAP;
const ROW_X = (W - ROW_W) / 2;
const ROW_Y = 400; // dot centre
const VOLOTEA_INDEX = 5; // 6th low-cost dot

const dotX = (group: 0 | 1 | 2, i: number): number => {
  if (group === 0) return ROW_X + D / 2;
  const groupStart = ROW_X + D + GROUP_GAP + (group === 2 ? 6 * D + 5 * GAP + GROUP_GAP : 0);
  return groupStart + i * (D + GAP) + D / 2;
};
const groupCentre = (group: 0 | 1 | 2): number => (group === 0 ? dotX(0, 0) : (dotX(group, 0) + dotX(group, 5)) / 2);

const Dot: React.FC<{x: number; color: string; delay: number; swapAt?: number}> = ({x, color, delay, swapAt}) => {
  const frame = useCurrentFrame();
  const p = useEnter(delay, 'pop');
  // Swap: the dot narrows to a line and opens again (2D squeeze), leaving a dashed ghost ring.
  const s = swapAt === undefined ? 0 : interpolate(frame, [swapAt, swapAt + 10, swapAt + 22], [0, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE.inOut});
  const ghost = swapAt === undefined ? 0 : interpolate(frame, [swapAt, swapAt + 14], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE.out});
  return (
    <>
      {ghost > 0 ? (
        <div
          style={{
            position: 'absolute', left: x - D / 2 - 12, top: ROW_Y - D / 2 - 12, width: D + 24, height: D + 24, borderRadius: '50%',
            border: `3px dashed ${C.blue}`, opacity: ghost * 0.8, transform: `scale(${0.8 + 0.2 * ghost})`,
          }}
        />
      ) : null}
      <div
        style={{
          position: 'absolute', left: x - D / 2, top: ROW_Y - D / 2, width: D, height: D, borderRadius: '50%', background: color,
          opacity: Math.min(1, p * 1.5), transform: `scale(${p * (1 - 0.9 * s)}, ${p})`,
        }}
      />
    </>
  );
};

const GroupLabel: React.FC<{group: 0 | 1 | 2; text: string; delay: number; color: string}> = ({group, text, delay, color}) => (
  <div style={{position: 'absolute', left: groupCentre(group) - 300, width: 600, top: ROW_Y + D / 2 + 30, textAlign: 'center'}}>
    <Reveal delay={delay} dy={16}>
      <span style={{fontFamily: FONT.mono, fontSize: SIZE.secondary, color, fontWeight: 700}}>{text}</span>
    </Reveal>
  </div>
);

const VoloteaNote: React.FC = () => {
  const frame = useCurrentFrame();
  const x = dotX(1, VOLOTEA_INDEX);
  const line = interpolate(frame, [T.volotea + 8, T.volotea + 22], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE.out});
  const top = ROW_Y + D / 2 + 16;
  const len = 150;
  return (
    <>
      <div style={{position: 'absolute', left: x - 1.5, top, width: 3, height: len * line, background: C.blue}} />
      <div style={{position: 'absolute', left: x - 560, width: 1120, top: top + len + 10, textAlign: 'center'}}>
        <Reveal delay={T.volotea + 14} dy={16}>
          <span style={{fontFamily: FONT.mono, fontSize: SIZE.secondary, color: C.ink}}>
            <b style={{color: C.blue}}>Volotea</b> replaces Eurowings (not on the site)
          </span>
        </Reveal>
      </div>
    </>
  );
};

const Scene2: React.FC = () => (
  <SceneOut at={T.out2}>
    <Header text="Wizz Air against 12 airlines" at={T.wizz} />
    <Dot x={dotX(0, 0)} color={C.accent} delay={T.wizz + 6} />
    {Array.from({length: 6}, (_, i) => (
      <Dot key={`b${i}`} x={dotX(1, i)} color={C.blue} delay={T.lowcost + i * STAGGER} swapAt={i === VOLOTEA_INDEX ? T.volotea : undefined} />
    ))}
    {Array.from({length: 6}, (_, i) => (
      <Dot key={`g${i}`} x={dotX(2, i)} color={C.grey} delay={T.network + i * STAGGER} />
    ))}
    <GroupLabel group={0} text="Wizz Air" delay={T.wizz + 12} color={C.accent} />
    <GroupLabel group={1} text="6 low-cost" delay={T.lowcost + 24} color={C.blue} />
    <GroupLabel group={2} text="6 network carriers" delay={T.network + 24} color={C.muted} />
    <VoloteaNote />
  </SceneOut>
);

// ---------- Scene 3: timeline 2009 to 2023 ----------
const TL_X0 = MARGIN_X + 60;
const TL_X1 = W - MARGIN_X - 60;
const TL_Y = 520;
const Y0 = 2009;
const Y1 = 2023.5;
const yearX = (y: number): number => TL_X0 + ((y - Y0) / (Y1 - Y0)) * (TL_X1 - TL_X0);
const TICKS = [2009, 2011, 2013, 2015, 2017, 2019, 2021, 2023];
const WIN_FROM = 2021.5; // July 2021
const WIN_TO = 2023.2; // crawl date, March 2023

const Timeline: React.FC = () => {
  const frame = useCurrentFrame();
  const draw = interpolate(frame, [T.timeline, T.timeline + 22], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE.out});
  const grow = interpolate(frame, [T.window, T.window + 24], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE.out});
  const wx0 = yearX(WIN_FROM);
  const wx1 = yearX(WIN_TO);
  const winH = 64;
  return (
    <>
      {/* magenta window behind the line */}
      <div style={{position: 'absolute', left: wx0, top: TL_Y - winH / 2, width: (wx1 - wx0) * grow, height: winH, background: C.accent, opacity: 0.9, borderRadius: 6}} />
      <div style={{position: 'absolute', left: TL_X0, top: TL_Y - 1.5, width: (TL_X1 - TL_X0) * draw, height: 3, background: C.ink}} />
      {TICKS.map((y, i) => {
        const x = yearX(y);
        const p = interpolate(frame, [T.timeline + i * 2, T.timeline + i * 2 + 10], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE.out});
        return (
          <React.Fragment key={y}>
            <div style={{position: 'absolute', left: x - 1.5, top: TL_Y - 14, width: 3, height: 28, background: C.ink, opacity: p}} />
            <div style={{position: 'absolute', left: x - 80, width: 160, top: TL_Y + 64, textAlign: 'center', fontFamily: FONT.mono, fontSize: SIZE.secondary, color: C.ink, opacity: p}}>
              {y}
            </div>
          </React.Fragment>
        );
      })}
      <div style={{position: 'absolute', right: W - wx1 - 10, top: TL_Y - winH / 2 - 100, textAlign: 'right'}}>
        <Reveal delay={T.window + 6} dy={20}>
          <span style={{fontFamily: FONT.black, fontSize: SIZE.main, color: C.accent, whiteSpace: 'nowrap'}}>Since July 2021</span>
        </Reveal>
      </div>
      <div style={{position: 'absolute', left: TL_X0, top: TL_Y + 150}}>
        <Reveal delay={T.window + 14} dy={16}>
          <span style={{fontFamily: FONT.mono, fontSize: SIZE.secondary, color: C.muted}}>Reviews crawled March 2023</span>
        </Reveal>
      </div>
    </>
  );
};

const Scene3: React.FC = () => (
  <SceneOut at={T.out3}>
    <Header text="The period we study" at={T.timeline} />
    <Timeline />
  </SceneOut>
);

// ---------- Scene 4: three method cards ----------
const CARD_GAP = 40;
const CARD_W = (W - 2 * MARGIN_X - 2 * CARD_GAP) / 3;
const CARD_H = 540;
const CARD_TOP = 240;
const PAD = 36;
const INNER_W = CARD_W - 2 * PAD;
const VIS_H = 270;

// Positioning map coordinates: PCA scores, all periods (outputs/positioning/pca_scores.csv).
const PCA: {x: number; y: number; g: 'focal' | 'low_cost' | 'network'}[] = [
  {x: 0.461, y: -0.184, g: 'network'}, // Air France
  {x: -0.0005, y: -0.197, g: 'network'}, // Austrian
  {x: 0.074, y: -0.525, g: 'network'}, // British Airways
  {x: 3.681, y: 0.039, g: 'low_cost'}, // Jet2
  {x: -0.47, y: -0.448, g: 'network'}, // LOT
  {x: 1.117, y: -0.084, g: 'network'}, // Lufthansa
  {x: 1.213, y: 0.415, g: 'low_cost'}, // Norwegian
  {x: -0.917, y: 0.662, g: 'low_cost'}, // Ryanair
  {x: -0.771, y: 0.066, g: 'network'}, // Turkish
  {x: 1.628, y: -0.348, g: 'low_cost'}, // Volotea
  {x: -3.578, y: -0.134, g: 'low_cost'}, // Vueling
  {x: -3.2, y: 0.115, g: 'focal'}, // Wizz Air
  {x: 0.762, y: 0.62, g: 'low_cost'}, // easyJet
];
const GROUP_COLOR = {focal: C.accent, low_cost: C.blue, network: C.grey} as const;

const Card: React.FC<{at: number; title: React.ReactNode; footer: React.ReactNode; children: React.ReactNode}> = ({at, title, footer, children}) => (
  <Reveal delay={at} dy={60} preset="soft">
    <div
      style={{
        width: CARD_W, height: CARD_H, boxSizing: 'border-box', padding: PAD, borderRadius: 18, border: `3px solid ${C.rule}`,
        background: C.cream, display: 'flex', flexDirection: 'column',
      }}
    >
      <div style={{fontFamily: FONT.black, fontSize: 48, lineHeight: 1.08, color: C.ink, height: 110}}>{title}</div>
      <div style={{height: VIS_H, marginTop: 10, position: 'relative'}}>{children}</div>
      <div style={{marginTop: 'auto', fontFamily: FONT.head, fontSize: SIZE.secondary, lineHeight: 1.15, color: C.muted, minHeight: 50, display: 'flex', alignItems: 'flex-end'}}>
        {footer}
      </div>
    </div>
  </Reveal>
);

const Scatter: React.FC = () => {
  const xs = PCA.map((d) => d.x);
  const ys = PCA.map((d) => d.y);
  const [xmin, xmax, ymin, ymax] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const r = 15;
  const px = (x: number): number => r + 6 + ((x - xmin) / (xmax - xmin)) * (INNER_W - 2 * (r + 6));
  const py = (y: number): number => VIS_H - (r + 26) - ((y - ymin) / (ymax - ymin)) * (VIS_H - 2 * (r + 26));
  // Wizz Air last so it sits on top and lands as the final dot.
  const order = PCA.map((d, i) => ({...d, i})).sort((a, b) => (a.g === 'focal' ? 1 : 0) - (b.g === 'focal' ? 1 : 0));
  return (
    <svg width={INNER_W} height={VIS_H} style={{overflow: 'visible'}}>
      <line x1={0} x2={INNER_W} y1={VIS_H / 2} y2={VIS_H / 2} stroke={C.rule} strokeWidth={3} />
      <line x1={INNER_W / 2} x2={INNER_W / 2} y1={0} y2={VIS_H} stroke={C.rule} strokeWidth={3} />
      {order.map((d, k) => (
        <ScatterDot key={d.i} cx={px(d.x)} cy={py(d.y)} r={d.g === 'focal' ? r + 3 : r} color={GROUP_COLOR[d.g]} delay={T.cardA + 14 + k * 3} />
      ))}
    </svg>
  );
};

const ScatterDot: React.FC<{cx: number; cy: number; r: number; color: string; delay: number}> = ({cx, cy, r, color, delay}) => {
  const p = useEnter(delay, 'pop');
  return <circle cx={cx} cy={cy} r={Math.max(0, r * p)} fill={color} />;
};

const Chips: React.FC = () => (
  <div style={{display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 10, paddingTop: 40}}>
    {Array.from({length: 10}, (_, i) => (
      <Chip key={i} label={`T${i + 1}`} delay={T.cardB + 14 + i * 3} />
    ))}
  </div>
);

const Chip: React.FC<{label: string; delay: number}> = ({label, delay}) => {
  const p = useEnter(delay, 'pop');
  return (
    <div
      style={{
        height: 80, borderRadius: 40, background: C.ink, color: C.cream, display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: FONT.head, fontWeight: 700, fontSize: SIZE.secondary, opacity: Math.min(1, p * 1.5), transform: `scale(${p})`,
      }}
    >
      {label}
    </div>
  );
};

const Gauge: React.FC = () => {
  const frame = useCurrentFrame();
  const size = 250;
  const sw = 30;
  const rad = (size - sw) / 2;
  const circ = 2 * Math.PI * rad;
  const fill = interpolate(frame, [T.agree, T.agree + 45], [0, 0.84], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE.out});
  return (
    <div style={{position: 'relative', width: size, height: size, margin: '6px auto 0'}}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={rad} fill="none" stroke={C.rule} strokeWidth={sw} />
        <circle
          cx={size / 2} cy={size / 2} r={rad} fill="none" stroke={C.ink} strokeWidth={sw} strokeLinecap="round"
          strokeDasharray={`${circ * fill} ${circ}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} opacity={fill > 0.005 ? 1 : 0}
        />
      </svg>
      <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <Counter to={84} start={T.agree} frames={45} suffix=" %" size={64} color={C.ink} />
      </div>
    </div>
  );
};

const Scene4: React.FC = () => (
  <SceneOut>
    <Header text="Three methods" at={T.methods} />
    <div style={{position: 'absolute', left: MARGIN_X, top: CARD_TOP, display: 'flex', gap: CARD_GAP, alignItems: 'flex-start'}}>
      <Card at={T.cardA} title="Positioning map" footer="where each airline stands">
        <Scatter />
      </Card>
      <Card at={T.cardB} title={<>Topic model,<br />10 topics</>} footer="what drives satisfaction">
        <Chips />
      </Card>
      <Card at={T.cardC} title={<>AI check:<br />RoBERTa</>} footer={<Reveal delay={T.agree + 12}>agrees with ratings 84 %</Reveal>}>
        <Gauge />
      </Card>
    </div>
  </SceneOut>
);

export const Block2: React.FC = () => (
  <AbsoluteFill>
    <Window from={0} until={T.out1}>
      <Scene1 />
    </Window>
    <Window from={T.out1} until={T.out2}>
      <Scene2 />
    </Window>
    <Window from={T.out2} until={T.out3}>
      <Scene3 />
    </Window>
    <Window from={T.out3}>
      <Scene4 />
    </Window>
  </AbsoluteFill>
);
