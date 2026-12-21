// Block 4 V2: findings, the causes and the dashboard (one voice, ~25 s).
// Scenes (each glued to the voice with cue()):
//  A  cream   "WHY?" drawn with thick strokes; the strokes explode into the bubble chart axes and ticks.
//  B  cream   bubble chart on a travelling camera; the "?" dot becomes the T10 bubble, which grows into an iris.
//  C  magenta the T10 bubble is now the whole screen: odometer numbers, columns, "+9 points" bracket, "x2" loop.
//  D  ink     horizontal wipe; 3D tilted split bar: a 1 % sliver (sun, cloud, strike) vs internal causes.
//  E  ink     the magenta bar morphs into a browser chrome; the URL types in; six tab cards on a 3D carousel.
import React from 'react';
import {AbsoluteFill, Easing, interpolate, interpolateColors, useCurrentFrame} from 'remotion';
import {C, EASE, FONT, H, MARGIN_X, SPRING, W} from '../tokens';
import {blockFrames, cue} from '../timing';
import {Bg, CL, Camera, CamKey, DotGrid, Grain, Letters, Punch, Sfx, Watermark, prog, useDrift} from './shared';
import {Cloud, Odometer, Strike, Sun, TabGlyph, sp} from './block4/parts';

const B = 4;
const T = (s: number): number => cue(B, s);
const END = blockFrames(B);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

// ------------------------------------------------------------------ timeline (frames)
const F = {
  whyIn: T(0),
  antic: T(1.05),
  boom: T(1.45),
  t10Grow: T(2.3),
  label: T(2.6),
  others: T(2.8),
  push: T(3.9),
  iris: T(4.75),
  irisEnd: T(5.3),
  n31: T(5.4),
  n22: T(7.0),
  n9: T(8.3),
  nBefore: T(10.0),
  x2: T(10.5),
  wipe: T(12.55),
  wipeEnd: T(13.15),
  track: T(13.3),
  icons: T(13.7),
  one: T(15.0),
  fill: T(16.2),
  mostly: T(17.0),
  flatten: T(18.6),
  morph: T(19.35),
  url: T(20.2),
  cards: T(20.4),
  step0: T(22.6),
};
const STEP = 15; // frames between two lit tabs
const STEPS = Array.from({length: 7}, (_, k) => F.step0 + k * STEP); // k = 6 closes the full turn

// ------------------------------------------------------------------ bubble chart geometry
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
const X0 = 400;
const X1 = 1640;
const Y0 = 880;
const PH = 640;
const GMIN = -0.06;
const GMAX = 0.12;
const px = (imp: number): number => X0 + imp * (X1 - X0);
const py = (g: number): number => Y0 - ((g - GMIN) / (GMAX - GMIN)) * PH;
const pr = (share: number): number => 200 * Math.sqrt(share);
const KEY = TOPICS[9];
const KX = px(KEY.imp);
const KY = py(KEY.gap);
const KR = pr(KEY.share);
const YTICKS = [-0.05, 0, 0.05, 0.1];
const XTICKS = [0.25, 0.5, 0.75];

// Camera: still, then pushes in on the T10 bubble just before it floods the screen.
const CAM_S = 1.45;
const CAM: CamKey[] = [
  {at: 0, x: W / 2, y: H / 2, s: 1},
  {at: F.push, x: W / 2, y: H / 2, s: 1},
  {at: F.iris + 4, x: KX, y: KY, s: CAM_S},
];
const camAt = (frame: number): {x: number; y: number; s: number} => {
  const at = CAM.map((k) => k.at);
  const v = (f: (k: CamKey) => number) => interpolate(frame, at, CAM.map(f), {...CL, easing: EASE.inOut});
  return {x: v((k) => k.x), y: v((k) => k.y), s: v((k) => k.s)};
};

