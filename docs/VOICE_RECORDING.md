# Voice recording sheet (for the video voice-over)

Each member records their own voice. The recording is used to build the voice of the video (a cloned voice made with ElevenLabs). Nothing is published beyond the video itself.

## How long

**About 1 minute 30 per person.** Minimum 1 minute, no need to go past 2 minutes. That is Part A (your block, about 30 seconds) + Part B (common text, about 60 seconds). Read it in English, naturally.

## How

1. Phone, "Voice Memos" app (iPhone) or Recorder (Android).
2. Quiet room, no echo (a bedroom with a bed and curtains is better than a bathroom or an empty room), no music, no fan.
3. Phone about 20 to 25 cm from the mouth, slightly to the side so the "p" and "b" do not pop.
4. Speak at your normal pace, as if explaining to a friend. Do not read like a robot, do not rush, do not whisper.
5. One take, Part A then Part B without cutting. If you make a mistake, stop for 2 seconds and repeat the sentence (we cut it).
6. Send the audio file as it is (.m4a or .wav) to Bryan, with a message saying "I agree that my voice is used for the video".

Name the file with your first name: `bryan`, `mizaan`, `alfred`, `paul-elie`, `julien`.

## Part A: your block (read it as written)

**Bryan (Problem)**
Summer 2022. Cancelled flights, queues at the desk, refunds that never arrive. Wizz Air kept growing through Covid, but the restart hurt its reputation. The CEO and the CMO ask us three questions: where does Wizz Air stand against its competitors, what drives passenger satisfaction, and what can the brand credibly promise? To answer, we used what passengers wrote themselves.

**Mizaan-Abbas (Analytics)**
We crawled the course review site ourselves: thirteen airlines, eighteen thousand clean reviews, and fourteen thousand in Economy class. Wizz Air is compared with six low-cost and six network airlines, with Volotea standing in for Eurowings, which is missing from the site. We focus on flights since July 2021. To analyse them, we used three methods. A positioning map shows where each airline stands. A topic model with ten topics finds what drives satisfaction. And an AI sentiment model, RoBERTa, acts as a check: it agrees with the ratings 84 percent of the time.

**Alfred (Findings, the position)**
The picture is clear. Since mid-2021, Wizz Air averages 1.9 out of 10, against 3.5 for competing low-cost airlines. Eighty-nine percent of its reviews are dissatisfied, and it ranks eleventh out of thirteen on satisfied reviews. The whole market lost points after Covid, but Wizz Air was already near the bottom.

**Paul-Elie (Findings, the causes)**
The topic model shows why. Cancellations, refunds and customer service make up thirty-one percent of Wizz Air review content: nine points more than at competitors, and double the share before Covid. Strikes and weather each appear in only about one percent of reviews, so the causes are mostly internal. We turned this into a live dashboard with six tabs and a what-if simulation, so the team can track it every month.

**Julien (Implications)**
So what should Wizz Air do? Repair first, promise second. Start with what passengers complain about most: cancellations, refunds and customer service. Then, deal with delays and waiting times. And finally, make baggage fees clear before purchase. Once these are fixed, Wizz Air can position itself as the low-cost airline that keeps its word. To check that it works, the CMO can follow three figures each month: the mean rating, the share of dissatisfied passengers, and the share of reviews about cancellations and refunds. Of course, these are signals from self-selected reviews, not proof, but they all point in the same direction.

## Part B: common text (everybody reads the same, about 60 seconds)

We are a group of five students working on a marketing analytics project about an airline after the pandemic. We started by collecting thousands of passenger reviews from a website, then we cleaned them and kept only the Economy class. Next, we compared the airline with twelve competitors, some low-cost and some traditional. What surprised us most was how precise the complaints were: cancelled flights, refunds that take months, and customer service that is hard to reach. Of course, reviews come from people who are either very happy or very angry, so we treat the results as signals, not as proof. Still, the message is clear. Before any advertising campaign, the company has to fix what passengers complain about, and then it can promise something it can actually deliver.

## For the team (not to be read)

- Part A is the exact text of the video, so the cloned voice learns your pronunciation of the words used in the video (Wizz, Volotea, RoBERTa).
- Files go to `~/Downloads/wizz-air-livrables/video/voices/`.
- We clone each voice in ElevenLabs (page opened from Bryan's account) and generate the final voice-over from the script in `docs/VIDEO_SCRIPT.md`.
