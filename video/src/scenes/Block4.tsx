// Block 4: findings, the causes and the dashboard.
// Scenes: title -> importance-performance bubbles -> three bars -> split bar -> dashboard.
import React from 'react';
import {AbsoluteFill, Img, interpolate, interpolateColors, staticFile, useCurrentFrame} from 'remotion';
import {C, EASE, FONT, MARGIN_TOP, MARGIN_X, SIZE, STAGGER, W} from '../tokens';
import {blockFrames, cue} from '../timing';
import {Counter, Reveal, useEnter} from '../components';

const B = 4;
const T = (s: number): number => cue(B, s);
const XF = 12; // transition length between scenes (frames)
const END = blockFrames(B);

const CL = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** 1 before `start`, eases to 0 over XF frames. */
const out = (frame: number, start: number): number =>
  interpolate(frame, [start, start + XF], [1, 0], {...CL, easing: EASE.inOut});

/** 0 -> 1 eased over `frames` from `start`. */
const grow = (frame: number, start: number, frames = 30): number =>
  interpolate(frame, [start, start + frames], [0, 1], {...CL, easing: EASE.out});

// Scene boundaries (frames).
const S_CHART = T(0.9);
const S_BARS = T(4.6);
const S_SPLIT = T(12.9);
const S_DASH = T(19.3);

// ../outputs/topics/importance_performance.csv (topic, importance, wizz_share, gap)
const TOPICS: {id: number; imp: number; share: number; gap: number}[] = [
  {id: 1, imp: 0.125, share: 0.0244, gap: -0.0471},
  {id: 2, imp: 1, share: 0.0527, gap: -0.0373},
  {id: 3, imp: 0.3231, share: 0.0216, gap: -0.0323},
  {id: 4, imp: 0.2686, share: 0.0828, gap: 0.0069},
  {id: 5, imp: 0.7437, share: 0.0616, gap: -0.0061},
  {id: 6, imp: 0.4164, share: 0.1188, gap: -0.0069},
  {id: 7, imp: 0.3429, share: 0.1619, gap: 0.0313},
  {id: 8, imp: 0.329, share: 0.0406, gap: -0.0444},
  {id: 9, imp: 0.2489, share: 0.1245, gap: 0.0461},
  {id: 10, imp: 0.3358, share: 0.3111, gap: 0.0899},
];

// ---------------------------------------------------------------- title
const Title: React.FC = () => {
  const frame = useCurrentFrame();
  const enter = useEnter(T(0), 'snappy');
  const move = useEnter(S_CHART, 'soft');
  const top = interpolate(move, [0, 1], [380, MARGIN_TOP - 40]);
  const scale = interpolate(move, [0, 1], [1, 0.6]);
  return (
    <div
      style={{
        position: 'absolute',
        left: MARGIN_X,
        top,
        fontFamily: FONT.black,
        fontSize: SIZE.big,
        color: C.ink,
        transform: `translateY(${(1 - enter) * 40}px) scale(${scale})`,
        transformOrigin: 'left top',
        opacity: Math.min(1, enter * 1.4) * out(frame, S_BARS),
        whiteSpace: 'nowrap',
      }}
    >
      What drives it?
    </div>
  );
};

// ---------------------------------------------------------------- bubble chart
const X0 = 300;
const X1 = 1600;
const Y0 = 760; // bottom of plot
const PH = 500; // plot height
const GMIN = -0.06;
const GMAX = 0.12;
const px = (imp: number): number => X0 + imp * (X1 - X0);
const py = (g: number): number => Y0 - ((g - GMIN) / (GMAX - GMIN)) * PH;
const pr = (share: number): number => 161 * Math.sqrt(share);

