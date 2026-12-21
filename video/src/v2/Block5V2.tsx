// Block 5 V2: implications (speaker: Julien). The finale: kinetic typography takes the whole screen.
// A (ink)     REPAIR FIRST, / PROMISE SECOND. slam + motion-blurred slide, then the camera dives into the magenta stroke
// B (cream)   the magenta screen collapses into repair bar 1; bars 2 and 3 wipe in while the camera rises; pull back
// C (magenta) iris flood from bar 1's numeral; the positioning is typed in a tilted cream panel; marker sweep; chips orbit
// D (split)   ink and cream doors close; three KPI tiles swing in with a 3D tilt, glyph rollers and self-drawing sparklines
// E (ink)     the ink door widens to the full screen; the caveat fades up and holds; one arrow, one direction
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C, EASE, H, W} from '../tokens';
import {Grain, Sfx, prog} from './shared';
import {LINE_IN, T} from './block5/t';
import {SceneSlam} from './block5/SceneSlam';
import {NUM_WORLD, SceneRepairs, overviewScreen} from './block5/SceneRepairs';
import {ScenePosition} from './block5/ScenePosition';
import {SceneKpis} from './block5/SceneKpis';
import {SceneCalm} from './block5/SceneCalm';

const Window: React.FC<{from: number; to: number; children: React.ReactNode}> = ({from, to, children}) => {
  const frame = useCurrentFrame();
  if (frame < from || frame >= to) return null;
  return <>{children}</>;
};

const IRIS_IN = 16;

/** Magenta iris that grows from the numeral of repair bar 1 and becomes the background of the next scene. */
const IrisFlood: React.FC = () => {
  const frame = useCurrentFrame();
  const c = overviewScreen(NUM_WORLD.x, NUM_WORLD.y);
  const rMax = Math.hypot(Math.max(c.x, W - c.x), Math.max(c.y, H - c.y)) * 1.02;
  const r = prog(frame, T.s3 - IRIS_IN, T.s3, EASE.inOut) * rMax;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <svg width={W} height={H}>
        <circle cx={c.x} cy={c.y} r={r + 22} fill={C.ink} />
        <circle cx={c.x} cy={c.y} r={r} fill={C.accent} />
      </svg>
    </AbsoluteFill>
  );
};

export const Block5V2: React.FC = () => {
  return (
    <AbsoluteFill style={{backgroundColor: C.ink}}>
      <Window from={0} to={T.s2 + 1}>
        <SceneSlam />
      </Window>
      <Window from={T.s2} to={T.s3 + 2}>
        <SceneRepairs />
      </Window>
      <Window from={T.s3 - IRIS_IN} to={T.s3 + 2}>
        <IrisFlood />
      </Window>
      <Window from={T.s3} to={T.s4 + 1}>
        <ScenePosition />
      </Window>
      <Window from={T.s4 - 16} to={T.s5 + 30}>
        <SceneKpis />
      </Window>
      <Window from={T.s5 + 26} to={T.end}>
        <SceneCalm />
      </Window>
      <Grain opacity={0.06} />

      {/* sound */}
      <Sfx kind="thud" at={T.repair} />
      <Sfx kind="whoosh" at={T.promise - 2} />
      <Sfx kind="whoosh" at={T.zoom + 4} />
      <Sfx kind="thud" at={T.s2} />
      <Sfx kind="flip" at={T.bar1 + 22} />
      <Sfx kind="whoosh" at={T.bar2 - 6} />
      <Sfx kind="whoosh" at={T.bar3 - 6} />
      <Sfx kind="whoosh" at={T.overview} />
      <Sfx kind="whoosh" at={T.s3 - IRIS_IN} />
      <Sfx kind="whoosh" at={T.panel} />
      <Sfx kind="whoosh" at={T.word - 2} />
      <Sfx kind="pop" at={T.chips} />
      <Sfx kind="pop" at={T.chips + 7} />
      <Sfx kind="pop" at={T.chips + 14} />
      <Sfx kind="whoosh" at={T.s4 - 14} />
      <Sfx kind="tick" at={T.kpi1 + 10} />
      <Sfx kind="tick" at={T.kpi2 + 10} />
      <Sfx kind="tick" at={T.kpi3 + 10} />
      <Sfx kind="whoosh" at={T.s5} />
      <Sfx kind="chime" at={LINE_IN + 34} />
    </AbsoluteFill>
  );
};
