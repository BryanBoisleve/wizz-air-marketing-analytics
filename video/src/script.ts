// Spoken text, sentence by sentence (docs/VIDEO_SCRIPT.md). Used by the V1 scenes only (V2 has no subtitles).
// Sentence timing is proportional to character count inside the block.
export const SCRIPT: Record<number, string[]> = {
  1: [
    'Summer 2022.',
    'Cancelled flights, queues at the desk, refunds that never arrive.',
    'Wizz Air kept growing through Covid, but the restart hurt its reputation.',
    'The CEO and the CMO ask us three questions: where does Wizz Air stand against its competitors, what drives passenger satisfaction, and what can the brand credibly promise?',
    'To answer, we used what passengers wrote themselves.',
  ],
  2: [
    'We crawled the course review site ourselves: thirteen airlines, eighteen thousand clean reviews, and fourteen thousand in Economy class.',
    'Wizz Air is compared with six low-cost and six network airlines, with Volotea standing in for Eurowings, which is missing from the site.',
    'We focus on flights since July 2021.',
    'To analyse them, we used three methods.',
    'A positioning map shows where each airline stands.',
    'A topic model with ten topics finds what drives satisfaction.',
    'And an AI sentiment model, RoBERTa, acts as a check: it agrees with the ratings 84 percent of the time.',
  ],
  3: [
    'The picture is clear.',
    'Since mid-2021, Wizz Air averages 1.9 out of 10, against 3.5 for competing low-cost airlines.',
    'Eighty-nine percent of its reviews are dissatisfied, and it ranks eleventh out of thirteen on satisfied reviews.',
    'The whole market lost points after Covid, but Wizz Air was already near the bottom.',
  ],
  4: [
    'The topic model shows why.',
    'Cancellations, refunds and customer service make up thirty-one percent of Wizz Air review content: nine points more than at competitors, and double the share before Covid.',
    'Strikes and weather each appear in only about one percent of reviews, so the causes are mostly internal.',
    'We turned this into a live dashboard with six tabs and a what-if simulation, so the team can track it every month.',
  ],
  5: [
    'So what should Wizz Air do?',
    'Repair first, promise second.',
    'Start with what passengers complain about most: cancellations, refunds and customer service.',
    'Then, deal with delays and waiting times.',
    'And finally, make baggage fees clear before purchase.',
    'Once these are fixed, Wizz Air can position itself as the low-cost airline that keeps its word.',
    'To check that it works, the CMO can follow three figures each month: the mean rating, the share of dissatisfied passengers, and the share of reviews about cancellations and refunds.',
    'Of course, these are signals from self-selected reviews, not proof, but they all point in the same direction.',
  ],
};