const BubbleChart: React.FC = () => {
  const frame = useCurrentFrame();
  const axes = grow(frame, S_CHART, 24);
  const key = TOPICS[9];
  const keyX = px(key.imp);
  const keyY = py(key.gap);
  const keyIn = useEnter(T(2.4), 'pop');
  const focus = useEnter(T(2.7), 'soft');
  const labelIn = useEnter(T(3.0), 'snappy');
  const exit = out(frame, S_BARS);
  const others = TOPICS.slice(0, 9);
  const ticks = [-0.05, 0, 0.05, 0.1];
  const tickLabel = (g: number): string => (g === 0 ? '0' : `${g > 0 ? '+' : '-'}${Math.round(Math.abs(g) * 100)}`);
  return (
    <AbsoluteFill style={{opacity: exit, transform: `translateX(${(1 - exit) * -60}px)`}}>
      <Reveal delay={T(1.0)} style={{position: 'absolute', left: MARGIN_X, top: MARGIN_TOP + 50}}>
        <div style={{fontFamily: FONT.head, fontSize: SIZE.secondary, color: C.muted}}>
          Each bubble is a topic. Higher = more frequent at Wizz Air than at competitors.
        </div>
      </Reveal>
      <svg
        width={W}
        height={1080}
        style={{position: 'absolute', inset: 0, transform: `scale(${1 + 0.06 * focus})`, transformOrigin: `${keyX}px ${keyY}px`}}
      >
        {/* axes */}
        <g opacity={axes}>
          <line x1={X0} y1={Y0} x2={X0 + (X1 + 80 - X0) * axes} y2={Y0} stroke={C.muted} strokeWidth={2} />
          <line x1={X0} y1={Y0} x2={X0} y2={Y0 - (PH + 10) * axes} stroke={C.muted} strokeWidth={2} />
          <line x1={X0} y1={py(0)} x2={X1 + 80} y2={py(0)} stroke={C.muted} strokeWidth={2} strokeDasharray="8 10" opacity={0.6} />
          {ticks.map((g) => (
            <text key={g} x={X0 - 18} y={py(g) + 12} textAnchor="end" fontFamily={FONT.head} fontSize={SIZE.caption} fill={C.muted}>
              {tickLabel(g)}
            </text>
          ))}
          <text
            x={200}
            y={py(0.03)}
            transform={`rotate(-90 200 ${py(0.03)})`}
            textAnchor="middle"
            fontFamily={FONT.head}
            fontSize={SIZE.caption}
            fill={C.muted}
          >
            gap vs competitors (pts)
          </text>
          <text x={X1 + 80} y={Y0 + 46} textAnchor="end" fontFamily={FONT.head} fontSize={SIZE.caption} fill={C.muted}>
            importance for the rating →
          </text>
        </g>
        {/* other bubbles */}
        {others.map((t, i) => (
          <Bubble key={t.id} t={t} delay={T(1.1) + i * STAGGER} dim={interpolate(focus, [0, 1], [1, 0.35])} />
        ))}
        {/* key bubble: T10 */}
        <circle cx={keyX} cy={keyY} r={pr(key.share) * keyIn} fill={C.accent} />
        <g opacity={labelIn} transform={`translate(${(1 - labelIn) * 20} 0)`}>
          <line x1={keyX + pr(key.share) + 8} y1={keyY} x2={keyX + pr(key.share) + 60} y2={keyY} stroke={C.accent} strokeWidth={3} />
          <text x={keyX + pr(key.share) + 76} y={keyY - 8} fontFamily={FONT.head} fontWeight={700} fontSize={SIZE.secondary} fill={C.ink}>
            Cancellations, refunds
          </text>
          <text x={keyX + pr(key.share) + 76} y={keyY + 42} fontFamily={FONT.head} fontWeight={700} fontSize={SIZE.secondary} fill={C.ink}>
            and customer service
          </text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};

const Bubble: React.FC<{t: (typeof TOPICS)[number]; delay: number; dim: number}> = ({t, delay, dim}) => {
  const p = useEnter(delay, 'pop');
  return (
    <circle
      cx={px(t.imp)}
      cy={py(t.gap)}
      r={Math.max(0, pr(t.share) * p)}
      fill={t.gap > 0 ? C.accent : C.blue}
      opacity={dim * Math.min(1, p * 1.5)}
    />
  );
};

// ---------------------------------------------------------------- three bars
const BASE = 690;
const KPX = 320 / 31.1; // px per point
const BW = 220;
const CX_BEFORE = 420;
const CX_AFTER = 820;
const CX_COMP = 1220;

const Bars: React.FC = () => {
  const frame = useCurrentFrame();
  const enter = grow(frame, S_BARS, XF);
  const exit = out(frame, S_SPLIT);
  const fAfter = T(5.0);
  const fComp = T(7.0);
  const fBracket = T(7.9);
  const fBefore = T(10.0);
  const fArrow = T(10.8);
  const hAfter = 31.1 * KPX;
  const hComp = 22.12 * KPX;
  const hBefore = 14.6 * KPX;
  const bracket = useEnter(fBracket, 'snappy');
  const arrow = grow(frame, fArrow, 24);
  const arrowLabel = useEnter(fArrow + 14, 'snappy');
  const bx = CX_COMP + BW / 2 + 30;
  return (
    <AbsoluteFill style={{opacity: enter * exit, transform: `translateX(${(1 - enter) * 60 + (1 - exit) * -60}px)`}}>
      <div style={{position: 'absolute', left: MARGIN_X, top: MARGIN_TOP - 40}}>
        <Reveal delay={S_BARS}>
          <div style={{fontFamily: FONT.head, fontWeight: 700, fontSize: SIZE.main, color: C.ink}}>
            Cancellations, refunds and customer service
          </div>
        </Reveal>
        <Reveal delay={S_BARS} index={2}>
          <div style={{fontFamily: FONT.head, fontSize: SIZE.secondary, color: C.muted, marginTop: 6}}>Share of review content</div>
        </Reveal>
      </div>
      <svg width={W} height={1080} style={{position: 'absolute', inset: 0}}>
        <line x1={MARGIN_X + 140} y1={BASE} x2={1400} y2={BASE} stroke={C.muted} strokeWidth={2} />
        <Bar cx={CX_BEFORE} h={hBefore} start={fBefore} fill={C.pink} stroke={C.accent} />
        <Bar cx={CX_AFTER} h={hAfter} start={fAfter} fill={C.accent} />
        <Bar cx={CX_COMP} h={hComp} start={fComp} fill={C.blue} />
        {/* +9 points bracket */}
        <g opacity={bracket}>
          <line x1={CX_AFTER + BW / 2} y1={BASE - hAfter} x2={bx} y2={BASE - hAfter} stroke={C.muted} strokeWidth={2} strokeDasharray="6 8" />
          <path
            d={`M ${bx - 14} ${BASE - hAfter} H ${bx} V ${BASE - hComp} H ${bx - 14}`}
            fill="none"
            stroke={C.ink}
            strokeWidth={3}
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - bracket}
          />
        </g>
        {/* x2 arrow */}
        <path
          d={`M ${CX_BEFORE + 20} ${BASE - hBefore - 100} Q ${CX_BEFORE + 60} ${BASE - hAfter - 40} ${CX_AFTER - 130} ${BASE - hAfter - 40}`}
          fill="none"
          stroke={C.accent}
          strokeWidth={4}
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - arrow}
        />
        <path
          d={`M ${CX_AFTER - 150} ${BASE - hAfter - 54} L ${CX_AFTER - 126} ${BASE - hAfter - 40} L ${CX_AFTER - 150} ${BASE - hAfter - 26}`}
          fill="none"
          stroke={C.accent}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={arrow > 0.95 ? 1 : 0}
        />
      </svg>
      {/* value labels */}
      <ValueLabel cx={CX_AFTER} top={BASE - hAfter - 84} start={fAfter} to={31} color={C.accent} />
      <ValueLabel cx={CX_COMP} top={BASE - hComp - 84} start={fComp} to={22} color={C.blue} />
      <ValueLabel cx={CX_BEFORE} top={BASE - hBefore - 84} start={fBefore} to={14.6} decimals={1} color={C.accent} />
      <div
        style={{
          position: 'absolute',
          left: bx + 24,
          top: BASE - (hAfter + hComp) / 2 - 40,
          fontFamily: FONT.black,
          fontSize: SIZE.main,
          color: C.ink,
          whiteSpace: 'nowrap',
          opacity: bracket,
          transform: `translateX(${(1 - bracket) * 20}px)`,
        }}
      >
        +9 points
      </div>
      <div
        style={{
          position: 'absolute',
          left: CX_BEFORE - 160,
          top: BASE - hAfter - 150,
          fontFamily: FONT.head,
          fontWeight: 700,
          fontSize: SIZE.secondary,
          color: C.accent,
          whiteSpace: 'nowrap',
          opacity: arrowLabel,
          transform: `translateY(${(1 - arrowLabel) * 16}px)`,
        }}
      >
        x2 since before Covid
      </div>
      {/* category labels */}
      <CatLabel cx={CX_BEFORE} start={fBefore} lines={['Wizz Air', 'before Covid']} />
      <CatLabel cx={CX_AFTER} start={fAfter} lines={['Wizz Air', 'after Covid']} />
      <CatLabel cx={CX_COMP} start={fComp} lines={['Competitors']} />
    </AbsoluteFill>
  );
};

