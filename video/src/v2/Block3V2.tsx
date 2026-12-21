// Block 3 V2: Findings, the position. Dark, high-contrast block on ink.
// Scenes: slam title -> iris -> 1.9 vs 3.5 towers -> vertical whip -> 89-dot grid floods the screen magenta
// -> elevator camera up the 13-rung ranking ladder (Wizz Air 11th) -> diagonal wipe -> dumbbell chart, calm hold.
import React from 'react';
import {AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, EASE, FONT, H, W} from '../tokens';
import {cue, blockFrames} from '../timing';
import {Bg, Camera, CL, DotGrid, Grain, Sfx, Watermark, prog, useDrift} from './shared';
import {AIRLINES} from '../scenes/block3/data';
import {Odometer, RANKED, Slam, WIZZ, WIZZ_RANK, groupColor, ordinal, shake} from './block3/parts';

const B = 3;
const EASE_IN = Easing.in(Easing.cubic);

// ------------------------------------------------------------------ timeline (all from cue())
const T = {
  voice: cue(B, 0),
  irisA: cue(B, 1.5) - 15, // magenta disc grows
  irisB: cue(B, 1.5) - 7, // ink disc opens on the numbers
  s2: cue(B, 1.5),
  wizz: cue(B, 3.8), // "1.9"
  lc: cue(B, 5.6), // "3.5"
  bracket: cue(B, 6.6),
  s2out: cue(B, 8) - 26, // anticipation, then whip up
  s3in: cue(B, 8) - 18,
  fill: cue(B, 8) - 2, // "Eighty-nine percent"
  flood: cue(B, 8) + 32,
  text89: cue(B, 8) + 40,
  elev: cue(B, 12.1) - 32,
  lit: cue(B, 12.1) - 4, // "eleventh"
  zoom: cue(B, 12.1) + 24,
  wipe: cue(B, 14.5) - 6,
  rows: cue(B, 14.5) + 8,
  near: cue(B, 19.5), // "already near the bottom"
  end: blockFrames(B),
};
const IRIS_A = 14;
const IRIS_B = 16;
const WIPE = 20;
const R_MAX = Math.hypot(W, H) / 2 + 20;

// ------------------------------------------------------------------ scene 1: slam title
const S1: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame > T.irisA + IRIS_A + 2) return null;
  const sweep = prog(frame, 1, 16, EASE.out);
  const head = prog(frame, 1, 16, EASE.inOut);
  // anticipation: a small step back, then pushed towards the camera by the iris
  const s = interpolate(frame, [T.irisA - 8, T.irisA - 2, T.irisA + IRIS_A], [1, 0.97, 1.18], {...CL, easing: EASE.inOut});
  return (
    <AbsoluteFill style={{transform: `scale(${s})`}}>
      <div style={{position: 'absolute', left: 120, top: 538, height: 8, width: 1680 * sweep, background: C.accent}} />
      <div style={{position: 'absolute', left: 120 + 1680 * head - 40, top: 530, width: 40, height: 24, borderRadius: 12, background: C.accent, opacity: head > 0.02 && head < 1 ? 0.9 : 0, filter: 'blur(6px)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 330, display: 'flex', justifyContent: 'center'}}>
        <Slam text="THE PICTURE" at={T.voice + 4} size={180} color={C.cream} every={1.6} />
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 580, display: 'flex', justifyContent: 'center'}}>
        <Slam text="IS CLEAR." at={T.voice + 24} size={180} color={C.cream} every={1.8} accentFrom={3} />
      </div>
    </AbsoluteFill>
  );
};

/** Two-step iris: a magenta disc covers the title, then an ink disc opens on the numbers. */
const IrisDisc: React.FC = () => {
  const frame = useCurrentFrame();
  const r = prog(frame, T.irisA, T.irisA + IRIS_A, EASE.inOut) * R_MAX;
  if (frame < T.irisA || frame > T.irisB + IRIS_B) return null;
  return <div style={{position: 'absolute', left: W / 2 - r, top: H / 2 - r, width: 2 * r, height: 2 * r, borderRadius: r, background: C.accent}} />;
};

