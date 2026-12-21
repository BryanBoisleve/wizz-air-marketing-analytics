// Shared building blocks. Scenes may add their own local components but must reuse these
// for entrances, counters and subtitles so the whole video moves the same way.
import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, EASE, FONT, SPRING, STAGGER} from './tokens';
import {sentenceWindows} from './timing';
import {SCRIPT} from './script';

type SpringKey = keyof typeof SPRING;

/** Spring progress 0 -> 1 starting at `delay` frames. */
export const useEnter = (delay = 0, preset: SpringKey = 'soft'): number => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: frame - delay, fps, config: SPRING[preset]});
};

/** Slide up + fade in. Use `index` to stagger siblings by STAGGER frames. */
export const Reveal: React.FC<{
  delay?: number;
  index?: number;
  dy?: number;
  preset?: SpringKey;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({delay = 0, index = 0, dy = 40, preset = 'soft', style, children}) => {
  const p = useEnter(delay + index * STAGGER, preset);
  return (
    <div style={{opacity: Math.min(1, p * 1.4), transform: `translateY(${(1 - p) * dy}px)`, ...style}}>{children}</div>
  );
};

/** Words that appear one after another (kinetic type). `keyColors` colours chosen words. */
export const WordReveal: React.FC<{
  text: string;
  delay?: number;
  every?: number; // frames between words
  size: number;
  font?: string;
  color?: string;
  accentWords?: string[];
  style?: React.CSSProperties;
}> = ({text, delay = 0, every = 5, size, font = FONT.black, color = C.ink, accentWords = [], style}) => {
  const words = text.split(' ');
  return (
    <div style={{fontFamily: font, fontSize: size, lineHeight: 1.08, color, display: 'flex', flexWrap: 'wrap', columnGap: size * 0.28, ...style}}>
      {words.map((w, i) => (
        <WordPiece key={i} delay={delay + i * every} color={accentWords.includes(w.replace(/[.,:;?!]/g, '')) ? C.accent : color}>
          {w}
        </WordPiece>
      ))}
    </div>
  );
};

const WordPiece: React.FC<{delay: number; color: string; children: React.ReactNode}> = ({delay, color, children}) => {
  const p = useEnter(delay, 'snappy');
  return (
    <span style={{display: 'inline-block', color, opacity: Math.min(1, p * 1.5), transform: `translateY(${(1 - p) * 28}px)`}}>
      {children}
    </span>
  );
};

/** Number that counts up with an ease-out curve. */
export const Counter: React.FC<{
  to: number;
  from?: number;
  start: number; // frame
  frames?: number;
  decimals?: number;
  thousands?: boolean;
  suffix?: string;
  prefix?: string;
  size: number;
  color?: string;
  font?: string;
}> = ({to, from = 0, start, frames = 40, decimals = 0, thousands = false, suffix = '', prefix = '', size, color = C.accent, font = FONT.black}) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [start, start + frames], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE.out});
  const v = from + (to - from) * t;
  const txt = thousands
    ? v.toLocaleString('en-US', {minimumFractionDigits: decimals, maximumFractionDigits: decimals})
    : v.toFixed(decimals);
  return <span style={{fontFamily: font, fontSize: size, color, fontVariantNumeric: 'tabular-nums'}}>{prefix}{txt}{suffix}</span>;
};

/** Horizontal bar that grows from 0 to `value` (0..1) of `width` px. */
export const GrowBar: React.FC<{
  value: number;
  width: number;
  height: number;
  start: number;
  frames?: number;
  color: string;
  track?: string;
}> = ({value, width, height, start, frames = 36, color, track = C.rule}) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [start, start + frames], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE.out});
  return (
    <div style={{width, height, background: track, borderRadius: height / 6, overflow: 'hidden'}}>
      <div style={{width: width * value * t, height, background: color}} />
    </div>
  );
};

/** Scene background: cream, optional faint progress line. */
export const Stage: React.FC<{children: React.ReactNode}> = ({children}) => (
  <AbsoluteFill style={{backgroundColor: C.cream, fontFamily: FONT.head, color: C.ink}}>{children}</AbsoluteFill>
);

/** Subtitles: sentences share the block's spoken time in proportion to their length. */
export const Subtitles: React.FC<{block: number}> = ({block}) => {
  const frame = useCurrentFrame();
  const sentences = SCRIPT[block];
  const windows = sentenceWindows(block, sentences.map((s) => s.length));
  let current = '';
  let from = 0;
  let to = 0;
  sentences.forEach((s, i) => {
    if (frame >= windows[i].from && frame < windows[i].to) {
      current = s;
      from = windows[i].from;
      to = windows[i].to;
    }
  });
  if (!current) return null;
  const fadeIn = interpolate(frame, [from, from + 6], [0, 1], {extrapolateRight: 'clamp'});
  const fadeOut = interpolate(frame, [to - 6, to], [1, 0], {extrapolateLeft: 'clamp'});
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 56, display: 'flex', justifyContent: 'center', opacity: Math.min(fadeIn, fadeOut)}}>
      <div style={{maxWidth: 1560, padding: '14px 32px', background: C.ink, color: C.cream, fontFamily: FONT.head, fontSize: 40, lineHeight: 1.25, textAlign: 'center', borderRadius: 6}}>
        {current}
      </div>
    </div>
  );
};