const Bar: React.FC<{cx: number; h: number; start: number; fill: string; stroke?: string}> = ({cx, h, start, fill, stroke}) => {
  const frame = useCurrentFrame();
  const g = grow(frame, start, 30);
  const hh = h * g;
  if (hh <= 0) return null;
  return (
    <rect
      x={cx - BW / 2}
      y={BASE - hh}
      width={BW}
      height={hh}
      fill={fill}
      stroke={stroke ?? 'none'}
      strokeWidth={stroke ? 4 : 0}
    />
  );
};

const ValueLabel: React.FC<{cx: number; top: number; start: number; to: number; decimals?: number; color: string}> = ({
  cx,
  top,
  start,
  to,
  decimals = 0,
  color,
}) => {
  const p = useEnter(start, 'snappy');
  return (
    <div style={{position: 'absolute', left: cx - 200, width: 400, top, textAlign: 'center', opacity: p}}>
      <Counter to={to} start={start} frames={30} decimals={decimals} suffix=" %" size={SIZE.main} color={color} />
    </div>
  );
};

const CatLabel: React.FC<{cx: number; start: number; lines: string[]}> = ({cx, start, lines}) => (
  <Reveal delay={start} dy={16} style={{position: 'absolute', left: cx - 200, width: 400, top: BASE + 14, textAlign: 'center'}}>
    {lines.map((l) => (
      <div key={l} style={{fontFamily: FONT.head, fontSize: SIZE.secondary, color: C.ink, lineHeight: 1.12}}>
        {l}
      </div>
    ))}
  </Reveal>
);

