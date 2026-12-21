// Station 4: ink flood, three method cards that fly in with depth and each take the full screen
// for the whole phrase that names them (titles write themselves in when the method is named). Card A receives the 13 constellation dots as its positioning map.
import React from 'react';
import {random, spring, useCurrentFrame} from 'remotion';
import {C, EASE, FONT, FPS, SPRING} from '../../tokens';
import {Letters, prog} from '../shared';
import {Odometer} from './Odometer';
import {
  AIRLINES, CARD_H, CARD_W, GROUP_COLOR, PAD, SC_R, SWITCH, T, VIS, expandOf, geomOf, scatterLocal,
} from './cues';

/** Card title: the index is there from the start; the method name writes itself in when it is spoken. */
const Title: React.FC<{lines: string[]; index: string; at: number}> = ({lines, index, at}) => (
  <>
    <div style={{position: 'absolute', left: PAD, top: PAD, fontFamily: FONT.mono, fontWeight: 700, fontSize: 36, color: C.ink, letterSpacing: 3}}>{index}</div>
    <div style={{position: 'absolute', left: PAD, top: 84, width: CARD_W - 2 * PAD}}>
      {lines.map((l, k) => (
        <Letters key={l} text={l} at={at + k * 6} every={0.8} size={48} color={C.ink} />
      ))}
    </div>
  </>
);

const Footer: React.FC<{at: number; children: React.ReactNode}> = ({at, children}) => {
  const frame = useCurrentFrame();
  const p = prog(frame, at + 16, at + 30, EASE.out);
  return (
    <div style={{position: 'absolute', left: PAD, top: 512, width: CARD_W - 2 * PAD, fontFamily: FONT.head, fontWeight: 700, fontSize: 36, lineHeight: 1.15, color: C.ink, opacity: p, transform: `translateY(${((1 - p) * 16).toFixed(1)}px)`}}>
      {children}
    </div>
  );
};

// ------------------------------------------------------------------ (a) positioning map

const Scatter: React.FC = () => {
  const frame = useCurrentFrame();
  const axes = prog(frame, T.up[0] + 4, T.up[0] + 24, EASE.out);
  const wizz = scatterLocal(AIRLINES[0]);
  const lab = prog(frame, T.up[0] + 36, T.up[0] + 48, EASE.out);
  const cx = VIS.x + VIS.w / 2;
  const cy = VIS.y + VIS.h / 2 + 18;
  return (
    <>
      <svg style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}} width={CARD_W} height={CARD_H}>
        <line x1={cx - (VIS.w / 2) * axes} x2={cx + (VIS.w / 2) * axes} y1={cy} y2={cy} stroke={C.rule} strokeWidth={3} />
        <line x1={cx} x2={cx} y1={cy - (VIS.h / 2 - 10) * axes} y2={cy + (VIS.h / 2 - 10) * axes} stroke={C.rule} strokeWidth={3} />
        {frame >= SWITCH
          ? [...AIRLINES.slice(1), AIRLINES[0]].map((a) => {
              const p = scatterLocal(a);
              return <circle key={a.name} cx={p.x} cy={p.y} r={a.g === 'focal' ? SC_R + 4 : SC_R} fill={GROUP_COLOR[a.g]} />;
            })
          : null}
      </svg>
      <div style={{position: 'absolute', left: wizz.x - 30, top: wizz.y - 64, fontFamily: FONT.black, fontSize: 36, color: C.accent, opacity: lab, whiteSpace: 'nowrap'}}>Wizz Air</div>
    </>
  );
};

// ------------------------------------------------------------------ (b) topic model chips (confetti)

const CHIP_W = 76;
const CHIP_H = 64;
const CHIP_GAP = 12;

const Chips: React.FC = () => {
  const frame = useCurrentFrame();
  const ox = VIS.x + (VIS.w - (5 * CHIP_W + 4 * CHIP_GAP)) / 2;
  const oy = VIS.y + (VIS.h - (2 * CHIP_H + CHIP_GAP)) / 2;
  const cx = VIS.x + VIS.w / 2 - CHIP_W / 2;
  const cy = VIS.y + VIS.h / 2 - CHIP_H / 2;
  return (
    <>
      {Array.from({length: 10}, (_, i) => {
        const gx = ox + (i % 5) * (CHIP_W + CHIP_GAP);
        const gy = oy + Math.floor(i / 5) * (CHIP_H + CHIP_GAP);
        const d = T.up[1] + 14 + i * 2;
        const p = spring({frame: frame - d, fps: FPS, config: {damping: 11, stiffness: 150, mass: 0.7}});
        const r1 = random(`chip-a${i}`) - 0.5;
        const r2 = random(`chip-b${i}`) - 0.5;
        const bulge = Math.sin(Math.PI * Math.min(1, p)) * 160;
        const x = cx + (gx - cx) * p + r1 * bulge * 1.6;
        const y = cy + (gy - cy) * p - Math.abs(r2) * bulge - 40 * Math.sin(Math.PI * Math.min(1, p));
        const rot = (1 - Math.min(1, p)) * r1 * 540;
        return (
          <React.Fragment key={i}>
            <div style={{position: 'absolute', left: gx, top: gy, width: CHIP_W, height: CHIP_H, boxSizing: 'border-box', borderRadius: 32, border: `3px dashed ${C.ink}44`}} />
            {p > 0.001 ? (
              <div
                style={{
                  position: 'absolute', left: x, top: y, width: CHIP_W, height: CHIP_H, borderRadius: 32, background: C.ink, color: C.cream,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT.head, fontWeight: 700, fontSize: 32,
                  transform: `rotate(${rot.toFixed(1)}deg) scale(${Math.min(1, p * 1.4).toFixed(3)})`, opacity: Math.min(1, p * 3),
                }}
              >
                T{i + 1}
              </div>
            ) : null}
          </React.Fragment>
        );
      })}
    </>
  );
};