// ------------------------------------------------------------------ scene A: WHY? strokes -> axes
type Seg = [number, number, number, number];
type Stroke = {from: Seg; to: Seg; w: number; tw: number};
// "WHY?" drawn as thick round strokes (cap height 280..800). Every stroke has a job in the chart.
const STROKES: Stroke[] = [
  // W -> the four y ticks
  ...[
    [150, 280, 270, 800],
    [270, 800, 390, 430],
    [390, 430, 510, 800],
    [510, 800, 630, 280],
  ].map((s, i): Stroke => ({from: s as Seg, to: [X0 - 20, py(YTICKS[i]), X0, py(YTICKS[i])], w: 86, tw: 4})),
  // H -> y axis, zero line, x axis
  {from: [750, 280, 750, 800], to: [X0, Y0, X0, py(GMAX)], w: 86, tw: 4},
  {from: [1030, 280, 1030, 800], to: [X0, py(0), X1 + 60, py(0)], w: 86, tw: 2.5},
  {from: [750, 540, 1030, 540], to: [X0, Y0, X1 + 60, Y0], w: 86, tw: 4},
  // Y -> the three x ticks
  ...[
    [1140, 280, 1280, 540],
    [1420, 280, 1280, 540],
    [1280, 540, 1280, 800],
  ].map((s, i): Stroke => ({from: s as Seg, to: [px(XTICKS[i]), Y0, px(XTICKS[i]), Y0 + 20], w: 86, tw: 4})),
];
const QDOT = {x: 1640, y: 768, r: 50};
const QPATH = 'M 1530 372 C 1530 250, 1750 250, 1750 372 C 1750 470, 1640 470, 1640 600';

const WhyAndAxes: React.FC = () => {
  const frame = useCurrentFrame();
  const drift = useDrift(6, 'why');
  // entrance (draw-on) and anticipation (a small squeeze before the burst)
  const squeeze = interpolate(frame, [F.antic, F.boom - 2, F.boom + 6], [1, 0.94, 1], {...CL, easing: EASE.inOut});
  const k = squeeze;
  const cx = W / 2;
  const cy = 540;
  const pre = (x: number, y: number): [number, number] => [cx + (x - cx) * k + drift.x * (1 - prog(frame, F.boom, F.boom + 10)), cy + (y - cy) * k + drift.y * (1 - prog(frame, F.boom, F.boom + 10))];
  const qp = prog(frame, F.boom, F.boom + 24, Easing.in(Easing.cubic));
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      {STROKES.map((s, i) => {
        const draw = prog(frame, F.whyIn + i * 1.5, F.whyIn + i * 1.5 + 14, EASE.out);
        if (draw < 0.01) return null; // round caps would leave a dot before the stroke starts
        const m = sp(frame, F.boom + i * 1.6, {damping: 15, stiffness: 95});
        const [ax, ay] = pre(s.from[0], s.from[1]);
        const [bx, by] = pre(s.from[2], s.from[3]);
        const x1 = lerp(ax, s.to[0], m);
        const y1 = lerp(ay, s.to[1], m);
        const x2 = lerp(bx, s.to[2], m);
        const y2 = lerp(by, s.to[3], m);
        // draw-on: the segment grows from its first point
        const ex = lerp(x1, x2, draw);
        const ey = lerp(y1, y2, draw);
        const w = Math.max(s.tw, lerp(s.w * k, s.tw, Math.min(1, m * 1.15)));
        return <line key={i} x1={x1} y1={y1} x2={ex} y2={ey} stroke={C.ink} strokeWidth={w} strokeLinecap={m > 0.9 ? 'butt' : 'round'} opacity={i === 5 ? lerp(1, 0.45, m) : 1} />;
      })}
      {/* the "?" hook scatters away */}
      <path
        d={QPATH}
        fill="none"
        stroke={C.ink}
        strokeWidth={86 * k}
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={1 - prog(frame, F.whyIn + 10, F.whyIn + 26, EASE.out)}
        opacity={1 - qp}
        transform={`translate(${qp * 260} ${-qp * 340}) rotate(${qp * 40} 1640 420)`}
      />
    </svg>
  );
};

/** The "?" dot: flies to the T10 position and becomes the key bubble (shared element). */
const KeyDot: React.FC = () => {
  const frame = useCurrentFrame();
  const appear = sp(frame, F.whyIn + 18, SPRING.pop);
  const fly = sp(frame, F.boom + 4, {damping: 17, stiffness: 80});
  const grow = sp(frame, F.t10Grow, {damping: 11, stiffness: 120});
  const k = interpolate(frame, [F.antic, F.boom - 2, F.boom + 6], [1, 0.94, 1], {...CL, easing: EASE.inOut});
  const x = lerp(W / 2 + (QDOT.x - W / 2) * k, KX, fly);
  const y = lerp(540 + (QDOT.y - 540) * k, KY, fly);
  const r0 = QDOT.r * appear * k;
  const r1 = lerp(r0, 28, fly);
  const r = lerp(r1, KR, grow);
  const color = interpolateColors(fly, [0, 1], [C.ink, C.accent]);
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      <circle cx={x} cy={y} r={Math.max(0, r)} fill={color} />
    </svg>
  );
};

