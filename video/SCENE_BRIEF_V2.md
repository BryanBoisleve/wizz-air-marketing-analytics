# Scene brief V2: advanced motion design (shared by every V2 scene agent)

Same story, same script and same numbers as V1 (read `SCENE_BRIEF.md` for the contract, the allowed numbers and the verification loop; everything there still applies EXCEPT the points overridden below). The goal of V2 is a much more ambitious film: a visual language with a moving camera, full-screen colour scenes, shared-element transitions and layered depth. It must feel like a professional editorial motion graphics piece, not slides that animate in.

## What changes from V1

- **No subtitles any more.** The whole 1920x1080 canvas is free (no bottom band). Still keep a 80 px safe margin.
- **No end card and no names or addresses at the end.** Block 5 ends on its last idea and holds calmly.
- **Backgrounds are not always cream.** Alternate cream (`C.cream`), ink (`C.ink`, text in cream) and magenta (`C.accent`, text in cream or ink) scenes. Dark scenes get `DotGrid dark`. Magenta stays the Wizz Air colour inside charts; on a magenta background draw Wizz Air elements in cream.
- **Files:** you own `src/v2/Block{N}V2.tsx` (export `Block{N}V2: React.FC`) plus optional helpers in `src/v2/block{N}/`. Do not edit other files. The toolbox is `src/v2/shared.tsx`: `Bg`, `DotGrid`, `Grain`, `Watermark`, `useDrift`, `Camera`, `Flood` (wipeX, wipeY, iris, tiles, bars), `Punch`, `Letters`, `Sfx`, `prog`, plus `src/components.tsx` (`Reveal`, `WordReveal`, `Counter`, `GrowBar`, `useEnter`) and `src/tokens.ts`. The root already draws a full-screen transition between blocks, so a block must start and end on a calm, readable frame.
- **Sound effects are yours:** place them with `<Sfx kind="whoosh|flip|tick|pop|thud|chime" at={cue(N, estSec)} />` at transitions, key numbers and big reveals (whoosh on each scene change, thud on key numbers, pop on small elements, flip/tick for counters and boards). They are quiet by design; no voice is generated here.

## Craft requirements (every block must show at least 4 of the 5 families, with at least 3 different transition techniques)

1. **A travelling camera**: a large world with `Camera` keyframes that glide between "stations" (pan and zoom), instead of cutting between slides.
2. **Shared-element transitions**: an element of scene A becomes an element of scene B (a number grows into a bar, a dot becomes a bubble, a card expands into the full background of the next scene, a line becomes an axis).
3. **Full-screen colour scenes and wipes**: iris or diagonal wipes, tile or bar reveals (use `Flood` for cuts between scenes, or build your own with `clip-path` and masks), colour floods that change the whole background.
4. **Depth and 3D feel with CSS 3D**: `perspective` + `rotateX/rotateY` on boards and cards, parallax layers moving at different speeds, soft shadows, scale pops (`Punch`).
5. **Typographic motion**: per-letter masks (`Letters`), words that slam to the beat, outline-to-fill text, numbers that roll like odometers (digits sliding in columns) instead of plain counters, text that gets huge and becomes a background.

Motion polish: no linear motion; ease and springs only. Overshoot (a 3 to 6 % scale overshoot) on pops; anticipation (a small move backwards) before big moves; secondary motion (a subtle `useDrift` on large shapes); motion blur on very fast moves using `CameraMotionBlur` from `@remotion/motion-blur` (use it sparingly: it multiplies render cost). Use `@remotion/transitions` (`TransitionSeries` with `slide`, `wipe`, `flip`, `clockWipe`, `fade`) only if durations stay glued to `cue()`; prefer your own scene windows driven by `cue()`.

Keep each scene to one clear idea (one message per scene). A scene lasts 3 to 9 seconds in this faster film. At least one thing moves at every moment, but only ONE focal element at a time.

## Performance rules (render time matters)

- Under about 400 DOM nodes per frame; no huge blur filters, no more than one `CameraMotionBlur` active at a time; no per-frame canvas readbacks.
- Use `Grain` at most once per block and only at opacity 0.05 to 0.08.
- Images are not needed (no dashboard screenshot anywhere in this film).

## Verification (mandatory, stricter than V1)

From `video/`: `npx tsc --noEmit -p .`, then `npm run still -- Block{N}V2 out/v2b{N}-f{FRAME}.png --frame={FRAME}`. Check at least 10 frames: the middle of EVERY transition (this is where bugs hide: overlaps, wrong stacking order, elements outside the screen), the first frame, the last 20 frames, and each scene's settled state. Open and look at every PNG. Fix clipped or overlapping text, empty screens and low contrast (cream text on magenta must stay readable: use ink or bold large sizes). Two clean passes. Then reply with the 15-line report from `SCENE_BRIEF.md` (files, frames checked, anything not verified, any number not traceable) plus the list of techniques you used.
