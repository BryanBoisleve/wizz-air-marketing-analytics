// Scene A (ink): "REPAIR FIRST," slams in, "PROMISE SECOND." slides from the right with motion blur,
// a magenta marker stroke underlines it, then the camera dives into the stroke until magenta is the whole screen.
import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {CameraMotionBlur} from '@remotion/motion-blur';
import {C, EASE, FONT, W} from '../../tokens';
import {Bg, CL, DotGrid, Letters, prog} from '../shared';
import {T} from './t';

const REPAIR_TOP = 286;
const REPAIR_SIZE = 216;
const PROMISE_TOP = 532;
const PROMISE_SIZE = 166;
const SLAB = {left: 120, width: W - 240, top: 728, height: 40};
const ZOOM_MAX = 48;

const PromiseLine: React.FC = () => {
  const frame = useCurrentFrame();
  const p = prog(frame, T.promise, T.promise + 13, Easing.out(Easing.exp));
  const x = (1 - p) * 1500;
  return (
    <AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          left: 120,
          top: PROMISE_TOP,
          fontFamily: FONT.black,
          fontSize: PROMISE_SIZE,
          lineHeight: 1,
          color: C.cream, // cream on ink; the magenta stroke below carries the brand colour
          whiteSpace: 'nowrap',
          transform: `translateX(${x}px) skewX(${-(1 - p) * 14}deg)`,
          opacity: frame < T.promise ? 0 : 1,
        }}
      >
        PROMISE SECOND.
      </div>
    </AbsoluteFill>
  );
};

export const SceneSlam: React.FC = () => {
  const frame = useCurrentFrame();
  // slam: oversized then hits its place with a small overshoot, screen shakes for a few frames
  const t = frame - T.repair;
  const slamS = t < 0 ? 2.6 : interpolate(t, [0, 5, 11], [2.6, 0.95, 1], {...CL, easing: EASE.out});
  const slamO = interpolate(t, [0, 3], [0, 1], CL);
  const shake = t >= 4 && t < 16 ? Math.sin(t * 2.4) * (16 - t) * 1.1 : 0;
  // marker stroke under "promise second"
  const slab = prog(frame, T.promise + 10, T.promise + 20, EASE.out);
  // the dive: small anticipation, then exponential zoom into the stroke
  const zoom = interpolate(frame, [T.zoom, T.zoom + 5, T.s2], [1, 0.965, ZOOM_MAX], {...CL, easing: Easing.in(Easing.cubic)});
  const ox = SLAB.left + SLAB.width / 2;
  const oy = SLAB.top + SLAB.height / 2;
  const blurOn = frame >= T.promise - 1 && frame <= T.promise + 14;
  const ask = prog(frame, T.repair - 6, T.repair + 4, EASE.inOut);
  return (
    <AbsoluteFill>
      <Bg color={C.ink}>
        <DotGrid dark opacity={0.5} />
      </Bg>
      <AbsoluteFill style={{transform: `translate(${shake}px, ${shake * 0.4}px) scale(${zoom})`, transformOrigin: `${ox}px ${oy}px`}}>
        <div style={{position: 'absolute', left: 120, top: 160, opacity: 1 - ask * 0.55}}>
          <Letters text="SO WHAT SHOULD WIZZ AIR DO?" at={T.ask} size={52} color={C.cream} font={FONT.mono} every={1.2} style={{fontWeight: 700, letterSpacing: 4}} />
        </div>
        <div
          style={{
            position: 'absolute',
            left: 120,
            top: REPAIR_TOP,
            fontFamily: FONT.black,
            fontSize: REPAIR_SIZE,
            lineHeight: 1,
            color: C.cream,
            whiteSpace: 'nowrap',
            opacity: slamO,
            transform: `scale(${slamS})`,
            transformOrigin: '40% 50%',
          }}
        >
          REPAIR FIRST,
        </div>
        {blurOn ? (
          <CameraMotionBlur shutterAngle={200} samples={8}>
            <PromiseLine />
          </CameraMotionBlur>
        ) : (
          <PromiseLine />
        )}
        <div
          style={{
            position: 'absolute',
            left: SLAB.left,
            top: SLAB.top,
            width: SLAB.width,
            height: SLAB.height,
            background: C.accent,
            transform: `scaleX(${slab})`,
            transformOrigin: 'left center',
            borderRadius: 4,
          }}
        />
      </AbsoluteFill>
      {/* guarantees a pure magenta frame at the hand-off to the first repair bar */}
      <AbsoluteFill style={{background: C.accent, opacity: prog(frame, T.s2 - 3, T.s2, EASE.inOut)}} />
    </AbsoluteFill>
  );
};