// ------------------------------------------------------------------ scene B: bubble chart
const Bubble: React.FC<{t: (typeof TOPICS)[number]; delay: number; dim: number}> = ({t, delay, dim}) => {
  const frame = useCurrentFrame();
  const p = sp(frame, delay, {damping: 10, stiffness: 170, mass: 0.8});
  const d = useDrift(3, `b${t.id}`);
  return (
    <circle
      cx={px(t.imp) + d.x}
      cy={py(t.gap) + d.y}
      r={Math.max(0, pr(t.share) * p)}
      fill={t.gap > 0 ? C.accent : C.blue}
      opacity={dim * Math.min(1, p * 1.5) * 0.9}
    />
  );
};

const ChartLabels: React.FC = () => {
  const frame = useCurrentFrame();
  const a = prog(frame, F.boom + 22, F.boom + 40, EASE.out);
  const lab = sp(frame, F.label, SPRING.snappy);
  const labOut = 1 - prog(frame, F.push, F.push + 10);
  const tick = (g: number): string => (g === 0 ? '0' : `${g > 0 ? '+' : '-'}${Math.round(Math.abs(g) * 100)}`);
  return (
    <>
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        <g opacity={a}>
          {YTICKS.map((g) => (
            <text key={g} x={X0 - 34} y={py(g) + 12} textAnchor="end" fontFamily={FONT.head} fontSize={36} fill={C.muted}>
              {tick(g)}
            </text>
          ))}
          <text x={X0 - 130} y={py(0.03)} transform={`rotate(-90 ${X0 - 130} ${py(0.03)})`} textAnchor="middle" fontFamily={FONT.head} fontSize={36} fill={C.muted}>
            gap vs competitors (pts)
          </text>
          <text x={X1 + 60} y={Y0 + 62} textAnchor="end" fontFamily={FONT.head} fontSize={36} fill={C.muted}>
            importance for the rating →
          </text>
        </g>
        <g opacity={lab * labOut} transform={`translate(${(1 - lab) * 24} 0)`}>
          <line x1={KX + KR + 10} y1={KY} x2={KX + KR + 58} y2={KY} stroke={C.accent} strokeWidth={4} />
          <text x={KX + KR + 74} y={KY - 10} fontFamily={FONT.head} fontWeight={700} fontSize={44} fill={C.ink}>
            Cancellations, refunds
          </text>
          <text x={KX + KR + 74} y={KY + 44} fontFamily={FONT.head} fontWeight={700} fontSize={44} fill={C.ink}>
            and customer service
          </text>
        </g>
      </svg>
      <div style={{position: 'absolute', left: MARGIN_X, top: 96, opacity: a, transform: `translateY(${(1 - a) * 20}px)`}}>
        <div style={{fontFamily: FONT.head, fontSize: 40, color: C.muted}}>Each bubble is a topic. Size = share of Wizz Air reviews.</div>
      </div>
    </>
  );
};

const ChartWorld: React.FC = () => {
  const frame = useCurrentFrame();
  const focus = prog(frame, F.push - 10, F.push + 10);
  const dim = lerp(1, 0.3, focus);
  return (
    <Camera keys={CAM} worldW={W} worldH={H}>
      <AbsoluteFill>
        <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
          {TOPICS.slice(0, 9).map((t, i) => (
            <Bubble key={t.id} t={t} delay={F.others + i * 4} dim={dim} />
          ))}
        </svg>
        <ChartLabels />
        <WhyAndAxes />
        {frame < F.iris - 8 ? <KeyDot /> : null}
      </AbsoluteFill>
    </Camera>
  );
};

/** Screen-space iris: the T10 bubble swells until it is the whole magenta background. */
const Iris: React.FC = () => {
  const frame = useCurrentFrame();
  const cam = camAt(frame);
  const sx = W / 2 + (KX - cam.x) * cam.s;
  const sy = H / 2 + (KY - cam.y) * cam.s;
  const base = KR * cam.s;
  const antic = interpolate(frame, [F.iris - 8, F.iris], [1, 0.9], {...CL, easing: EASE.inOut});
  const grow = prog(frame, F.iris, F.irisEnd, Easing.in(Easing.cubic));
  const r = lerp(base * antic, Math.hypot(W, H) * 0.75, grow);
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      <circle cx={sx} cy={sy} r={r} fill={C.accent} />
    </svg>
  );
};