// ------------------------------------------------------------------ scene 2: 1.9 vs 3.5 towers
const BASE = 900; // baseline y of the towers (0 on the 0-10 scale)
const PX10 = 76; // px per rating point (10 -> y = 140)
const TOWER_W = 400;
const XW = 560; // Wizz Air tower centre
const XL = 1360; // low-cost tower centre
const NUM = 360;

const Tower: React.FC<{x: number; value: number; at: number; color: string; label: string; labelAt: number}> = ({x, value, at, color, label, labelAt}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const g = spring({frame: frame - at, fps, config: {damping: 10, stiffness: 140, mass: 0.9}});
  const h = value * PX10 * g;
  const lab = prog(frame, labelAt, labelAt + 14, EASE.out);
  const lit = prog(frame, at - 4, at + 6, EASE.out);
  // numeral rides the top of the tower and punches in
  const t = frame - at;
  const ps = t < 0 ? 0 : interpolate(t, [0, 5, 13], [1.5, 0.95, 1], {...CL, easing: EASE.out});
  const po = interpolate(t, [0, 3], [0, 1], CL);
  return (
    <>
      {/* 0-10 track */}
      <div style={{position: 'absolute', left: x - TOWER_W / 2, top: BASE - 10 * PX10, width: TOWER_W, height: 10 * PX10, background: C.cream, opacity: 0.04, borderRadius: 4}} />
      {/* tower */}
      <div
        style={{
          position: 'absolute', left: x - TOWER_W / 2, top: BASE - h, width: TOWER_W, height: h,
          background: `linear-gradient(to top, ${color}, ${color}CC)`, borderTop: `6px solid ${C.cream}`, boxSizing: 'border-box',
          boxShadow: `0 0 90px ${color}66`, opacity: h > 1 ? 1 : 0,
        }}
      />
      {/* numeral */}
      <div
        style={{
          position: 'absolute', left: x - 400, width: 800, top: BASE - h - 24 - NUM, display: 'flex', justifyContent: 'center',
          opacity: po, transform: `scale(${ps})`, transformOrigin: 'center bottom',
        }}
      >
        {t >= 0 ? <Odometer text={value.toFixed(1)} at={at} size={NUM} color={color === C.blue ? C.cream : C.cream} /> : null}
      </div>
      {/* label under the baseline */}
      <div
        style={{
          position: 'absolute', left: x - 400, width: 800, top: BASE + 22, textAlign: 'center', fontFamily: FONT.black, fontSize: 44,
          letterSpacing: 2, color: lit > 0.5 ? color === C.blue ? C.cream : C.cream : C.cream, opacity: lab * (0.45 + 0.55 * lit),
          transform: `translateY(${(1 - lab) * 20}px)`,
        }}
      >
        <span style={{display: 'inline-block', width: 26, height: 26, borderRadius: 13, background: color, marginRight: 16, verticalAlign: 'middle', position: 'relative', top: -4}} />
        {label}
      </div>
    </>
  );
};

