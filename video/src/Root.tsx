import React from 'react';
import {Audio, Composition, Sequence, staticFile} from 'remotion';
import {C, FPS, H, W} from './tokens';
import {blocks, blockFrames, blockStart, totalFrames} from './timing';
import {Stage} from './components';
import {SfxLayer} from './sfx';
import {Block1} from './scenes/Block1';
import {Block2} from './scenes/Block2';
import {Block3} from './scenes/Block3';
import {Block4} from './scenes/Block4';
import {Block5} from './scenes/Block5';
import {Block1V2} from './v2/Block1V2';
import {Block2V2} from './v2/Block2V2';
import {Block3V2} from './v2/Block3V2';
import {Block4V2} from './v2/Block4V2';
import {Block5V2} from './v2/Block5V2';
import {Flood, FloodStyle} from './v2/shared';

const SCENES: Record<number, React.FC> = {1: Block1, 2: Block2, 3: Block3, 4: Block4, 5: Block5};
const SCENES_V2: Record<number, React.FC> = {1: Block1V2, 2: Block2V2, 3: Block3V2, 4: Block4V2, 5: Block5V2};

/** One block = visuals + its voice file (if generated) + sound effects. */
const BlockView: React.FC<{id: number}> = ({id}) => {
  const Scene = SCENES[id];
  const audio = blocks.find((b) => b.id === id)?.audio;
  return (
    <Stage>
      <Scene />
      <SfxLayer block={id} />
      {audio ? <Audio src={staticFile(`audio/${audio}`)} startFrom={0} /> : null}
    </Stage>
  );
};

/** V2: scenes paint their own backgrounds and place their own sound effects. */
const BlockViewV2: React.FC<{id: number}> = ({id}) => {
  const Scene = SCENES_V2[id];
  const audio = blocks.find((b) => b.id === id)?.audio;
  return (
    <Stage>
      <Scene />
      {audio ? <Audio src={staticFile(`audio/${audio}`)} startFrom={0} /> : null}
    </Stage>
  );
};

const Full: React.FC = () => (
  <>
    {blocks.map((b) => (
      <Sequence key={b.id} from={blockStart(b.id)} durationInFrames={blockFrames(b.id)}>
        <BlockView id={b.id} />
      </Sequence>
    ))}
  </>
);

// Full-screen transitions between the five blocks (V2 only).
// One colour per transition. Block ends: B1 ink, B2 ink, B3 ink, B4 ink. Block starts: B2 cream, B3 ink, B4 cream, B5 ink.
// ink -> cream: a single cream wipe or iris. ink -> ink: a short dip to ink (the scenes carry the effect).
const BLOCK_FLOODS: {style: FloodStyle; color: string; accent: string}[] = [
  {style: 'wipeX', color: C.cream, accent: C.cream}, // B1 -> B2
  {style: 'fade', color: C.ink, accent: C.ink}, // B2 -> B3
  {style: 'iris', color: C.cream, accent: C.cream}, // B3 -> B4
  {style: 'fade', color: C.ink, accent: C.ink}, // B4 -> B5
];
const HALF = 16;

const FullV2: React.FC = () => (
  <>
    {blocks.map((b) => (
      <Sequence key={b.id} from={blockStart(b.id)} durationInFrames={blockFrames(b.id)}>
        <BlockViewV2 id={b.id} />
      </Sequence>
    ))}
    {BLOCK_FLOODS.map((f, i) => (
      <Sequence key={`flood${i}`} from={blockStart(i + 2) - HALF} durationInFrames={HALF * 2}>
        <Flood style={f.style} color={f.color} accent={f.accent} half={HALF} />
      </Sequence>
    ))}
  </>
);

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Full" component={Full} durationInFrames={totalFrames()} fps={FPS} width={W} height={H} />
    <Composition id="FullV2" component={FullV2} durationInFrames={totalFrames()} fps={FPS} width={W} height={H} />
    {blocks.map((b) => (
      <Composition
        key={b.id}
        id={`Block${b.id}`}
        component={() => <BlockView id={b.id} />}
        durationInFrames={blockFrames(b.id)}
        fps={FPS}
        width={W}
        height={H}
      />
    ))}
    {blocks.map((b) => (
      <Composition
        key={`v2-${b.id}`}
        id={`Block${b.id}V2`}
        component={() => <BlockViewV2 id={b.id} />}
        durationInFrames={blockFrames(b.id)}
        fps={FPS}
        width={W}
        height={H}
      />
    ))}
  </>
);