// ---------------------------------------------------------------- split bar
const SB_Y = 500;
const SB_H = 140;
const SB_W = W - 2 * MARGIN_X;
const SLIVER = Math.round(SB_W * 0.01);

const Split: React.FC = () => {
  const frame = useCurrentFrame();
  const enter = grow(frame, S_SPLIT, XF);
  const exit = out(frame, S_DASH);
  const track = grow(frame, S_SPLIT + 4, 20);
  const sliver = useEnter(T(13.5), 'snappy');
  const icons = useEnter(T(13.7), 'pop');
  const fill = grow(frame, T(16.6), 36);
  const ix = MARGIN_X;
  return (
    <AbsoluteFill style={{opacity: enter * exit, transform: `translateX(${(1 - enter) * 60 + (1 - exit) * -60}px)`}}>
      <Reveal delay={S_SPLIT} style={{position: 'absolute', left: MARGIN_X, top: MARGIN_TOP - 30}}>
        <div style={{fontFamily: FONT.black, fontSize: SIZE.main, color: C.ink}}>Where do complaints come from?</div>
      </Reveal>
      <svg width={W} height={1080} style={{position: 'absolute', inset: 0}}>
        <rect x={MARGIN_X} y={SB_Y} width={SB_W * track} height={SB_H} fill={C.rule} />
        <rect x={MARGIN_X} y={SB_Y + SB_H * (1 - sliver)} width={SLIVER} height={SB_H * sliver} fill={C.ink} />
        <rect x={MARGIN_X + SLIVER + 3} y={SB_Y} width={Math.max(0, (SB_W - SLIVER - 3) * fill)} height={SB_H} fill={C.accent} />
        {/* leader + pictograms */}
        <g opacity={icons}>
          <line x1={ix + SLIVER / 2} y1={SB_Y - 8} x2={ix + SLIVER / 2} y2={SB_Y - 56} stroke={C.ink} strokeWidth={2} />
          <g transform={`translate(${ix + 40} 390) scale(${icons})`}>
            {/* sun */}
            <circle r={22} fill="none" stroke={C.ink} strokeWidth={4} />
            {Array.from({length: 8}).map((_, i) => {
              const a = (i * Math.PI) / 4;
              return (
                <line
                  key={i}
                  x1={Math.cos(a) * 31}
                  y1={Math.sin(a) * 31}
                  x2={Math.cos(a) * 42}
                  y2={Math.sin(a) * 42}
                  stroke={C.ink}
                  strokeWidth={4}
                  strokeLinecap="round"
                />
              );
            })}
          </g>
          <g transform={`translate(${ix + 150} 392) scale(${icons})`}>
            {/* cloud with bolt */}
            <path
              d="M -40 14 A 18 18 0 0 1 -30 -16 A 24 24 0 0 1 14 -24 A 20 20 0 0 1 42 2 A 14 14 0 0 1 36 14 Z"
              fill="none"
              stroke={C.ink}
              strokeWidth={4}
              strokeLinejoin="round"
            />
            <path d="M 2 18 L -8 36 L 4 36 L -4 54" fill="none" stroke={C.ink} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
          </g>
          <g transform={`translate(${ix + 260} 392) scale(${icons})`}>
            {/* strike sign */}
            <rect x={-34} y={-44} width={68} height={44} rx={4} fill="none" stroke={C.ink} strokeWidth={4} />
            <line x1={0} y1={0} x2={0} y2={48} stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
            <line x1={0} y1={-34} x2={0} y2={-18} stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
            <circle cx={0} cy={-9} r={3} fill={C.ink} />
          </g>
        </g>
      </svg>
      <div style={{position: 'absolute', left: ix + 340, top: 330}}>
        <Reveal delay={T(13.8)} dy={16}>
          <div style={{fontFamily: FONT.head, fontWeight: 700, fontSize: SIZE.secondary, color: C.ink}}>Strikes and weather</div>
        </Reveal>
        <Reveal delay={T(15.6)} dy={16}>
          <div style={{fontFamily: FONT.black, fontSize: SIZE.main, color: C.ink}}>
            about 1 % <span style={{fontFamily: FONT.head, fontSize: SIZE.secondary, color: C.muted}}>of reviews</span>
          </div>
        </Reveal>
      </div>
      <Reveal
        delay={T(17.3)}
        dy={0}
        style={{position: 'absolute', left: MARGIN_X + SLIVER + 40, top: SB_Y, height: SB_H, display: 'flex', alignItems: 'center'}}
      >
        <div style={{fontFamily: FONT.head, fontWeight: 700, fontSize: SIZE.secondary, color: C.cream}}>
          Internal: cancellations, refunds, customer service, fees
        </div>
      </Reveal>
      <Reveal delay={T(18.2)} style={{position: 'absolute', right: MARGIN_X, top: SB_Y + SB_H + 40}}>
        <div style={{fontFamily: FONT.black, fontSize: SIZE.main, color: C.accent}}>Mostly internal causes</div>
      </Reveal>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- dashboard
const BR_X = MARGIN_X;
const BR_Y = 56;
const BR_W = 1160;
const BAR_H = 72;
const IMG_H = Math.round((BR_W * 1504) / 2400);
const TABS = ['Market overview', 'Positioning', 'Topics and drivers', 'Head-to-head', 'Simulation', 'Notes for users'];

const Dashboard: React.FC = () => {
  const frame = useCurrentFrame();
  const enter = useEnter(S_DASH, 'soft');
  const zoom = interpolate(frame, [S_DASH + 6, END - 20], [1, 1.12], {...CL, easing: EASE.inOut});
  const ox = interpolate(frame, [S_DASH + 6, END - 20], [30, 55], {...CL, easing: EASE.inOut});
  const oy = interpolate(frame, [S_DASH + 6, END - 20], [20, 40], {...CL, easing: EASE.inOut});
  const cross = interpolate(frame, [T(25.2), T(25.2) + 18], [0, 1], {...CL, easing: EASE.inOut});
  return (
    <AbsoluteFill style={{opacity: Math.min(1, enter * 1.4)}}>
      <div
        style={{
          position: 'absolute',
          left: BR_X,
          top: BR_Y,
          width: BR_W,
          height: BAR_H + IMG_H,
          borderRadius: 18,
          overflow: 'hidden',
          border: `2px solid ${C.rule}`,
          boxShadow: `0 24px 60px ${C.ink}26`,
          transform: `translateY(${(1 - enter) * 60}px) scale(${0.96 + 0.04 * enter})`,
          transformOrigin: 'center top',
        }}
      >
        <div style={{height: BAR_H, background: C.rule, display: 'flex', alignItems: 'center', padding: '0 24px', gap: 12}}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{width: 18, height: 18, borderRadius: 9, background: C.grey}} />
          ))}
          <div
            style={{
              marginLeft: 20,
              flex: 1,
              height: 48,
              borderRadius: 24,
              background: C.cream,
              display: 'flex',
              alignItems: 'center',
              padding: '0 24px',
              fontFamily: FONT.head,
              fontSize: SIZE.caption,
              color: C.muted,
              whiteSpace: 'nowrap',
            }}
          >
            bryan-boisleve.shinyapps.io/wizz-air-review-monitor
          </div>
        </div>
        <div style={{position: 'relative', width: BR_W, height: IMG_H, overflow: 'hidden', background: C.cream}}>
          <div style={{position: 'absolute', inset: 0, transform: `scale(${zoom})`, transformOrigin: `${ox}% ${oy}%`}}>
            <Img src={staticFile('img/dashboard_topics.jpg')} style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}} />
            <Img
              src={staticFile('img/dashboard_marche.jpg')}
              style={{position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: cross}}
            />
          </div>
        </div>
      </div>
      {/* tab chips */}
      <div style={{position: 'absolute', left: BR_X + BR_W + 60, top: BR_Y + 40, width: W - MARGIN_X - (BR_X + BR_W + 60)}}>
        <Reveal delay={T(20.0)}>
          <div style={{fontFamily: FONT.black, fontSize: SIZE.title, color: C.ink, lineHeight: 1}}>6 tabs</div>
        </Reveal>
        <Reveal delay={T(20.0)} index={1}>
          <div style={{fontFamily: FONT.head, fontSize: SIZE.secondary, color: C.muted, marginTop: 8, marginBottom: 28}}>live dashboard</div>
        </Reveal>
        {TABS.map((t, i) => (
          <Chip key={t} label={t} delay={T(20.4) + i * STAGGER} lightAt={T(21.4) + i * 15} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

const Chip: React.FC<{label: string; delay: number; lightAt: number}> = ({label, delay, lightAt}) => {
  const frame = useCurrentFrame();
  const light = interpolate(frame, [lightAt, lightAt + 8], [0, 1], {...CL, easing: EASE.out});
  const pop = useEnter(lightAt, 'pop');
  const bump = frame >= lightAt ? 1 + 0.06 * Math.sin(Math.min(1, pop) * Math.PI) : 1;
  return (
    <Reveal delay={delay} dy={20} style={{marginBottom: 16}}>
      <div
        style={{
          display: 'inline-block',
          padding: '12px 26px',
          borderRadius: 40,
          border: `3px solid ${interpolateColors(light, [0, 1], [C.rule, C.accent])}`,
          background: interpolateColors(light, [0, 1], [C.cream, C.accent]),
          color: interpolateColors(light, [0, 1], [C.muted, C.cream]),
          fontFamily: FONT.head,
          fontWeight: 700,
          fontSize: SIZE.secondary,
          whiteSpace: 'nowrap',
          transform: `scale(${bump})`,
          transformOrigin: 'left center',
        }}
      >
        {label}
      </div>
    </Reveal>
  );
};

// ---------------------------------------------------------------- block
export const Block4: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      {frame < S_BARS + XF ? <Title /> : null}
      {frame >= S_CHART && frame < S_BARS + XF ? <BubbleChart /> : null}
      {frame >= S_BARS && frame < S_SPLIT + XF ? <Bars /> : null}
      {frame >= S_SPLIT && frame < S_DASH + XF ? <Split /> : null}
      {frame >= S_DASH ? <Dashboard /> : null}
    </AbsoluteFill>
  );
};