const S2: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < T.irisB - 1 || frame > T.s2out + 26) return null;
  const r = prog(frame, T.irisB, T.irisB + IRIS_B, EASE.inOut) * R_MAX;
  const sw = shake(frame, T.wizz);
  const sl = shake(frame, T.lc);
  const push = interpolate(frame, [T.s2, T.s2out], [1, 1.035], {...CL, easing: EASE.inOut});
  const out = interpolate(frame, [T.s2out, T.s2out + 6, T.s2out + 24], [0, 24, -1150], {...CL, easing: EASE.inOut});
  const kick = prog(frame, T.s2 + 4, T.s2 + 22, EASE.out);
  const guides = prog(frame, T.s2 + 8, T.s2 + 30, EASE.out);
  // bracket between the tower tops
  const yW = BASE - WIZZ.postMean * PX10;
  const yL = BASE - 3.5 * PX10;
  const br = interpolate(frame - T.bracket, [0, 6, 11], [0, 1.08, 1], CL);
  const brL = interpolate(frame - T.bracket - 4, [0, 5, 10], [0, 1.1, 1], CL);
  const bx = (XW + XL) / 2;
  return (
    <AbsoluteFill style={{clipPath: r < R_MAX ? `circle(${r}px at 50% 50%)` : undefined}}>
      <Bg color={C.ink}>
        <DotGrid dark opacity={0.5} />
      </Bg>
      <AbsoluteFill style={{transform: `translate(${sw.x + sl.x}px, ${sw.y + sl.y + out}px) scale(${push})`}}>
        <div style={{position: 'absolute', left: 120, top: 84, fontFamily: FONT.head, fontWeight: 700, fontSize: 40, color: C.cream, opacity: 0.75 * kick, transform: `translateX(${(1 - kick) * -30}px)`}}>
          Mean rating out of 10, Economy reviews since mid-2021
        </div>
        {/* scale guides 0 and 10 */}
        {[0, 10].map((v) => (
          <React.Fragment key={v}>
            <div style={{position: 'absolute', left: 120, top: BASE - v * PX10 - 1, width: 1680 * guides, height: 2, background: C.cream, opacity: v === 0 ? 0.5 : 0.18}} />
            <div style={{position: 'absolute', right: 120, top: BASE - v * PX10 - 44, fontFamily: FONT.head, fontWeight: 700, fontSize: 34, color: C.cream, opacity: 0.5 * guides}}>{v}</div>
          </React.Fragment>
        ))}
        <Tower x={XW} value={WIZZ.postMean} at={T.wizz} color={C.accent} label="WIZZ AIR" labelAt={T.s2 + 10} />
        <Tower x={XL} value={3.5} at={T.lc} color={C.blue} label="LOW-COST RIVALS" labelAt={T.s2 + 16} />
        {/* bracket */}
        <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, opacity: br > 0 ? 1 : 0}}>
          <line x1={XW + TOWER_W / 2 + 10} y1={yW} x2={bx} y2={yW} stroke={C.cream} strokeWidth={3} strokeDasharray="8 8" opacity={0.6 * Math.min(1, br)} />
          <line x1={bx} y1={yL} x2={XL - TOWER_W / 2 - 10} y2={yL} stroke={C.cream} strokeWidth={3} strokeDasharray="8 8" opacity={0.6 * Math.min(1, br)} />
          <g transform={`translate(${bx} ${(yW + yL) / 2}) scale(1 ${br}) translate(${-bx} ${-(yW + yL) / 2})`}>
            <line x1={bx} y1={yL} x2={bx} y2={yW} stroke={C.accent} strokeWidth={8} />
            <line x1={bx - 22} y1={yL} x2={bx + 22} y2={yL} stroke={C.accent} strokeWidth={8} />
            <line x1={bx - 22} y1={yW} x2={bx + 22} y2={yW} stroke={C.accent} strokeWidth={8} />
          </g>
        </svg>
        <div
          style={{
            position: 'absolute', left: bx - 200, width: 400, top: yW + 18, textAlign: 'center', fontFamily: FONT.black, fontSize: 96,
            color: C.cream, opacity: Math.min(1, brL * 2), transform: `scale(${brL})`,
          }}
        >
          -1.6
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ scene 3: dot grid, flood, ranking ladder (one camera world)
const GX = 960; // world centre of the grid and of the 89 % title
const GY = 2400;
const PITCH = 72;
const DOT = 56;
// diagonal fill order: the 89 first cells along (row + col) are filled
const CELLS = Array.from({length: 100}, (_, i) => ({r: Math.floor(i / 10), c: i % 10}))
  .sort((a, b) => a.r + a.c - (b.r + b.c) || a.r - b.r)
  .map((cell, k) => ({...cell, filled: k < 89}));
const FLOOD_LEN = 16;

