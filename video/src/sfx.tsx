// Sound effects, placed in "estimated seconds into the spoken block" like the visual cues,
// so they stay glued to the voice (see timing.ts). Volumes are kept far below the voice.
import React from 'react';
import {Audio, Sequence, staticFile} from 'remotion';
import {FPS} from './tokens';
import {blockFrames, cue} from './timing';

type Kind = 'whoosh' | 'flip' | 'tick' | 'pop' | 'thud' | 'chime';

const VOL: Record<Kind, number> = {whoosh: 0.32, flip: 0.38, tick: 0.26, pop: 0.32, thud: 0.42, chime: 0.36};
const LEN_SEC: Record<Kind, number> = {whoosh: 2, flip: 0.5, tick: 0.5, pop: 0.5, thud: 1, chime: 2};

type Cue = [Kind, number];

const PLAN: Record<number, Cue[]> = {
  1: [
    ['thud', 0.15], ['whoosh', 1.2],
    ['flip', 2.4], ['flip', 2.9], ['flip', 3.4], ['flip', 3.9],
    ['whoosh', 5.5], ['thud', 9.2],
    ['whoosh', 11.0], ['pop', 14.2], ['pop', 16.9], ['pop', 19.8],
    ['whoosh', 22.0],
  ],
  2: [
    ['tick', 2.9], ['tick', 4.4], ['tick', 6.8],
    ['whoosh', 9.5], ['pop', 10.5], ['pop', 11.3], ['pop', 12.1], ['pop', 13.0], ['pop', 14.9],
    ['whoosh', 20.0], ['whoosh', 23.5],
    ['pop', 24.7], ['pop', 25.9], ['pop', 30.0], ['thud', 34.3],
  ],
  3: [
    ['whoosh', 1.5], ['thud', 3.8], ['thud', 5.6],
    ['whoosh', 8.0], ['pop', 9.0], ['pop', 9.6], ['thud', 8.4], ['thud', 12.1],
    ['whoosh', 14.5],
  ],
  4: [
    ['whoosh', 0.9], ['pop', 1.6], ['pop', 2.0], ['pop', 2.4], ['pop', 2.8], ['pop', 3.2], ['thud', 4.0],
    ['whoosh', 4.6], ['tick', 5.0], ['thud', 5.4], ['thud', 8.3],
    ['whoosh', 12.9], ['whoosh', 19.3],
    ['pop', 21.4], ['pop', 21.9], ['pop', 22.4], ['pop', 22.9], ['pop', 23.4], ['pop', 23.9],
  ],
  5: [
    ['thud', 0.3], ['whoosh', 4.0], ['pop', 4.4], ['pop', 7.9], ['pop', 9.3],
    ['whoosh', 13.0], ['whoosh', 19.0], ['pop', 22.0], ['pop', 23.7], ['pop', 25.7],
  ],
};

export const SfxLayer: React.FC<{block: number}> = ({block}) => {
  const items: {kind: Kind; from: number}[] = (PLAN[block] ?? []).map(([kind, est]) => ({kind, from: Math.max(0, cue(block, est))}));
  if (block === 5) {
    // soft closing chime when the last line settles (the end card is switched off)
    items.push({kind: 'chime', from: Math.max(0, cue(5, 29.5))});
  }
  return (
    <>
      {items.map((it, i) => (
        <Sequence key={i} from={it.from} durationInFrames={Math.round(LEN_SEC[it.kind] * FPS)} layout="none">
          <Audio src={staticFile(`sfx/${it.kind}.mp3`)} volume={VOL[it.kind]} />
        </Sequence>
      ))}
    </>
  );
};