// ------------------------------------------------------------------ scene C: magenta numbers
const BASE = 860;
const KPX = 440 / 31.1;
const BW = 230;
const CXB = 520; // Wizz Air before Covid
const CXA = 920; // Wizz Air after Covid
const CXC = 1320; // competitors
const HA = 31.1 * KPX;
const HC = 22.12 * KPX;
const HB = 14.6 * KPX;

const Column: React.FC<{cx: number; h: number; at: number; fill: string; stroke?: string; dashed?: boolean}> = ({cx, h, at, fill, stroke, dashed}) => {
  const frame = useCurrentFrame();
  const g = sp(frame, at, {damping: 13, stiffness: 90});
  const hh = Math.max(0, h * g);
  return (
    <rect
      x={cx - BW / 2}
      y={BASE - hh}
      width={BW}
      height={hh}
      fill={fill}
      stroke={stroke ?? 'none'}
      strokeWidth={stroke ? 5 : 0}
      strokeDasharray={dashed ? '14 10' : undefined}
    />
  );
};

const ColLabel: React.FC<{cx: number; at: number; lines: string[]}> = ({cx, at, lines}) => {
  const frame = useCurrentFrame();
  const p = sp(frame, at + 6, SPRING.snappy);
  return (
    <div style={{position: 'absolute', left: cx - 200, width: 400, top: BASE + 16, textAlign: 'center', opacity: p, transform: `translateY(${(1 - p) * 20}px)`}}>
      {lines.map((l) => (
        <div key={l} style={{fontFamily: FONT.head, fontWeight: 700, fontSize: 40, color: C.cream, lineHeight: 1.12}}>
          {l}
        </div>
      ))}
    </div>
  );
};

