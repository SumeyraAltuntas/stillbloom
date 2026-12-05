// The app's voice: warm, a little witty, and firmly on your side.

export const dailyMessages = [
  'Plot twist: today, you are the main character.',
  'You are allowed to take up space. Lots of it.',
  'Today’s dress code: comfortable and quietly fabulous.',
  'Fresh flowers are a perfectly valid life strategy.',
  'Romanticize the small stuff. Especially the coffee.',
  'Your needs aren’t an interruption. They’re the headline.',
  'Make room for joy. It already RSVP’d yes.',
  'A good day can start with one good song.',
  'You’re doing beautifully. Yes, really.',
  'Treat yourself like your favorite person. Because you are.',
  'Little luxuries count. Big ones too.',
  'Nothing blooms in a hurry, and that’s half the charm.',
  'Pour something delicious and sip it like you’re on holiday.',
  'Happiness is in the details. Go collect a few.',
];

/** A tiny, fun treat suggestion for each day of the year. */
export const littleLuxuries = [
  'Wear the good perfume. On a weekday. For no one but you.',
  'Buy a single stem of something pretty.',
  'Take the scenic route home.',
  'Make your coffee in the nicest cup you own.',
  'Put on a playlist that makes life feel like a film.',
  'Eat dessert first. Just this once.',
  'Five minutes of sunshine on your face.',
  'Write yourself a compliment and leave it on the mirror.',
  'Light a candle at lunch, just because.',
  'Read three pages of a book you love.',
  'Call the friend who always makes you laugh.',
  'Order the fanciest thing on the café menu.',
  'A little slow dance in the kitchen.',
  'Fresh sheets tonight. Pure luxury.',
  'Paint your nails a color you’ve never tried.',
  'Breakfast on a real plate, at a real table.',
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
  1: 'What a lovely way to feel. Notice what’s helping.',
  2: 'Wonderful. Let it carry into the rest of your day.',
  3: 'An ordinary day belongs here, too.',
  4: 'If something can wait until tomorrow, it’s okay to let it.',
  5: 'That sounds like a lot to carry. You can take a minute here.',
};

export const everyoneFirst = {
  title: 'Your turn!',
  message: 'Plot twist: today, you’re the VIP. Everyone else can wait five minutes. Here’s a little something, just for you.',
  actions: [
    'Make your favorite drink in your prettiest cup.',
    'Step outside for five minutes of sky and fresh air.',
    'Put on one song you love and dance, or at least sway.',
    'Eat something delicious, sitting down, no screens.',
    'Text the person who always makes you laugh.',
    'Close your eyes and take ten big, slow breaths.',
    'Swipe on your favorite lipstick or lotion. Just because.',
    'Stretch like a cat for two whole minutes.',
    'Write down one thing you’re proud of today.',
    'Say a cheerful “not today” to one thing on your list.',
  ],
};

export const gentleReminder = 'You deserve to be part of the care you give.';
