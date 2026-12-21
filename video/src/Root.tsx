import React from 'react';
import {Audio, Composition, Sequence, staticFile} from 'remotion';
import {FPS, H, W} from './tokens';
import {blocks, blockFrames, blockStart, totalFrames} from './timing';
import {Stage, Subtitles} from './components';
import {Block1} from './scenes/Block1';
import {Block2} from './scenes/Block2';
import {Block3} from './scenes/Block3';
import {Block4} from './scenes/Block4';
import {Block5} from './scenes/Block5';

const SCENES: Record<number, React.FC> = {1: Block1, 2: Block2, 3: Block3, 4: Block4, 5: Block5};

/** One block = visuals + subtitles + its voice file (if generated). */
const BlockView: React.FC<{id: number}> = ({id}) => {
  const Scene = SCENES[id];
  const audio = blocks.find((b) => b.id === id)?.audio;
  return (
    <Stage>
      <Scene />
      <Subtitles block={id} />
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

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Full" component={Full} durationInFrames={totalFrames()} fps={FPS} width={W} height={H} />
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
  </>
);