const Grid: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame > T.flood + 32) return null;
  const x0 = GX - (10 * PITCH) / 2 + (PITCH - DOT) / 2;
  const y0 = GY - (10 * PITCH) / 2 + (PITCH - DOT) / 2;
  const emptyFade = 1 - prog(frame, T.flood - 4, T.flood + 6, EASE.out);
  const sorted = [...CELLS].sort((a, b) => Number(a.filled) - Number(b.filled));
  return (
    <>
      {sorted.map(({r, c, filled}) => {
        const left = x0 + c * PITCH;
        const top = y0 + r * PITCH;
        if (!filled) {
          return <div key={`${r}-${c}`} style={{position: 'absolute', left, top, width: DOT, height: DOT, borderRadius: DOT / 2, border: `4px solid ${C.cream}`, boxSizing: 'border-box', opacity: 0.4 * emptyFade}} />;
        }
        const at = T.fill + (r + c) * 1.5;
        const pop = interpolate(frame, [at, at + 5, at + 9], [0, 1.12, 1], {...CL, easing: EASE.out});
        const d = Math.hypot(r - 4.5, c - 4.5);
        const fs = T.flood + d * 1.4;
        const grow = interpolate(frame, [fs, fs + FLOOD_LEN], [1, 46], {...CL, easing: EASE_IN});
        return (
          <div key={`${r}-${c}`} style={{position: 'absolute', left, top, width: DOT, height: DOT}}>
            <div style={{position: 'absolute', inset: 0, borderRadius: DOT / 2, border: `4px solid ${C.cream}`, boxSizing: 'border-box', opacity: 0.25 * (1 - pop)}} />
            <div style={{position: 'absolute', inset: 0, borderRadius: DOT / 2, background: C.accent, transform: `scale(${pop * grow})`}} />
          </div>
        );
      })}
    </>
  );
};

