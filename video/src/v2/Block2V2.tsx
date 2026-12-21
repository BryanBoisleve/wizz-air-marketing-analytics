// Block 2 V2: ANALYTICS. One continuous cream world and a travelling camera.
// Station 1: three odometers in depth, the camera pushes through "13 airlines" into 18,059 reviews,
//   whose bar shrinks into the 14,223 Economy bar (78.8 %).
// Station 2: the 13 airlines as a constellation; Volotea swaps places with the dashed Eurowings ring.
// Station 3: timeline 2009 to 2023, a playhead sweeps to July 2021, the window opens, the camera dives into it.
// Station 4: the magenta window gives way to an ink iris; three method cards fly into a row on "three methods",
//   then each takes the full screen for its whole phrase, with a calm collapse / rest / expand hand-off. The 13 constellation dots (shared elements) park as a HUD row,
//   then fly into card A and become its positioning map (real PCA scores).
import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame} from 'remotion';
import {C, EASE, FONT, FPS, H, SPRING, W} from '../tokens';
import {Bg, Camera, DotGrid, Sfx, prog} from './shared';
import {
  AIRLINES, BADGE_R, BADGE_Y, CAM, FLIGHT, GROUP_COLOR, SC_R, SWITCH, T, badgePos, cardToScreen, collapseStart,
  expandOf, flightStart, geomOf, popAt, project, scatterLocal, worldOf,
} from './block2/cues';
import {Station1, Station2, Station3} from './block2/World';
import {Methods} from './block2/Methods';

const Win: React.FC<{from: number; to: number; children: React.ReactNode}> = ({from, to, children}) => {
  const frame = useCurrentFrame();
  return frame >= from && frame < to ? <>{children}</> : null;
};

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** The 13 airline dots, drawn in screen space so they can leave the world and travel between stations. */
const SharedDots: React.FC = () => {
  const frame = useCurrentFrame();
  if (frame >= SWITCH) return null;
  const gA = geomOf(0, expandOf(0, frame));
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {AIRLINES.map((a, j) => {
        const p = spring({frame: frame - popAt(a), fps: FPS, config: SPRING.pop});
        if (p <= 0.001) return null;
        const baseR = a.g === 'focal' ? 56 : 38;
        const w = worldOf(a, frame);
        const pr = project(frame, w.x, w.y);
        const inWorld = {x: pr.x, y: pr.y, r: baseR * pr.s * p};
        const c0 = collapseStart(j);
        const tc = prog(frame, c0, c0 + 22, EASE.inOut);
        const bp = badgePos(j);
        let x = lerp(inWorld.x, bp.x, tc);
        let y = lerp(inWorld.y, bp.y, tc) - Math.sin(Math.PI * tc) * 80;
        let r = lerp(inWorld.r, BADGE_R, tc);
        const f0 = flightStart(j);
        const tf = prog(frame, f0, f0 + FLIGHT, EASE.inOut);
        if (tf > 0) {
          const loc = scatterLocal(a);
          const target = cardToScreen(gA, loc.x, loc.y);
          x = lerp(bp.x, target.x, tf);
          y = lerp(bp.y, target.y, tf) - Math.sin(Math.PI * tf) * 140;
          r = lerp(BADGE_R, (a.g === 'focal' ? SC_R + 4 : SC_R) * gA.k, tf);
        }
        return (
          <div
            key={a.name}
            style={{position: 'absolute', left: x - r, top: y - r, width: 2 * r, height: 2 * r, borderRadius: '50%', background: GROUP_COLOR[a.g], zIndex: a.g === 'focal' ? 2 : 1, boxShadow: a.g === 'focal' && frame >= T.dive0 && frame < T.iris1 + 4 ? `0 0 0 3px ${C.cream}` : undefined}}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** "13 airlines" next to the HUD row. Drawn twice: ink on the cream world, cream inside the ink iris
 *  (the iris clip covers the ink copy), so the text always contrasts with what is behind it. */
const BadgeLabel: React.FC<{dark?: boolean}> = ({dark}) => {
  const frame = useCurrentFrame();
  // the ink copy leaves before the magenta window fills the screen (never ink text on magenta)
  const leave = dark ? 0 : prog(frame, T.dive0 - 2, T.dive0 + 6, EASE.out);
  const o = prog(frame, collapseStart(12) + 10, collapseStart(12) + 24, EASE.out) * (1 - prog(frame, T.up[0], T.up[0] + 8, EASE.out)) * (1 - leave);
  if (o <= 0.001) return null;
  return (
    <div style={{position: 'absolute', right: W - badgePos(0).x + 30, top: BADGE_Y - 22, fontFamily: FONT.mono, fontWeight: 700, fontSize: 36, color: dark ? C.cream : C.ink, opacity: o, whiteSpace: 'nowrap'}}>
      13 airlines
    </div>
  );
};

/** Ink flood: a circle that opens from the centre of the magenta window. */
const InkIris: React.FC = () => {
  const frame = useCurrentFrame();
  const r = prog(frame, T.iris0, T.iris1, EASE.inOut) * Math.hypot(W, H) * 0.55;
  return (
    <AbsoluteFill style={{clipPath: `circle(${r.toFixed(1)}px at 50% 50%)`, background: C.ink}}>
      <DotGrid dark opacity={0.3} />
      <BadgeLabel dark />
      <Methods />
    </AbsoluteFill>
  );
};

export const Block2V2: React.FC = () => (
  <AbsoluteFill>
    <Win from={0} to={T.iris1 + 1}>
      <Bg color={C.cream}>
        <DotGrid opacity={0.4} />
        <Camera keys={CAM}>
          <Win from={0} to={T.pan2c + 4}>
            <Station1 />
          </Win>
          <Win from={T.wizz - 10} to={T.pan3c + 4}>
            <Station2 />
          </Win>
          <Win from={T.pan3a} to={T.iris1 + 1}>
            <Station3 />
          </Win>
        </Camera>
      </Bg>
    </Win>
    <BadgeLabel />
    <Win from={T.iris0} to={100000}>
      <InkIris />
    </Win>
    <SharedDots />

    {/* sound */}
    <Sfx kind="tick" at={T.n13} />
    <Sfx kind="whoosh" at={T.push0 - 4} />
    <Sfx kind="tick" at={T.n18} />
    <Sfx kind="tick" at={T.n14} />
    <Sfx kind="whoosh" at={T.pan2a} />
    <Sfx kind="pop" at={T.wizz + 4} />
    <Sfx kind="pop" at={T.lowcost} />
    <Sfx kind="pop" at={T.network} />
    <Sfx kind="pop" at={T.volotea} />
    <Sfx kind="whoosh" at={T.pan3a - 4} />
    <Sfx kind="whoosh" at={T.dive0 - 4} />
    <Sfx kind="flip" at={T.up[0]} />
    <Sfx kind="pop" at={T.up[0] + 26} />
    <Sfx kind="whoosh" at={T.down[0]} />
    <Sfx kind="pop" at={T.title[1]} />
    <Sfx kind="flip" at={T.up[1]} />
    <Sfx kind="whoosh" at={T.down[1]} />
    <Sfx kind="pop" at={T.title[2]} />
    <Sfx kind="flip" at={T.up[2]} />
    <Sfx kind="tick" at={T.fill} />
    <Sfx kind="thud" at={T.n84} />
  </AbsoluteFill>
);