const MagentaScene: React.FC = () => {
  const frame = useCurrentFrame();
  const shift = -prog(frame, F.wipe, F.wipeEnd) * 120; // parallax while the ink wipe covers it
  const bracket = prog(frame, F.n9, F.n9 + 16, EASE.out);
  const arrow = prog(frame, F.x2, F.x2 + 22, EASE.out);
  const bx = CXC + BW / 2 + 34;
  const titleP = sp(frame, F.n31 - 4, SPRING.soft);
  return (
    <AbsoluteFill style={{transform: `translateX(${shift}px)`}}>
      <Bg color={C.accent} />
      <DotGrid dark opacity={0.5} />
      <Watermark text="REFUNDS" dark y={330} speed={1.4} />
      <div style={{position: 'absolute', left: MARGIN_X, top: 84}}>
        <Letters text="Cancellations, refunds" at={F.n31 - 6} size={64} color={C.cream} every={0.8} />
        <Letters text="and customer service" at={F.n31 + 4} size={64} color={C.cream} every={0.8} />
      </div>
      <div style={{position: 'absolute', right: MARGIN_X, top: 100, fontFamily: FONT.head, fontSize: 40, color: C.cream, opacity: titleP * 0.9}}>
        share of review content
      </div>
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        <line x1={CXB - BW / 2 - 60} y1={BASE} x2={CXC + BW / 2 + 60} y2={BASE} stroke={C.cream} strokeWidth={3} opacity={titleP} />
        <Column cx={CXB} h={HB} at={F.nBefore} fill={`${C.cream}33`} stroke={C.cream} dashed />
        <Column cx={CXA} h={HA} at={F.n31} fill={C.cream} />
        <Column cx={CXC} h={HC} at={F.n22} fill={C.blue} stroke={C.cream} />
        {/* +9 points bracket */}
        <g opacity={bracket}>
          <line x1={CXA + BW / 2 + 6} y1={BASE - HA} x2={bx} y2={BASE - HA} stroke={C.cream} strokeWidth={3} strokeDasharray="8 10" />
          <path
            d={`M ${bx - 18} ${BASE - HA} H ${bx} V ${BASE - HC} H ${bx - 18}`}
            fill="none"
            stroke={C.cream}
            strokeWidth={5}
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - bracket}
          />
        </g>
        {/* x2 loop arrow from "before" to "after" */}
        <path
          d={`M ${CXB - 40} ${BASE - HB - 140} C ${CXB - 70} ${BASE - HB - 300}, ${CXB + 80} ${BASE - HB - 360}, ${CXB + 120} ${BASE - HB - 280} C ${CXB + 150} ${BASE - HB - 220}, ${CXB + 60} ${BASE - HB - 200}, ${CXB + 70} ${BASE - HB - 280} C ${CXB + 80} ${BASE - HB - 360}, ${CXB + 150} ${BASE - HB - 390}, ${CXA - 205} ${BASE - HB - 380}`}
          fill="none"
          stroke={C.cream}
          strokeWidth={6}
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - arrow}
        />
        <path
          d={`M ${CXA - 228} ${BASE - HB - 398} L ${CXA - 202} ${BASE - HB - 380} L ${CXA - 228} ${BASE - HB - 362}`}
          fill="none"
          stroke={C.cream}
          strokeWidth={6}
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={arrow > 0.96 ? 1 : 0}
        />
      </svg>
      {/* numbers */}
      <div style={{position: 'absolute', left: CXA - 300, width: 600, top: BASE - HA - 172, display: 'flex', justifyContent: 'center'}}>
        <Odometer value="31 %" at={F.n31} size={150} color={C.cream} />
      </div>
      <div style={{position: 'absolute', left: CXC - 200, width: 400, top: BASE - HC + 24, display: 'flex', justifyContent: 'center'}}>
        <Odometer value="22 %" at={F.n22} size={72} color={C.cream} />
      </div>
      <div style={{position: 'absolute', left: CXB - 220, width: 440, top: BASE - HB - 116, display: 'flex', justifyContent: 'center'}}>
        <Odometer value="14.6 %" at={F.nBefore} size={92} color={C.cream} />
      </div>
      <div style={{position: 'absolute', left: bx + 22, top: BASE - (HA + HC) / 2 - 70}}>
        <Punch at={F.n9}>
          <div style={{fontFamily: FONT.black, fontSize: 104, lineHeight: 1, color: C.cream}}>+9</div>
          <div style={{fontFamily: FONT.head, fontWeight: 700, fontSize: 40, color: C.cream}}>points</div>
        </Punch>
      </div>
      <div style={{position: 'absolute', left: CXB - 300, top: BASE - HB - 420}}>
        <Punch at={F.x2 + 14}>
          <div style={{fontFamily: FONT.black, fontSize: 110, lineHeight: 1, color: C.cream}}>x2</div>
        </Punch>
      </div>
      <ColLabel cx={CXB} at={F.nBefore} lines={['Wizz Air', 'before Covid']} />
      <ColLabel cx={CXA} at={F.n31} lines={['Wizz Air', 'after Covid']} />
      <ColLabel cx={CXC} at={F.n22} lines={['Competitors']} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ scene D: ink split bar
const SB_X = MARGIN_X;
const SB_Y = 520;
const SB_W = W - 2 * MARGIN_X;
const SB_H = 150;
const SLIVER = Math.round(SB_W * 0.01);
const MAG_X = SB_X + SLIVER + 3;
const MAG_W = SB_W - SLIVER - 3;