const Title89: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame - T.text89;
  if (t < 0) return null;
  const s = interpolate(t, [0, 6, 14], [1.4, 0.96, 1], {...CL, easing: EASE.out});
  const o = interpolate(t, [0, 4], [0, 1], CL);
  const sub = prog(frame, T.text89 + 10, T.text89 + 26, EASE.out);
  const cap = prog(frame, T.text89 + 20, T.text89 + 36, EASE.out);
  return (
    <div style={{position: 'absolute', left: GX - 900, width: 1800, top: GY - 330, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      <div style={{opacity: o, transform: `scale(${s})`, display: 'flex', alignItems: 'flex-end'}}>
        <Odometer text="89" at={T.text89} size={340} color={C.cream} cycles={1} />
        <span style={{fontFamily: FONT.black, fontSize: 200, lineHeight: 1, color: C.cream, marginLeft: 24, marginBottom: 20}}>%</span>
      </div>
      <div style={{fontFamily: FONT.black, fontSize: 130, lineHeight: 1.05, color: C.cream, marginTop: 10, opacity: sub, transform: `translateY(${(1 - sub) * 40}px)`}}>dissatisfied</div>
      <div style={{fontFamily: FONT.head, fontWeight: 700, fontSize: 40, color: C.ink, marginTop: 26, opacity: cap, transform: `translateY(${(1 - cap) * 20}px)`}}>
        Wizz Air Economy reviews since mid-2021, rating 4 or less out of 10
      </div>
    </div>
  );
};

const RUNG = 130;
const Y13 = 1800; // world y of rung 13 (rank 1 is at the top)
const rungY = (rank: number): number => Y13 - (13 - rank) * RUNG;
const LX = 120;
const LW = 1260;
const BAR_X = 860;
const BAR_PX = 820;

const Ladder: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < T.elev - 10) return null;
  const lit = prog(frame, T.lit, T.lit + 12, EASE.out);
  const lab = frame - (T.lit + 4);
  const ls = lab < 0 ? 0 : interpolate(lab, [0, 6, 12], [1.4, 0.95, 1], {...CL, easing: EASE.out});
  const lo = interpolate(lab, [0, 4], [0, 1], CL);
  const rails = prog(frame, T.elev - 10, T.elev + 20, EASE.out);
  const top = rungY(1) - RUNG / 2 - 20;
  const bottom = rungY(13) + RUNG / 2;
  return (
    <>
      {/* rails */}
      {[LX - 30, LX + LW + 30].map((x) => (
        <div key={x} style={{position: 'absolute', left: x - 3, top: bottom - (bottom - top) * rails, width: 6, height: (bottom - top) * rails, background: C.cream, opacity: 0.35}} />
      ))}
      {RANKED.map((a, i) => {
        const rank = i + 1;
        const isW = a.group === 'focal';
        const y = rungY(rank);
        const at = T.elev - 6 + (13 - rank) * 2;
        const e = prog(frame, at, at + 14, EASE.out);
        const bar = prog(frame, at + 4, at + 22, EASE.out);
        const dim = isW ? 1 : 1 - 0.35 * lit;
        const txt = isW ? (lit > 0.4 ? C.accent : C.cream) : C.cream;
        return (
          <div key={a.airline} style={{position: 'absolute', left: LX, top: y - 50, width: LW, height: 100, opacity: e * dim, transform: `translateX(${(1 - e) * 60}px)`}}>
            {isW ? <div style={{position: 'absolute', inset: 0, background: C.cream, borderRadius: 8, transform: `scaleX(${lit})`, transformOrigin: 'left center', boxShadow: `0 20px 60px ${C.ink}55`}} /> : null}
            {!isW ? <div style={{position: 'absolute', left: 0, right: 0, bottom: -15, height: 2, background: C.cream, opacity: 0.25}} /> : null}
            <div style={{position: 'absolute', left: 10, width: 120, top: 0, height: 100, display: 'flex', alignItems: 'center', justifyContent: 'flex-end', fontFamily: FONT.black, fontSize: 72, color: txt}}>
              {rank}
            </div>
            <div style={{position: 'absolute', left: 170, top: 0, height: 100, display: 'flex', alignItems: 'center', fontFamily: FONT.head, fontWeight: 700, fontSize: 56, color: txt}}>
              {a.airline}
            </div>
            <div style={{position: 'absolute', left: BAR_X - LX, top: 34, width: a.postSatisfied * BAR_PX * bar, height: 32, borderRadius: 4, background: isW && lit > 0.4 ? C.accent : C.ink, opacity: isW ? 1 : 0.55}} />
          </div>
        );
      })}
      <div style={{position: 'absolute', left: LX + LW + 70, top: rungY(WIZZ_RANK) - 92, opacity: lo, transform: `scale(${ls})`, transformOrigin: 'left center'}}>
        <div style={{fontFamily: FONT.black, fontSize: 120, lineHeight: 1, color: C.cream}}>{ordinal(WIZZ_RANK)}</div>
        <div style={{fontFamily: FONT.black, fontSize: 56, lineHeight: 1.1, color: C.ink}}>of {RANKED.length}</div>
      </div>
    </>
  );
};

