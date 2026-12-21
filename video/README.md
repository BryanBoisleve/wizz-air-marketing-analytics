# Case video (Remotion)

Motion design video (about 2 min 30, 1920x1080, 30 fps) for the Wizz Air case. Voices from ElevenLabs.

```bash
cd video
npm install
npm run studio                                  # live preview in the browser
npm run still -- Block3 out/b3.png --frame=200  # one frame of one block
npm run render -- Full out/draft.mp4 --scale=0.5 --crf=26   # 540p draft
npm run render -- Full out/final.mp4                          # 1080p final
```

- `timing.json`: real duration of each voice file and the start of every sentence (from the ElevenLabs word timestamps). Scenes read it through `src/timing.ts`, so replacing a voice only means updating this file and `public/audio/blockN.mp3`.
- `src/tokens.ts`: colours, fonts, sizes and motion presets (same palette as the deck).
- `src/scenes/Block1..5.tsx`: one scene file per spoken block. `SCENE_BRIEF.md` is the contract the scenes follow.
- `public/audio/` is not committed (voice files). Regenerate them with ElevenLabs from `src/script.ts`.
- Remotion is free for individuals and organisations of up to 3 people (see the Remotion license).