const InkScene: React.FC = () => {
  const frame = useCurrentFrame();
  const enter = prog(frame, F.wipe + 4, F.wipeEnd + 6, EASE.out);
  const tiltIn = sp(frame, F.track, {damping: 20, stiffness: 60});
  const flat = prog(frame, F.flatten, F.morph, EASE.inOut);
  const tilt = lerp(30, 12, tiltIn) * (1 - flat);
  const yaw = lerp(-14, -4, tiltIn) * (1 - flat);
  const track = prog(frame, F.track, F.track + 20, EASE.out);
  const sliver = sp(frame, F.icons - 4, SPRING.snappy);
  const icon = (i: number) => sp(frame, F.icons + i * 4, {damping: 10, stiffness: 180, mass: 0.8});
  const fill = sp(frame, F.fill, {damping: 14, stiffness: 55});
  const fadeAway = 1 - prog(frame, F.morph - 10, F.morph + 2);
  const one = sp(frame, F.one, SPRING.snappy);
  const inLabel = sp(frame, F.fill + 16, SPRING.snappy);
  const drift = useDrift(5, 'bar');
  return (
    <AbsoluteFill style={{transform: `translateX(${(1 - enter) * 160}px)`}}>
      <div style={{position: 'absolute', left: MARGIN_X, top: 100, opacity: fadeAway}}>
        <Letters text="Where do complaints come from?" at={F.wipe + 8} size={72} color={C.cream} every={0.9} />
      </div>
      <AbsoluteFill style={{perspective: 1400, perspectiveOrigin: '50% 45%'}}>
        <AbsoluteFill style={{transformStyle: 'preserve-3d', transform: `translateY(${drift.y * (1 - flat)}px) rotateX(${tilt}deg) rotateY(${yaw}deg)`, transformOrigin: `960px ${SB_Y + SB_H / 2}px`}}>
          <svg width={W} height={H} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
            {/* track */}
            <rect x={SB_X} y={SB_Y} width={SB_W * track} height={SB_H} fill="none" stroke={C.cream} strokeOpacity={0.35 * fadeAway} strokeWidth={2} />
            {/* 1 % sliver: external causes */}
            <rect x={SB_X} y={SB_Y + SB_H * (1 - sliver)} width={SLIVER} height={SB_H * sliver} fill={C.cream} opacity={fadeAway} />
            {/* internal causes grow from the sliver */}
            {frame < F.morph ? <rect x={MAG_X} y={SB_Y} width={Math.max(0, MAG_W * fill)} height={SB_H} fill={C.accent} /> : null}
            <g opacity={fadeAway}>
              <line x1={SB_X + SLIVER / 2} y1={SB_Y - 10} x2={SB_X + SLIVER / 2} y2={SB_Y - 60 * sliver} stroke={C.cream} strokeWidth={3} />
              <g transform={`translate(${SB_X + 60} 412) scale(${icon(0)})`}>
                <Sun color={C.cream} />
              </g>
              <g transform={`translate(${SB_X + 180} 410) scale(${icon(1)})`}>
                <Cloud color={C.cream} />
              </g>
              <g transform={`translate(${SB_X + 300} 414) scale(${icon(2)})`}>
                <Strike color={C.cream} />
              </g>
            </g>
          </svg>
          <div style={{position: 'absolute', left: SB_X + 400, top: 318, opacity: fadeAway * Math.min(1, icon(2) * 1.3)}}>
            <div style={{fontFamily: FONT.head, fontWeight: 700, fontSize: 44, color: C.cream}}>Strikes and weather</div>
            <div style={{display: 'flex', alignItems: 'baseline', gap: 18, opacity: one, transform: `translateY(${(1 - one) * 20}px)`}}>
              <span style={{fontFamily: FONT.head, fontSize: 40, color: C.cream}}>about</span>
              <Odometer value="1 %" at={F.one} size={84} color={C.cream} />
              <span style={{fontFamily: FONT.head, fontSize: 40, color: C.cream}}>of reviews</span>
            </div>
          </div>
          <div
            style={{
              position: 'absolute',
              left: MAG_X + 50,
              top: SB_Y,
              height: SB_H,
              display: 'flex',
              alignItems: 'center',
              opacity: inLabel * fadeAway,
              transform: `translateX(${(1 - inLabel) * -30}px)`,
              fontFamily: FONT.head,
              fontWeight: 700,
              fontSize: 42,
              color: C.cream,
              whiteSpace: 'nowrap',
            }}
          >
            Internal: cancellations, refunds, customer service, fees
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
      <div style={{position: 'absolute', left: MARGIN_X, top: 760, opacity: fadeAway}}>
        <Letters text="Mostly internal causes" at={F.mostly} size={112} color={C.cream} every={0.8} />
        <div
          style={{
            height: 14,
            marginTop: 8,
            marginLeft: 450,
            width: 465,
            background: C.accent,
            transform: `scaleX(${prog(frame, F.mostly + 18, F.mostly + 34, EASE.out)})`,
            transformOrigin: 'left center',
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ scene E: browser + 3D carousel
const BR = {x: 180, y: 70, w: 1560, chrome: 84, body: 846};
const TABS = ['Market overview', 'Positioning', 'Topics and drivers', 'Head-to-head', 'Simulation', 'Notes for users'];
const CARD_W = 440;
const CARD_H = 270;
const RADIUS = 520;

/** The magenta "internal causes" bar travels up and becomes the browser chrome (shared element). */
const BrowserChrome: React.FC = () => {
  const frame = useCurrentFrame();
  const m = sp(frame, F.morph, {damping: 17, stiffness: 85});
  const dip = interpolate(frame, [F.morph - 6, F.morph, F.morph + 6], [0, 14, 0], CL); // anticipation
  const x = lerp(MAG_X, BR.x, m);
  const y = lerp(SB_Y, BR.y, m) + dip;
  const w = lerp(MAG_W, BR.w, m);
  const h = lerp(SB_H, BR.chrome, m);
  const ui = prog(frame, F.morph + 14, F.morph + 26, EASE.out);
  const body = sp(frame, F.morph + 5, {damping: 20, stiffness: 70});
  return (
    <>
      {/* window body draws down from the chrome */}
      <div
        style={{
          position: 'absolute',
          left: BR.x,
          top: BR.y + BR.chrome,
          width: BR.w,
          height: BR.body * body,
          border: `2px solid ${C.cream}33`,
          borderTop: 'none',
          borderRadius: '0 0 18px 18px',
          boxShadow: `0 30px 80px ${C.accent}22`,
          opacity: Math.min(1, body * 2),
        }}
      />
      <div style={{position: 'absolute', left: x, top: y, width: w, height: h, background: C.accent, borderRadius: `${18 * m}px ${18 * m}px 0 0`, display: 'flex', alignItems: 'center', padding: '0 26px', gap: 14}}>
        {[0, 1, 2].map((i) => (
          <div key={i} style={{width: 18, height: 18, borderRadius: 9, background: C.cream, opacity: ui * (i === 0 ? 1 : 0.6), transform: `scale(${ui})`}} />
        ))}
        <div
          style={{
            marginLeft: 22,
            flex: 1,
            height: 52,
            borderRadius: 26,
            background: C.cream,
            display: 'flex',
            alignItems: 'center',
            padding: '0 26px',
            opacity: ui,
            transform: `scaleX(${0.6 + 0.4 * ui})`,
            transformOrigin: 'left center',
            overflow: 'hidden',
          }}
        >
          <Letters text="bryan-boisleve.shinyapps.io/wizz-air-review-monitor" at={F.url} size={34} color={C.ink} font={FONT.head} every={0.8} />
          <div style={{width: 3, height: 36, marginLeft: 4, background: C.ink, opacity: frame < F.url + 52 ? 0 : Math.floor(frame / 12) % 2 === 0 ? 1 : 0.15}} />
        </div>
        <div style={{fontFamily: FONT.black, fontSize: 30, color: C.cream, opacity: prog(frame, F.url + 46, F.url + 56), marginLeft: 10, display: 'flex', alignItems: 'center', gap: 10}}>
          <div style={{width: 14, height: 14, borderRadius: 7, background: C.cream, opacity: 0.6 + 0.4 * Math.sin(frame / 6)}} />
          LIVE
        </div>
      </div>
    </>
  );
};

const Carousel: React.FC = () => {
  const frame = useCurrentFrame();
  const intro = sp(frame, F.cards, {damping: 18, stiffness: 55});
  const steps = STEPS.slice(1).reduce((n, f) => n + sp(frame, f, {damping: 15, stiffness: 110}), 0);
  const rot = -60 * steps - (1 - intro) * 150 - prog(frame, STEPS[6] + 20, END, EASE.out) * 8;
  const litOf = (i: number): number =>
    STEPS.reduce((n, f, k) => (k % 6 !== i ? n : n + sp(frame, f, SPRING.pop) - (k < 6 ? sp(frame, f + STEP, SPRING.snappy) : 0)), 0);
  const done = frame >= STEPS[6];
  const caption = sp(frame, STEPS[6] + 6, SPRING.soft);
  return (
    <>
      <AbsoluteFill style={{perspective: 2000, perspectiveOrigin: '50% 40%'}}>
        <div
          style={{
            position: 'absolute',
            left: W / 2,
            top: 520,
            width: 0,
            height: 0,
            transformStyle: 'preserve-3d',
            transform: `rotateX(-7deg) translateZ(${-RADIUS * (1 - intro) * 1.5}px) rotateY(${rot}deg)`,
          }}
        >
          {TABS.map((t, i) => {
            const ang = i * 60 + rot;
            const facing = Math.cos((ang * Math.PI) / 180); // 1 = front
            const lit = Math.max(0, litOf(i));
            const visited = done || STEPS.some((f, k) => k % 6 === i && frame >= f);
            const bg = interpolateColors(Math.min(1, lit), [0, 1], [C.ink, C.accent]);
            return (
              <div
                key={t}
                style={{
                  position: 'absolute',
                  left: -CARD_W / 2,
                  top: -CARD_H / 2,
                  width: CARD_W,
                  height: CARD_H,
                  borderRadius: 18,
                  background: bg,
                  border: `3px solid ${visited ? C.accent : `${C.cream}55`}`,
                  backfaceVisibility: 'hidden',
                  transform: `rotateY(${i * 60}deg) translateZ(${RADIUS}px) scale(${1 + 0.05 * Math.sin(Math.min(1, lit) * Math.PI)})`,
                  opacity: intro * interpolate(facing, [-0.2, 0.5, 1], [0, 0.55, 1], CL),
                  padding: '30px 34px',
                  boxSizing: 'border-box',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: lit > 0.5 ? `0 30px 60px ${C.accent}55` : 'none',
                }}
              >
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                  <span style={{fontFamily: FONT.mono, fontWeight: 700, fontSize: 36, color: C.cream, opacity: 0.8}}>0{i + 1}</span>
                  <TabGlyph index={i} color={C.cream} accent={lit > 0.5 ? C.ink : C.accent} />
                </div>
                <div style={{fontFamily: FONT.head, fontWeight: 700, fontSize: 44, color: C.cream, lineHeight: 1.05}}>{t}</div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 860,
          textAlign: 'center',
          fontFamily: FONT.head,
          fontWeight: 700,
          fontSize: 40,
          color: C.cream,
          opacity: caption,
          transform: `translateY(${(1 - caption) * 20}px)`,
        }}
      >
        6 tabs <span style={{color: C.accent}}>·</span> what-if simulation <span style={{color: C.accent}}>·</span> tracked every month
      </div>
    </>
  );
};

/** Horizontal wipe from magenta to ink, led by a cream edge. */
const InkWipe: React.FC<{children: React.ReactNode}> = ({children}) => {
  const frame = useCurrentFrame();
  const p = prog(frame, F.wipe, F.wipeEnd, EASE.inOut);
  const left = (1 - p) * 100;
  return (
    <AbsoluteFill style={{clipPath: `inset(0 0 0 ${left.toFixed(3)}%)`}}>
      <Bg color={C.ink} />
      <DotGrid dark />
      {children}
      {p < 1 ? <div style={{position: 'absolute', top: 0, bottom: 0, left: `${left}%`, width: 14, background: C.cream}} /> : null}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ block
export const Block4V2: React.FC = () => {
  const frame = useCurrentFrame();
  const showChart = frame < F.irisEnd + 1;
  const showMagenta = frame >= F.irisEnd && frame < F.wipeEnd + 2;
  const showInk = frame >= F.wipe;
  return (
    <AbsoluteFill style={{fontFamily: FONT.head}}>
      {showChart ? (
        <AbsoluteFill>
          <Bg color={C.cream} />
          <DotGrid opacity={0.3} />
          <ChartWorld />
          {frame >= F.iris - 8 ? <Iris /> : null}
        </AbsoluteFill>
      ) : null}
      {showMagenta ? <MagentaScene /> : null}
      {showInk ? (
        <InkWipe>
          {frame < F.morph + 4 ? <InkScene /> : null}
          {frame >= F.morph - 1 ? <BrowserChrome /> : null}
          {frame >= F.cards - 4 ? <Carousel /> : null}
        </InkWipe>
      ) : null}
      <Grain opacity={0.06} />

      {/* sound */}
      <Sfx kind="pop" at={F.whyIn} />
      <Sfx kind="whoosh" at={F.boom - 4} />
      <Sfx kind="pop" at={F.t10Grow} />
      <Sfx kind="pop" at={F.others} />
      <Sfx kind="pop" at={F.others + 12} />
      <Sfx kind="pop" at={F.others + 24} />
      <Sfx kind="whoosh" at={F.iris - 6} />
      <Sfx kind="thud" at={F.n31} />
      <Sfx kind="flip" at={F.n22} />
      <Sfx kind="thud" at={F.n9} />
      <Sfx kind="flip" at={F.nBefore} />
      <Sfx kind="pop" at={F.x2 + 14} />
      <Sfx kind="whoosh" at={F.wipe - 4} />
      <Sfx kind="pop" at={F.icons} />
      <Sfx kind="pop" at={F.one} />
      <Sfx kind="whoosh" at={F.fill - 2} />
      <Sfx kind="whoosh" at={F.morph - 4} />
      <Sfx kind="whoosh" at={F.cards} />
      {STEPS.slice(0, 6).map((f) => (
        <Sfx key={f} kind="tick" at={f} />
      ))}
    </AbsoluteFill>
  );
};
