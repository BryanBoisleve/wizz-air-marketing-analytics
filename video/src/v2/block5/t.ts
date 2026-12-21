// Block 5 V2 timing: every frame comes from cue(5, estimated seconds into the spoken text).
import {blockFrames, cue} from '../../timing';

export const B = 5;

export const T = {
  ask: cue(B, 0.1), // "So what should Wizz Air do?"
  repair: cue(B, 2.2), // "Repair first,"
  promise: cue(B, 2.9), // "promise second."
  zoom: cue(B, 3.45), // the type dives into its magenta stroke
  s2: cue(B, 4), // screen is fully magenta: becomes repair bar 1
  bar1: cue(B, 4.4), // "cancellations"
  bar2: cue(B, 7.9), // "delays"
  bar3: cue(B, 9.3), // "baggage fees"
  overview: cue(B, 11.2), // camera pulls back on the three repairs
  s3: cue(B, 13), // flood to magenta (iris from bar 1)
  panel: cue(B, 14.6), // panel lands just before the statement is typed
  type: cue(B, 15.5), // "the low-cost airline"
  word: cue(B, 17.4), // "keeps its word"
  chips: cue(B, 17.7),
  s4: cue(B, 19.6), // doors close: ink / cream split screen
  kpi1: cue(B, 22.0), // "the mean rating"
  kpi2: cue(B, 23.7), // "the share of dissatisfied"
  kpi3: cue(B, 25.7), // "reviews about cancellations and refunds"
  s5: cue(B, 29), // everything calms
  line: cue(B, 29.6), // "signals from self-selected reviews, not proof"
  arrow: cue(B, 32.2), // "they point in one direction"
  end: blockFrames(B),
};

/** The caveat enters once the ink door has filled the screen (never before its scene is mounted). */
export const LINE_IN = Math.max(T.line, T.s5 + 28);

