// Block 1 V2: PROBLEM. Night airport on ink.
// A "SUMMER 2022" slam grows into the background texture -> 3D departures board flips to CANCELLED
// -> the board folds edge-on into a line that rises (growth), a cream iris floods from the break
// point while the same line plunges in magenta (reputation) -> camera glides down to "3 questions"
// -> three full-screen cards (ink, magenta, cream) -> cascade away to a tilted wall of reviews.
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C} from '../tokens';
import {Bg, DotGrid, Grain, Sfx} from './shared';
import {F} from './block1/cues';
import {DepartureBoard, FLIP_FRAMES, FlipFlash, SummerType} from './block1/Board';
import {ChartWorld} from './block1/Chart';
import {QuestionCards} from './block1/Cards';
import {ReviewWall} from './block1/Reviews';

const Win: React.FC<{from: number; to: number; children: React.ReactNode}> = ({from, to, children}) => {
  const frame = useCurrentFrame();
  return frame >= from && frame < to ? <>{children}</> : null;
};

export const Block1V2: React.FC = () => (
  <AbsoluteFill>
    <Bg color={C.ink}>
      <DotGrid dark opacity={0.3} />
    </Bg>
    <Win from={0} to={F.edge + 1}>
      <SummerType />
    </Win>
    <Win from={F.boardIn} to={F.edge + 1}>
      <DepartureBoard />
    </Win>
    <Win from={F.edge - 2} to={F.revIn + 16}>
      <ChartWorld />
    </Win>
    <Win from={F.q[0]} to={F.revIn}>
      <QuestionCards />
    </Win>
    <Win from={F.revIn} to={F.end}>
      <ReviewWall />
    </Win>
    {/* cards stay on top of the wall while they fly away */}
    <Win from={F.revIn} to={F.fly + 40}>
      <QuestionCards />
    </Win>
    <FlipFlash />
    <Grain opacity={0.06} />

    <Sfx kind="thud" at={F.slam} />
    <Sfx kind="whoosh" at={F.zoom - 4} />
    {FLIP_FRAMES.map((f, i) => (
      <Sfx key={i} kind="flip" at={f} />
    ))}
    <Sfx kind="pop" at={F.queue} />
    <Sfx kind="whoosh" at={F.collapse} />
    <Sfx kind="thud" at={F.brk} />
    <Sfx kind="whoosh" at={F.panFrom} />
    <Sfx kind="thud" at={F.three} />
    {F.q.map((f, i) => (
      <Sfx key={`q${i}`} kind="pop" at={f} />
    ))}
    <Sfx kind="whoosh" at={F.fly} />
    <Sfx kind="chime" at={F.caption + 6} />
  </AbsoluteFill>
);
