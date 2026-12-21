// Block 5 V2 timing: every frame comes from cue(5, estimated seconds into the spoken text).
// Real times (seconds into the speech) after the dense anchors of timing.json are noted on each line.
import {blockFrames, cue} from '../../timing';

export const B = 5;

export const T = {
  ask: cue(B, 0.1), // 0.1 s "So what should Wizz Air do?"
  repair: cue(B, 2.2), // 2.24 s "Repair first,"
  promise: cue(B, 2.9), // 3.44 s "promise second."
  zoom: cue(B, 3.62), // 4.15 s the type dives into its magenta stroke (after "second" is heard)
  s2: cue(B, 4), // 4.68 s screen is fully magenta: becomes repair bar 1
  bar1: cue(B, 4.4), // 7.6 s "cancellations" (7.8 s)
  bar2: cue(B, 7.9), // 12.5 s "delays" (12.6 s); the camera starts rising on "Then," (11.4 s)
  bar3: cue(B, 9.3), // 15.8 s "baggage" (15.8 s); the camera starts rising on "And finally" (14.5 s)
  overview: cue(B, 10.25), // 17.0 s camera pulls back on the three repairs (end of "before purchase")
  s3: cue(B, 13), // 18.64 s "Once these are fixed": magenta iris from bar 1
  panel: cue(B, 14.6), // 20.0 s panel lands, the caret waits for the statement
  type: cue(B, 15.45), // 21.6 s "the low-cost airline" (21.8 s)
  word: cue(B, 17.4), // 23.1 s "keeps its word" (23.1 s)
  s4: cue(B, 20.0), // 25.3 s just after "To check that it works" (24.6 s): doors close, ink / cream split; the typed statement holds about 1 s before
  kpi1: cue(B, 22.0), // 29.1 s "the mean rating" (29.1 s)
  kpi2: cue(B, 23.85), // 30.6 s "the share of dissatisfied" (30.9 s)
  kpi3: cue(B, 25.7), // 33.36 s "reviews about cancellations and refunds" (33.4 s)
  s5: cue(B, 29), // 36.32 s "Of course": everything calms
  line: cue(B, 29.6), // 37.5 s "these are signals from self-selected reviews, not proof"
  arrow: cue(B, 32.2), // 40.92 s "they all point in the same direction" (40.9 s)
  end: blockFrames(B),
};

/** The caveat enters once the ink door has filled the screen (never before its scene is mounted). */
export const LINE_IN = Math.max(T.line, T.s5 + 28);