// ------------------------------------------------------------------ (c) RoBERTa ring gauge

const Gauge: React.FC = () => {
  const frame = useCurrentFrame();
  const size = 262;
  const sw = 30;
  const rad = (size - sw) / 2;
  const circ = 2 * Math.PI * rad;
  const fill = prog(frame, T.fill, T.n84, EASE.out) * 0.84;
  const punch = frame < T.n84 ? 1 : frame < T.n84 + 5 ? 1 + 0.12 * ((frame - T.n84) / 5) : 1 + 0.12 * Math.max(0, 1 - (frame - T.n84 - 5) / 8);
  const numIn = prog(frame, T.fill - 6, T.fill + 4, EASE.out);
  const left = VIS.x + (VIS.w - size) / 2;
  const top = VIS.y + (VIS.h - size) / 2;
  return (
    <div style={{position: 'absolute', left, top, width: size, height: size}}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={rad} fill="none" stroke={C.rule} strokeWidth={sw} />
        {fill > 0.004 ? (
          <circle
            cx={size / 2} cy={size / 2} r={rad} fill="none" stroke={C.ink} strokeWidth={sw} strokeLinecap="round"
            strokeDasharray={`${circ * fill} ${circ}`} transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        ) : null}
      </svg>
      <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${punch.toFixed(3)})`, opacity: numIn}}>
        <Odometer value="84" start={T.fill} dur={T.n84 - T.fill} size={72} />
        <span style={{fontFamily: FONT.black, fontSize: 36, color: C.ink, marginLeft: 4, marginTop: 18}}>%</span>
      </div>
    </div>
  );
};

// ------------------------------------------------------------------ card shell

// every card is cream, so all card text is ink

const Card: React.FC<{i: number; children: React.ReactNode}> = ({i, children}) => {
  const frame = useCurrentFrame();
  const p = spring({frame: frame - T.fly[i], fps: FPS, config: SPRING.snappy});
  if (p <= 0.001) return null;
  const e = expandOf(i, frame);
  const g = geomOf(i, e);
  // the other cards step back in depth while one is full screen
  const others = [0, 1, 2].filter((j) => j !== i).map((j) => Math.max(0, expandOf(j, frame)));
  const back = Math.max(...others);
  const q = 1 - p;
  const z = frame >= T.up[i] ? 10 + i : i;
  return (
    <div
      style={{
        position: 'absolute', left: g.x, top: g.y, width: g.w, height: g.h, zIndex: z, opacity: Math.min(1, p * 2.2),
        transform: `perspective(1600px) translate3d(0, ${(q * 320).toFixed(1)}px, ${(-q * 900).toFixed(1)}px) rotateX(${(q * 32).toFixed(2)}deg) rotateY(${(q * -26).toFixed(2)}deg) scale(${(1 - 0.06 * back).toFixed(4)})`,
      }}
    >
      <div style={{position: 'absolute', inset: 0, background: C.cream, borderRadius: g.radius, boxShadow: `0 ${30 + 30 * q}px 70px ${C.ink}`}} />
      <div style={{position: 'absolute', left: g.w / 2 - CARD_W / 2, top: g.h / 2 - CARD_H / 2, width: CARD_W, height: CARD_H, transform: `scale(${g.k.toFixed(4)})`, transformOrigin: '50% 50%'}}>
        {children}
      </div>
    </div>
  );
};

export const Methods: React.FC = () => {
  const frame = useCurrentFrame();
  const foot84 = prog(frame, T.n84 + 6, T.n84 + 18, EASE.out);
  return (
    <>
      <div style={{position: 'absolute', left: 120, top: 92}}>
        <Letters text="Three methods" at={T.methods} every={1.2} size={72} color={C.cream} />
      </div>
      <Card i={0}>
        <Title index="01" lines={['Positioning', 'map']} at={T.title[0]} />
        <Scatter />
        <Footer at={T.title[0]}>where each airline stands</Footer>
      </Card>
      <Card i={1}>
        <Title index="02" lines={['Topic model,', '10 topics']} at={T.title[1]} />
        <Chips />
        <Footer at={T.title[1]}>what drives satisfaction</Footer>
      </Card>
      <Card i={2}>
        <Title index="03" lines={['AI check:', 'RoBERTa']} at={T.title[2]} />
        <Gauge />
        <Footer at={T.title[2]}>
          <span style={{opacity: 1 - foot84, position: 'absolute'}}>sentiment vs the rating</span>
          <span style={{opacity: foot84}}>agrees with the ratings 84 % of the time</span>
        </Footer>
      </Card>
    </>
  );
};
