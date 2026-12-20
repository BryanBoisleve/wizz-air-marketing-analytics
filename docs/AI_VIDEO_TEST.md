# Test: first 20 seconds, fully AI-generated, with the team's faces

Goal: decide in one session whether the all-AI video is good enough, using block 1 of the script (Problem, presenter: Bryan). If the test fails, fall back to filming ourselves + AI B-roll (`docs/VIDEO_SCRIPT.md`, `docs/HIGGSFIELD_PROMPTS.md`).

Pipeline: (1) generate a generic presenter scene, (2) swap the presenter's face with a team member's face (Higgsfield video face swap, Genjutsu model), (3) put the member's own recorded voice on it.

## 0. Before starting

- The member whose face is used says yes explicitly, in writing (a message in the group chat is enough). Higgsfield also asks to confirm consent for every face uploaded.
- Check the current plan and credits on the Higgsfield pricing page: video face swap is described as a paid-plan feature, and the "Lite" variant of Genjutsu is not documented anywhere I could find. Use whatever the app offers under "Face swap" in the video tab.
- Do the test on one person only (Bryan).

## 1. Test text (44 words, about 19 seconds)

> Summer 2022. Cancelled flights, queues at the desk, refunds that never arrive. Wizz Air kept growing through Covid, but the restart hurt its reputation. The CEO and the CMO want to know where Wizz Air stands against its competitors, and what drives passenger satisfaction.

(The final script keeps the three-question version; this cut is only for the test.)

## 2. Reference material for the face swap

- 6 to 10 photos of the member: front view and three-quarter views, neutral expression plus one smile, soft daylight, no sunglasses, no hat, no filters, sharp, same hairstyle as on the video.
- One clean voice recording of the 44 words above (phone, quiet room, 20 to 25 cm from the mouth, one take without mistakes).

## 3. Step 1: generate the presenter scene (two clips of about 10 seconds)

Pick a base presenter who looks like the member (gender, age, hair, skin tone, head shape). The swap works best on a face that is front-facing, well lit and not hidden by hands.

Clip A (first 10 seconds):
```
Medium close-up of a confident young professional presenting to camera in a bright modern office, front-facing, face clearly lit and fully visible, slight natural head movement, speaking calmly, a large screen behind showing blurred airport imagery, shallow depth of field, steady camera. Cinematic documentary look, natural cold daylight, muted desaturated colours, 35mm lens. No text, no logos, no brand names, no watermark, no subtitles.
```

Clip B (next 10 seconds, same character, same set): generate from the last frame of clip A (image to video) so the character stays the same:
```
Same presenter, same office, now glancing at the screen behind and turning back to camera with a slight nod, face always visible and well lit, calm confident delivery, steady camera. Same style as before. No text, no logos, no watermark.
```

Settings: 16:9, 1080p, 8 to 10 s each, same model for both.

## 4. Step 2: face swap

- Use the clip (4 to 30 seconds allowed according to Higgsfield's guide), the member's photos as references, and the default settings.
- Higgsfield's face swap processes one face per generation: keep one person in the frame.
- Swap clip A and clip B separately with the same references, then join them in the editor.

## 5. Step 3: voice

- Do not use a cloned or generated voice of anyone. Use the member's own recording, cleaned with an audio enhancer.
- Lip-sync: if the app offers a lipsync tool (Lipsync Studio, Speak), apply it with the recorded voice on the swapped clip. Otherwise put the voice over the clip and judge whether mouth movement is acceptable.

## 6. Pass or fail (score each 0 to 2, go if 8 or more out of 10)

| Criterion | 0 | 2 |
|---|---|---|
| Is the face recognisable as the member? | no | immediately |
| Does the face stay stable (no flicker, no morphing) over the 20 s? | no | yes |
| Do the lips match the voice? | clearly off | convincing |
| Do clips A and B look like the same person and place? | no | yes |
| Would a teacher find it professional, not creepy? | creepy | professional |

Also note: time per clip, credits used, number of attempts needed. Five blocks means five times this work.

## 7. Decision

- Go (8 or more): repeat for the four other blocks, same pipeline, same style block.
- No go: film ourselves for real, keep the AI for B-roll, captions and polish.
- Decide by tonight. The deadline is Tuesday 22 December, 13:00, and the video still needs editing, captions and a final check.

## 8. Disclosure

Add a line in the video and in the submission: "Presenters' likenesses AI-generated with the team members' consent; footage AI-generated with Higgsfield."