const S3: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < T.s3in - 1 || frame > T.wipe + WIPE + 2) return null;
  const enter = interpolate(frame, [T.s3in, T.s3in + 18], [H, 0], {...CL, easing: EASE.out});
  const magenta = frame >= T.flood + FLOOD_LEN ? 1 : 0;
  const kick = prog(frame, T.s3in + 10, T.s3in + 26, EASE.out) * (1 - prog(frame, T.flood, T.flood + 8, EASE.out));
  const Y11 = rungY(WIZZ_RANK);
  const cap = prog(frame, T.elev + 16, T.elev + 32, EASE.out);
  const keys = [
    {at: 0, x: GX, y: GY, s: 1},
    {at: T.elev, x: GX, y: GY, s: 1},
    {at: T.elev + 6, x: GX, y: GY + 40, s: 1}, // anticipation: a small dip before the lift
    {at: T.elev + 30, x: GX + 80, y: Y11, s: 1},
    {at: T.zoom, x: GX + 80, y: Y11, s: 1},
    {at: T.zoom + 26, x: GX + 20, y: (rungY(1) + rungY(13)) / 2, s: 0.6},
  ];
  return (
    <AbsoluteFill style={{transform: `translateY(${enter}px)`}}>
      <Bg color={C.ink}>
        <DotGrid dark opacity={0.5} />
      </Bg>
      {magenta ? (
        <Bg color={C.accent}>
          <DotGrid dark opacity={0.6} speed={-0.5} />
        </Bg>
      ) : null}
      <Camera keys={keys} worldW={W} worldH={3000}>
        <div style={{position: 'absolute', left: 120, top: GY - 540 + 84, fontFamily: FONT.head, fontWeight: 700, fontSize: 40, color: C.cream, opacity: 0.75 * kick}}>
          100 Wizz Air Economy reviews since mid-2021
        </div>
        <Grid />
        <Title89 />
        <Ladder />
      </Camera>
      <div style={{position: 'absolute', left: 1440, top: 84, width: 380, fontFamily: FONT.head, fontWeight: 700, fontSize: 40, lineHeight: 1.2, color: C.cream, opacity: cap, transform: `translateY(${(1 - cap) * 20}px)`}}>
        Share of satisfied passengers since mid-2021
      </div>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ scene 4: dumbbell chart
const DB_ROWS = [...AIRLINES.filter((a) => a.group !== 'focal').sort((a, b) => b.preMean - a.preMean), WIZZ];
const ROW0 = 214;
const ROW = 52;
const rowY = (i: number): number => (i < 12 ? ROW0 + i * ROW : ROW0 + 11 * ROW + 80);
const AX0 = 640;
const AXPX = 150;
const ax = (v: number): number => AX0 + v * AXPX;
const STAG = 4;

const S4: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const dGrid = useDrift(3, 'b3g');
  const dDots = useDrift(6, 'b3d');
  if (frame < T.wipe - 1) return null;
  const w = prog(frame, T.wipe, T.wipe + WIPE, EASE.inOut);
  const xT = -360 + w * (W + 720);
  const xB = xT - 360;
  const clip = w < 1 ? `polygon(0px 0px, ${xT}px 0px, ${xB}px ${H}px, 0px ${H}px)` : undefined;
  // 3D settle of the chart plane + parallax between layers
  const p = spring({frame: frame - T.wipe - 4, fps, config: {damping: 20, stiffness: 70, mass: 1}});
  const rot = (1 - p) * 22;
  const head = prog(frame, T.wipe + 8, T.wipe + 24, EASE.out);
  const lastAt = T.rows + 11 * STAG;
  const wAt = lastAt + 16;
  const labelAt = Math.max(cue(B, 18), wAt + 26);
  const label = prog(frame, labelAt, labelAt + 16, EASE.out);
  const band = prog(frame, wAt - 4, wAt + 14, EASE.out);
  const near = prog(frame, T.near, T.near + 24, EASE.inOut);
  const pulse = interpolate(frame, [T.near, T.near + 30], [0, 1], {...CL, easing: EASE.out});
  const wy = rowY(12);
  const axY = wy + 44;
  return (
    <AbsoluteFill style={{clipPath: clip}}>
      <Bg color={C.ink}>
        <DotGrid dark opacity={0.45} speed={0.2} />
        <Watermark text="BEFORE  AFTER" dark y={330} speed={0.6} />
      </Bg>
      {/* header (flat layer) */}
      <div style={{position: 'absolute', left: 120, top: 84, fontFamily: FONT.head, fontWeight: 700, fontSize: 40, color: C.cream, opacity: 0.8 * head, transform: `translateX(${(1 - head) * -30}px)`}}>
        Mean rating out of 10, before Covid and since mid-2021
      </div>
      <div style={{position: 'absolute', right: 120, top: 146, display: 'flex', alignItems: 'center', gap: 14, fontFamily: FONT.head, fontSize: 30, color: C.cream, opacity: 0.8 * head}}>
        <svg width={28} height={28}><circle cx={14} cy={14} r={10} fill={C.ink} stroke={C.cream} strokeWidth={4} /></svg>
        <span>before Covid</span>
        <span style={{width: 16}} />
        <svg width={28} height={28}><circle cx={14} cy={14} r={11} fill={C.cream} /></svg>
        <span>since mid-2021</span>
        <span style={{width: 24}} />
        <span style={{width: 20, height: 20, borderRadius: 10, background: C.blue}} />
        <span>low-cost</span>
        <span style={{width: 8}} />
        <span style={{width: 20, height: 20, borderRadius: 10, background: C.grey}} />
        <span>network</span>
      </div>
      <AbsoluteFill style={{perspective: 1800, perspectiveOrigin: '50% 100%'}}>
        <AbsoluteFill style={{transform: `rotateX(${rot}deg)`, transformOrigin: '50% 100%'}}>
          {/* grid layer (slowest) */}
          <AbsoluteFill style={{transform: `translate(${dGrid.x}px, ${(1 - p) * 30 + dGrid.y}px)`}}>
            <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
              {Array.from({length: 8}, (_, v) => (
                <line key={v} x1={ax(v)} y1={ROW0 - 30} x2={ax(v)} y2={axY - 14} stroke={C.cream} strokeOpacity={v === 0 ? 0.35 : 0.12} strokeWidth={2} />
              ))}
              <line x1={120} y1={rowY(11) + 40} x2={1800} y2={rowY(11) + 40} stroke={C.cream} strokeOpacity={0.3 * head} strokeWidth={2} strokeDasharray="6 10" />
            </svg>
            {Array.from({length: 8}, (_, v) => (
              <div key={v} style={{position: 'absolute', left: ax(v) - 30, width: 60, top: axY - 6, textAlign: 'center', fontFamily: FONT.head, fontWeight: 700, fontSize: 30, color: C.cream, opacity: 0.55 * head}}>
                {v}
              </div>
            ))}
          </AbsoluteFill>
          {/* Wizz Air spotlight band */}
          <div style={{position: 'absolute', left: 96, top: wy - 32, width: W - 192, height: 64, borderRadius: 8, background: C.accent, opacity: 0.22 * band, transform: `scaleX(${band})`, transformOrigin: 'left center'}} />
          {/* names layer (middle speed) */}
          <AbsoluteFill style={{transform: `translate(${dGrid.x * 1.5}px, ${(1 - p) * 50}px)`}}>
            {DB_ROWS.map((a, i) => {
              const isW = a.group === 'focal';
              const at = isW ? wAt : T.rows + i * STAG;
              const e = prog(frame, at - 4, at + 10, EASE.out);
              return (
                <div
                  key={a.airline}
                  style={{
                    position: 'absolute', left: 120, top: rowY(i) - ROW / 2, height: ROW, display: 'flex', alignItems: 'center',
                    fontFamily: isW ? FONT.black : FONT.head, fontWeight: 700, fontSize: isW ? 40 : 32, color: C.cream,
                    opacity: e * (isW ? 1 : 0.85 - 0.3 * near), transform: `translateX(${(1 - e) * -40}px)`,
                  }}
                >
                  {a.airline}
                </div>
              );
            })}
          </AbsoluteFill>
          {/* dots layer (fastest) */}
          <AbsoluteFill style={{transform: `translate(${dDots.x}px, ${(1 - p) * 80 + dDots.y * 0.5}px)`}}>
            <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
              {DB_ROWS.map((a, i) => {
                const isW = a.group === 'focal';
                const col = groupColor(a.group);
                const at = isW ? wAt : T.rows + i * STAG;
                const cy = rowY(i);
                const x1 = ax(a.preMean);
                const x2 = ax(a.postMean);
                const ring = interpolate(frame, [at, at + 5, at + 9], [0, 1.15, 1], {...CL, easing: EASE.out});
                const draw = prog(frame, at + 4, at + 18, EASE.inOut);
                const fill = interpolate(frame, [at + 16, at + 21, at + 25], [0, 1.15, 1], {...CL, easing: EASE.out});
                const o = isW ? 1 : 1 - 0.35 * near;
                const sw = isW ? 7 : 4;
                return (
                  <g key={a.airline} opacity={o}>
                    {draw > 0 ? <line x1={x1} y1={cy} x2={x1 + (x2 - x1) * draw} y2={cy} stroke={col} strokeWidth={sw} strokeLinecap="round" /> : null}
                    <circle cx={x1} cy={cy} r={(isW ? 14 : 11) * ring} fill={C.ink} stroke={col} strokeWidth={isW ? 5 : 4} />
                    <circle cx={x2} cy={cy} r={(isW ? 16 : 12) * fill} fill={col} />
                    {isW && pulse > 0 && pulse < 1 ? <circle cx={x1} cy={cy} r={14 + pulse * 50} fill="none" stroke={C.cream} strokeWidth={4} opacity={1 - pulse} /> : null}
                  </g>
                );
              })}
            </svg>
            <div
              style={{
                position: 'absolute', left: ax(WIZZ.preMean) + 40, top: wy - 32, height: 64, display: 'flex', alignItems: 'center',
                fontFamily: FONT.black, fontSize: 40, color: C.cream, opacity: label, transform: `translateX(${(1 - label) * 30}px)`, whiteSpace: 'pre',
              }}
            >
              {WIZZ.preMean.toFixed(1)} before,  <span style={{color: C.cream, background: C.accent, padding: '2px 14px', borderRadius: 6}}>{WIZZ.postMean.toFixed(1)} after</span>
            </div>
          </AbsoluteFill>
        </AbsoluteFill>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Cream edge stripe along the diagonal wipe into the dumbbell chart. */
const WipeEdge: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame < T.wipe || frame > T.wipe + WIPE) return null;
  const w = prog(frame, T.wipe, T.wipe + WIPE, EASE.inOut);
  const xT = -360 + w * (W + 720);
  const xB = xT - 360;
  return (
    <svg width={W} height={H} style={{position: 'absolute', left: 0, top: 0}}>
      <line x1={xT} y1={0} x2={xB} y2={H} stroke={C.cream} strokeWidth={16} />
      <line x1={xT + 34} y1={0} x2={xB + 34} y2={H} stroke={C.ink} strokeWidth={6} />
    </svg>
  );
};

