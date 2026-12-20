# Higgsfield prompts: B-roll for the Wizz Air case video

Five short shots that go under the voice-overs (see `docs/VIDEO_SCRIPT.md`). Generate them on a paid plan (no watermark, commercial use allowed). Show "AI-generated footage" in the video.

## Settings (same for every shot)

- Mode: text to video (image to video is fine if you first generate a still you like).
- Aspect ratio 16:9, 1080p, 8 to 10 seconds, **no audio** (the voice-overs carry the sound).
- Generate 2 or 3 variants per shot and keep the best one. Name files `B1.mp4` to `B5.mp4`.
- Use the same model for all five shots, so the look stays consistent. Prefer a model with good camera-motion control.

## Common style block (paste at the end of every prompt)

```
Cinematic documentary look, natural cold daylight, muted desaturated colours, soft contrast, shallow depth of field, steady camera, realistic, 35mm lens. No text, no letters, no logos, no brand names, no airline livery, no recognisable faces, no watermark, no subtitles.
```

Why: image models invent unreadable text and logos. We avoid them on purpose (no Wizz Air branding, no fake text). If a screen has to show words, add them yourself in the editor.

## B1: departures board (cold open, block 1 "Problem")

```
Wide shot of an airport departures hall at early morning, a large flight information board overhead with many rows lit in amber and red, text blurred and unreadable, a few tired travellers with luggage standing below looking up, slow push-in towards the board. [STYLE BLOCK]
```

Edit note: add a small "CANCELLED" caption yourself in the editor if you want the rows to read as cancelled.

## B2: plane at dusk (block 1 "Problem")

```
A passenger jet parked on an airport apron at dusk, no markings or livery on the fuselage, ground vehicles moving slowly in the background, wet tarmac reflecting soft orange and blue sky, camera drifts slowly sideways at low height. [STYLE BLOCK]
```

## B3: waiting passengers (block 4 "Findings, causes")

```
Crowded airport gate area seen from behind, travellers sitting and standing with luggage, some checking phones, a long queue at a service desk in soft focus in the background, handheld feel but stable, slow lateral movement. People are seen only from behind or out of focus. [STYLE BLOCK]
```

## B4: phone scrolling reviews (block 2 "Analytics")

```
Close-up of a smartphone held in one hand, screen showing a vertical list of short written reviews with star ratings, all text blurred and unreadable, thumb scrolling slowly, soft window light, blurred airport terminal behind. [STYLE BLOCK]
```

Edit note: this is only a mood shot. Show the real deck slide 6 right after it.

## B5: take-off (block 5 "Implications", then the end card)

```
A passenger jet taking off at golden hour, side view from the runway edge, no markings on the fuselage, warm low sun, light haze above the runway, camera follows the plane smoothly as it climbs. [STYLE BLOCK]
```

## If a generation looks wrong

| Problem | Fix |
|---|---|
| Garbled text or logos on the plane or board | Add "plain white fuselage, no markings" or "text completely out of focus"; try another variant |
| Strange hands or faces | Keep people from behind, out of focus, or remove them ("empty hall") |
| Shaky or morphing motion | Shorten to 5 to 6 seconds; add "locked-off camera, minimal movement" |
| Colours do not match between shots | Grade all five clips the same way in the editor (one LUT), instead of regenerating |

## After generation

1. Put the five files in one folder (`wizz-air-livrables/broll/`).
2. Do not upload anyone's face to Higgsfield: no Soul ID, no Speak, no lipsync for the team.
3. In the editor: cut each clip to the length in the script, apply one colour grade, add the caption "AI-generated footage" (bottom corner, small).
