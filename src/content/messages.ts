export const dailyMessages = [
  'Rest is not a reward for finishing. It is part of the work of living.',
  'You are allowed to take up space in your own day.',
  'A full cup pours more gently than an empty one.',
  'Small kindnesses to yourself still count. Especially the small ones.',
  'You do not have to earn a slow morning.',
  'The people you care for are better held by someone who is also held.',
  'Today, let one thing be just for you.',
  'Pause is not absence. It is where you return to yourself.',
  'Your needs are not an interruption. They are part of the plan.',
  'There is room for you here, too.',
  'Go gently. You are doing more than anyone sees.',
  'What would you offer a dear friend today? Offer it to yourself.',
  'Softness is a strength you are allowed to keep for yourself.',
  'Nothing blooms in a hurry.',
];

// Moods are feelings, not a score: no order of better or worse.
export type Mood = { value: number; label: string; color: string };
export const moods: Mood[] = [
  { value: 1, label: 'Peaceful', color: '#A5AD9A' },
  { value: 2, label: 'Happy', color: '#D8B4A0' },
  { value: 3, label: 'Okay', color: '#CFC6B8' },
  { value: 4, label: 'Tired', color: '#B7B3C4' },
  { value: 5, label: 'Overwhelmed', color: '#B88F91' },
];

export const moodReplies: Record<number, string> = {
  1: 'Hold onto this. Notice what is helping you feel this way.',
  2: 'Wonderful. Let yourself fully enjoy it.',
  3: 'Okay is enough. Maybe one small delight today?',
  4: 'Go gently. Rest counts as care, too.',
  5: 'That is a lot to carry. Let’s make today smaller: just one kind thing for you.',
};

export const everyoneFirst = {
  message:
    'Thank you for noticing. Caring for others is a beautiful thing, and you are part of the circle of care too. Not later. Today.',
  actions: [
    'Drink a full glass of water, slowly, sitting down.',
    'Step outside for five minutes. No phone, just air.',
    'Eat something nourishing, away from a screen.',
    'Put on a song you love and do nothing else for its length.',
    'Text one person who makes you feel like yourself.',
    'Close your eyes and take ten slow breaths.',
    'Make your favourite warm drink and hold it with both hands.',
    'Stretch your shoulders, neck and hands for two minutes.',
    'Write one sentence about how you are actually feeling.',
    'Say no, or not yet, to one thing today.',
  ],
};

export const gentleReminder = 'You deserve to be part of the care you give.';
