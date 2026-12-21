# Scene brief (shared by every scene agent)

Project: 3-minute motion design video about the Wizz Air marketing analytics case (Marketing Analytics, ESSEC x CentraleSupelec, group P). Audience: a marketing professor and classmates. Tone: sober, precise, confident. Language of all on-screen text: English. No faces, no photos of people, no real airline logos or livery.

## Contract

- Remotion 4, React 19, TypeScript. Format 1920x1080, 30 fps.
- You own exactly one file: `src/scenes/Block{N}.tsx` (plus optional helper files under `src/scenes/block{N}/`). Do not edit any other file. Exception: you may add image files you need under `public/img/` (existing files are already there: `dashboard_marche.jpg`, `dashboard_topics.jpg`, `importance_performance.png`, `pre_post_change.png`, `subratings_wizz_vs_groups.png`, `topic_gaps_wizz.png`, `wizz_quarterly_rating.png`).
- Export `export const Block{N}: React.FC`. The root already wraps it with the cream background, subtitles and audio. Do not draw subtitles or a background colour yourself.
- The block duration comes from `blockFrames(N)` in `src/timing.ts`. Never hard-code seconds. Express every cue as "estimated seconds into the spoken text" with `cue(N, estSec)` (returns a frame). The script text and its estimated timing are in `src/script.ts` and `docs/VIDEO_SCRIPT.md`. The voice speaks at about 2.3 words per second after 0.2 s.
- Use `src/tokens.ts` for colours, fonts, sizes, spring presets and easing. No colour or font in hard-coded form. Reuse `src/components.tsx` (`Reveal`, `WordReveal`, `Counter`, `GrowBar`, `useEnter`). Extra helpers go in your own folder.
- Keep the bottom 200 px free (subtitles live there). Main text at least 64 px, secondary at least 40 px. Left/right margins `MARGIN_X`.
- Magenta (`C.accent`) always means Wizz Air; blue (`C.blue`) competing low-cost airlines; grey (`C.grey`) network carriers. Same meaning everywhere.

## Motion rules

- Never linear. Use `spring` with the presets in tokens (`SPRING.soft`, `snappy`, `pop`) or `EASE.*`.
- One main element moves at a time. Stagger siblings by `STAGGER` frames. Text that matters appears when it is spoken (use `cue`).
- A scene lasts 6 to 12 seconds; one idea per scene; one main motion every 2 to 3 seconds; at least 0.5 s of calm at the end of the block.
- Within a block, transitions between scenes are quick (about 12 frames): outgoing elements move out or fade while the next enter. No hard cuts, no flashy effects, no rotating 3D.
- Charts build up step by step (bars grow, bubbles scale in), they never appear fully formed.

## Verify before you hand over (mandatory)

1. Type check: `npx tsc --noEmit -p .` from `video/`. Fix every error.
2. Render stills (from `video/`): `npm run still -- Block{N} out/block{N}-f{FRAME}.png --frame={FRAME}`. Choose at least 6 frames spread across the block (including the last 20 frames). Open each PNG and look at it. Fix any clipped, overlapping or off-screen text, wrong colours, empty screens or unreadable small text. Render again.
3. Only hand over after two clean passes. Delete nothing in `out/`.

## Report (max 15 lines)

Files written, the frames you checked, anything you could not verify, any number on screen that you could not trace to a source.

## Numbers allowed on screen (verified in the deck and `docs/VIDEO_SCRIPT.md`)

- 13 airlines: 1 Wizz Air, 6 competing low-cost, 6 network carriers. Eurowings missing from the replica site, replaced by Volotea.
- 18,059 clean reviews; 14,223 Economy reviews; 244 Wizz Air Economy reviews since July 2021 (1,178 in total); reviews span 2009 to 2023 (crawled March 2023).
- Wizz Air mean rating since mid-2021: 1.9 out of 10 (3.5 before Covid); competing low-cost airlines 3.5. 89 % of Wizz Air reviews dissatisfied (rating 4 or less). Rank 11th of 13 on share of satisfied passengers.
- Topic model: 10 topics. "Cancellations, refunds and customer service": 31.1 % of Wizz Air review content after Covid, 14.6 % before; 22 % at competitors (about +9 points); mean rating 1.1 when refunds are cited. Strikes and weather: about 1 % of Wizz Air reviews. Cancellation mentions: 26 % of Wizz Air reviews, 13 % at low-cost competitors.
- RoBERTa sentiment agrees with the rating 84 % of the time (VADER 78 %).
- Dashboard: live at bryan-boisleve.shinyapps.io/wizz-air-review-monitor ; 6 tabs (Market overview, Positioning, Topics and drivers, Head-to-head, Simulation, Notes for users).
- Recommendation: repair first (1 cancellations, refunds, customer service; 2 delays and waiting; 3 baggage and boarding fees with clear rules), then position as "the low-cost airline that keeps its word". Three monthly figures for the CMO: mean rating, share of dissatisfied, share of reviews about cancellations and refunds.
- Never invent a number. If you need data, read the CSVs: `../outputs/topics/importance_performance.csv`, `../outputs/positioning/satisfaction_shares.csv`, `../outputs/positioning/counts_usable.csv`, `../outputs/topics/key_numbers.csv` (paths relative to `video/`).