// ------------------------------------------------------------------ block
export const Block3V2: React.FC = () => (
  <AbsoluteFill style={{fontFamily: FONT.head}}>
    <Bg color={C.ink}>
      <DotGrid dark opacity={0.5} />
    </Bg>
    <S1 />
    <IrisDisc />
    <S2 />
    <S3 />
    <S4 />
    <WipeEdge />
    <Grain opacity={0.06} />

    {/* sound */}
    <Sfx kind="whoosh" at={0} />
    <Sfx kind="thud" at={T.voice + 24} />
    <Sfx kind="whoosh" at={T.irisA} />
    <Sfx kind="thud" at={T.wizz} />
    <Sfx kind="flip" at={T.wizz + 2} />
    <Sfx kind="thud" at={T.lc} />
    <Sfx kind="flip" at={T.lc + 2} />
    <Sfx kind="pop" at={T.bracket} />
    <Sfx kind="whoosh" at={T.s2out + 4} />
    <Sfx kind="pop" at={T.fill + 2} />
    <Sfx kind="pop" at={T.fill + 12} />
    <Sfx kind="pop" at={T.fill + 22} />
    <Sfx kind="whoosh" at={T.flood} />
    <Sfx kind="thud" at={T.text89} />
    <Sfx kind="whoosh" at={T.elev + 4} />
    <Sfx kind="thud" at={T.lit} />
    <Sfx kind="whoosh" at={T.zoom} />
    <Sfx kind="whoosh" at={T.wipe} />
    <Sfx kind="pop" at={T.rows} />
    <Sfx kind="pop" at={T.rows + 12 * STAG + 16} />
    <Sfx kind="chime" at={Math.max(cue(B, 18), T.rows + 11 * STAG + 42)} />
  </AbsoluteFill>
);
