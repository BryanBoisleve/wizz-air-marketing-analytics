// Scenes C and D in one camera world: the board line morphs into a rising growth line (ink),
// a cream iris floods from the break point while the same line plunges in magenta (reputation),
// then the camera glides down to "three questions".
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {C, EASE, FONT} from '../../tokens';
import {Camera, DotGrid, Letters, Punch, prog} from '../shared';
import {BOARD_LINE} from './Board';
import {F, alpha, lerp, sp} from './cues';

const N = 48;
const GX0 = BOARD_LINE.x0;
const GX1 = 1180;
const growY = (t: number) => 870 - 560 * Math.pow(t, 1.5) + 14 * Math.sin(t * 9) * (1 - t);
const PEAK = {x: GX1, y: growY(1)};
const COVID_X = GX0 + 0.45 * (GX1 - GX0);
const PLUNGE = `M${PEAK.x},${PEAK.y} C1250,${PEAK.y - 34} 1330,${PEAK.y - 10} 1420,520 S1600,760 1720,790`;

const linePath = (m: number): string => {
  const pts: string[] = [];
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const fx = lerp(BOARD_LINE.x0, BOARD_LINE.x1, t);
    const gx = lerp(GX0, GX1, t);
    const x = lerp(fx, gx, m);
    const y = lerp(BOARD_LINE.y, growY(t), m);
    pts.push(`${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(' ');
};

/** The growth chart in a given colour scheme (drawn twice: on ink, and on cream inside the iris). */
const ChartLayer: React.FC<{bg: string; fg: string; dark: boolean}> = ({bg, fg, dark}) => {
  const frame = useCurrentFrame();
  const m = prog(frame, F.morph, F.morph + 34, EASE.inOut);
  const covid = sp(frame, F.covid, 'snappy');
  const restart = sp(frame, F.brk, 'snappy');
  const dash = (on: number, y0: number, y1: number, x: number) => (
    <line x1={x} x2={x} y1={y0} y2={lerp(y0, y1, on)} stroke={alpha(fg, 0.5)} strokeWidth={3} strokeDasharray="12 12" />
  );
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, background: bg, overflow: 'hidden'}}>
      <DotGrid dark={dark} opacity={0.3} />
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
        {dash(covid, 900, 640, COVID_X)}
        {dash(restart, 800, PEAK.y + 60, PEAK.x)}
        <path d={linePath(m)} fill="none" stroke={fg} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div style={{position: 'absolute', left: COVID_X - 100, width: 200, top: 912, textAlign: 'center', fontFamily: FONT.mono, fontSize: 40, color: alpha(fg, 0.75), opacity: covid}}>COVID</div>
      <div style={{position: 'absolute', left: PEAK.x - 150, width: 300, top: PEAK.y - 110, textAlign: 'center', fontFamily: FONT.mono, fontSize: 40, color: alpha(fg, 0.75), opacity: restart}}>RESTART</div>
      <div style={{position: 'absolute', left: 300, top: 300}}>
        <Letters text="growth" at={F.growthLabel} size={120} color={fg} every={1.6} />
      </div>
    </div>
  );
};

const Spark: React.FC = () => {
  const frame = useCurrentFrame();
  const p = prog(frame, F.brk, F.brk + 14, EASE.out);
  if (p <= 0 || p >= 1) return null;
  return (
    <svg width={1920} height={1080} style={{position: 'absolute', left: 0, top: 0}}>
      {Array.from({length: 8}, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        const r0 = 20 + p * 40;
        const r1 = 30 + p * 90;
        return <line key={i} x1={PEAK.x + Math.cos(a) * r0} y1={PEAK.y + Math.sin(a) * r0} x2={PEAK.x + Math.cos(a) * r1} y2={PEAK.y + Math.sin(a) * r1} stroke={C.accent} strokeWidth={6} strokeLinecap="round" opacity={1 - p} />;
      })}
    </svg>
  );
};

const Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const fill = prog(frame, F.three, F.three + 14, EASE.out);
  return (
    <div style={{position: 'absolute', left: 0, top: 1080, width: 1920, height: 1080, background: C.cream, overflow: 'hidden'}}>
      <DotGrid opacity={0.25} />
      <div style={{position: 'absolute', left: 120, top: 150}}>
        <Letters text="The CEO and the CMO ask us" at={F.ceo} size={84} color={C.ink} every={1.2} />
      </div>
      <div style={{position: 'absolute', left: 300, top: 290, width: 520, display: 'flex', justifyContent: 'center'}}>
        <Punch at={F.three - 8}>
          <div style={{fontFamily: FONT.black, fontSize: 640, lineHeight: 1, color: alpha(C.ink, fill), WebkitTextStroke: `8px ${C.ink}`}}>3</div>
        </Punch>
      </div>
      <div style={{position: 'absolute', left: 860, top: 580}}>
        <Letters text="questions" at={F.three + 4} size={140} color={C.ink} every={1.8} />
      </div>
    </div>
  );
};

export const ChartWorld: React.FC = () => {
  const frame = useCurrentFrame();
  const iris = prog(frame, F.brk + 2, F.brk + 34, EASE.inOut) * 1500;
  const plunge = prog(frame, F.brk + 2, F.brk + 40, EASE.inOut);
  return (
    <Camera
      worldW={1920}
      worldH={2160}
      keys={[
        {at: F.morph, x: 960, y: 540, s: 1},
        {at: F.brk, x: 1000, y: 525, s: 1.05},
        {at: F.panFrom, x: 960, y: 500, s: 1.0},
        {at: F.panTo, x: 960, y: 1620, s: 1},
        {at: F.q[0], x: 960, y: 1620, s: 1.04},
      ]}
    >
      <ChartLayer bg={C.ink} fg={C.cream} dark />
      {iris > 0 ? (
        <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, clipPath: `circle(${iris.toFixed(1)}px at ${PEAK.x}px ${PEAK.y}px)`}}>
          <ChartLayer bg={C.cream} fg={C.ink} dark={false} />
        </div>
      ) : null}
      <svg width={1920} height={1080} style={{position: 'absolute', left: 0, top: 0}}>
        {plunge > 0 ? (
          <path d={PLUNGE} fill="none" stroke={C.accent} strokeWidth={14} strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - plunge} />
        ) : null}
        {plunge > 0 ? <circle cx={PEAK.x} cy={PEAK.y} r={14 * Math.min(1, plunge * 4)} fill={C.accent} /> : null}
      </svg>
      <Spark />
      <div style={{position: 'absolute', right: 1920 - 1760, top: 830}}>
        <Letters text="reputation" at={F.repLabel} size={110} color={C.accent} every={1.6} />
      </div>
      <Intro />
    </Camera>
  );
};

