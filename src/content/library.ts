import { BRAND } from './brand';

// Ready-written words from the app: warm, uplifting, like a letter from your best friend.

export type LibraryLetter = { id: string; kind: 'open_when' | 'love'; title: string; topic?: string; body: string };

export const openWhenLetters: LibraryLetter[] = [
  {
    id: 'lib-ow-exhausted',
    kind: 'open_when',
    topic: 'exhausted',
    title: 'Open when you’re exhausted',
    body: `Hello, you.

First things first: put the phone down for a second after this and take one big breath. I’ll wait.

You are tired because you have been giving. That is not a flaw, it is proof of how big your heart is. But even the most beautiful gardens need a season to rest.

So tonight, I’m prescribing: something warm to drink, the softest thing you own, and an early night with zero guilt. The to-do list will still be there tomorrow. It always is. You, though, deserve to wake up a little more like yourself.

You’re doing so much better than you think.

With love,
${BRAND.name}`,
  },
  {
    id: 'lib-ow-overwhelmed',
    kind: 'open_when',
    topic: 'overwhelmed',
    title: 'Open when you’re overwhelmed',
    body: `Okay. Let’s make the world a little smaller.

You don’t have to solve everything today. You only have to do the next small thing, and then the one after that.

Here’s a little trick: write down the three things that truly matter today. Just three. Everything else gets a cheerful “not today.”

Then do one lovely thing for yourself before you start. A song, a stretch, a snack you actually enjoy. Momentum loves a good mood.

You have handled every hard day so far. All of them. That’s a pretty incredible record.

Cheering for you,
${BRAND.name}`,
  },
  {
    id: 'lib-ow-encouragement',
    kind: 'open_when',
    topic: 'I need encouragement',
    title: 'Open when you need encouragement',
    body: `Hey, superstar.

In case nobody told you today: you are capable, you are kind, and you are so much stronger than the voice in your head gives you credit for.

Think back a year. Look at everything you’ve learned, carried, figured out and survived since then. That person would be so proud of you right now.

You don’t need to feel ready. You just need to begin. Confidence usually shows up halfway through.

Go get it. I believe in you completely.

Your biggest fan,
${BRAND.name}`,
  },
  {
    id: 'lib-ow-alone',
    kind: 'open_when',
    topic: 'I feel alone',
    title: 'Open when you feel alone',
    body: `Come here, you.

Feeling alone doesn’t mean you are alone. It usually means you’ve been the one holding everyone else, and nobody has noticed you need holding too.

So let’s fix that. Send one message right now to someone who loves you. It can be as simple as “thinking of you.” People love hearing from you more than you know.

And until they reply, remember: you are very good company. Make yourself a cup of something, put on a favorite song, and enjoy your own lovely self.

You are so loved,
${BRAND.name}`,
  },
  {
    id: 'lib-ow-proud',
    kind: 'open_when',
    topic: 'I’m proud of myself',
    title: 'Open when you’re proud of yourself',
    body: `YES. Look at you!

Stop right there and soak it in. Don’t rush past this moment to the next thing on the list. You did something worth celebrating, and you deserve to feel every bit of it.

Tell someone. Treat yourself. Write it down so future-you can read it on a cloudy day.

This is who you are: someone who shows up, tries, and makes it happen.

Throwing confetti from here,
${BRAND.name}`,
  },
  {
    id: 'lib-ow-sleep',
    kind: 'open_when',
    topic: 'I can’t sleep',
    title: 'Open when you can’t sleep',
    body: `Hello, night owl.

Let’s not fight it. Sleep is shy; it comes when we stop chasing it.

Try this: dim every light, put the phone face down after reading this, and breathe in for four, hold for four, out for six. Do it five times.

Then think of a place you love. Walk through it slowly in your mind: the colors, the smell of the air, the sound of your steps.

Whatever you’re thinking about can wait until morning, when you’ll be brighter and braver.

Sweet dreams,
${BRAND.name}`,
  },
  {
    id: 'lib-ow-doubt',
    kind: 'open_when',
    topic: 'I doubt myself',
    title: 'Open when you doubt yourself',
    body: `Let me remind you who you are.

You are the person people call when they need help. You are the one who remembers the details, who shows up, who figures it out.

Doubt is just a sign that you care about doing things well. It is not the truth about you.

So here’s the plan: be your own best friend for the next ten minutes. Talk to yourself the way you’d talk to someone you adore. Then take one small step forward.

You’ve got this. You always have.

Love,
${BRAND.name}`,
  },
  {
    id: 'lib-ow-birthday',
    kind: 'open_when',
    topic: 'it’s my birthday',
    title: 'Open on your birthday',
    body: `Happy birthday, gorgeous!

Today is officially about you, and I need you to fully lean into that.

Wear the nice thing. Eat the good cake. Let people make a fuss. Say yes to every compliment without arguing.

Another year of being wonderful, of loving hard and growing beautifully. The world is genuinely lucky to have you in it.

Here’s to your best year yet.

Celebrating you,
${BRAND.name}`,
  },
  {
    id: 'lib-ow-monday',
    kind: 'open_when',
    topic: 'it’s Monday morning',
    title: 'Open on a Monday morning',
    body: `Good morning, sunshine!

New week, fresh page. Nothing that happened last week gets to follow you in here unless you invite it.

Let’s start strong but soft: a real breakfast, a song you love, and one thing on this week’s calendar that is just for you. (If there isn’t one, add it now. I’ll wait.)

You don’t have to do the whole week today. Just today.

Have a lovely one,
${BRAND.name}`,
  },
];

export const loveLetters: LibraryLetter[] = [
  {
    id: 'lib-love-just-because',
    kind: 'love',
    title: 'Just because',
    body: `Dear you,

No special reason for this letter. I just wanted you to know how wonderful you are.

The way you notice what people need. The way you keep going. The little jokes, the big heart, the way you make ordinary days feel warmer for everyone around you.

I hope today you get back even a fraction of the love you give.

Always in your corner,
${BRAND.name}`,
  },
  {
    id: 'lib-love-long-day',
    kind: 'love',
    title: 'After a long day of caring',
    body: `Hi, you beautiful human.

Today you looked after someone, and that is one of the most meaningful things a person can do. Maybe nobody said thank you. So let me: thank you.

Now it’s your turn. Shoes off. Something delicious. A show you love or a bath that smells amazing.

The love you give is extraordinary. Let a little of it come back to you tonight.

With so much admiration,
${BRAND.name}`,
  },
  {
    id: 'lib-love-sunny',
    kind: 'love',
    title: 'For a sunny day',
    body: `Hello, sunshine!

Days like this are made for you. Open a window, step outside, let the light land on your face for a minute.

Maybe take your coffee somewhere pretty. Maybe walk the long way. Maybe buy the flowers.

Life is happening in the small, golden moments too, and you deserve to be right in the middle of them.

Enjoy every bit,
${BRAND.name}`,
  },
  {
    id: 'lib-love-brave',
    kind: 'love',
    title: 'When you did something brave',
    body: `Wow. Just wow.

That took courage, and you did it anyway. Do you know how rare and wonderful that is?

Brave doesn’t mean not scared. It means scared and doing it beautifully regardless. Which is exactly what you just did.

I hope you feel ten feet tall today.

So proud of you,
${BRAND.name}`,
  },
  {
    id: 'lib-love-weekend',
    kind: 'love',
    title: 'For a slow weekend',
    body: `Dear weekend you,

No alarms if you can help it. No rushing. Let this be a weekend of slow coffee, soft clothes and things that make you happy.

Plan one little adventure: a café you’ve never tried, a bookshop, a walk somewhere green. Then leave lots of space for nothing at all.

Rest is not lazy. It’s how you come back to yourself.

Enjoy,
${BRAND.name}`,
  },
  {
    id: 'lib-love-future',
    kind: 'love',
    title: 'To your future self',
    body: `Hello, future you!

I hope you’re reading this somewhere cozy. I hope you’ve been laughing more, resting more and saying yes to the things that light you up.

Whatever the past months held, you made it here. Every single day of it, you kept going, and you kept loving.

Here’s to everything good that’s still on its way to you. And there’s so much.

Love always,
${BRAND.name}`,
  },
];

export const affirmations: { id: string; text: string }[] = [
  'I am allowed to take up space.',
  'I deserve the same care I give to others.',
  'Rest is productive. Joy is productive.',
  'I am doing better than I think.',
  'My needs matter, and I meet them with kindness.',
  'I am proud of how far I have come.',
  'I can say no with love.',
  'Good things are on their way to me.',
  'I choose what fills my cup today.',
  'I am worthy of beautiful things.',
  'I trust myself to handle whatever comes.',
  'My softness is a strength.',
  'I make room for joy every single day.',
  'I am enough, exactly as I am.',
  'Small steps still move me forward.',
  'I deserve pleasure, beauty and ease.',
  'I am becoming the woman I want to be.',
  'I let go of what I cannot control.',
  'My presence is a gift.',
  'Today, I choose me too.',
  'I am surrounded by love, even on quiet days.',
  'I am allowed to change my mind and my plans.',
  'Every day I grow a little more like myself.',
  'My life is full of small, lovely moments.',
].map((text, i) => ({ id: `aff-${i + 1}`, text }));

export const journalPrompts = [
  'What made you smile this week?',
  'Describe your perfect slow Sunday, hour by hour.',
  'What is something you are secretly proud of?',
  'Who made you feel loved recently, and how?',
  'What would you do with a completely free day?',
  'Three little things that brought you joy today.',
  'What is a dream you have been quietly holding onto?',
  'Write a thank-you note to your body.',
  'Where do you feel most like yourself?',
  'What would your best friend say you deserve right now?',
  'A place you would love to visit, and who you would take.',
  'What does “making room for yourself” look like this month?',
  'The best compliment you ever received.',
  'What are you ready to let go of?',
  'A song, a smell and a place that always cheer you up.',
  'What did you learn about yourself this year?',
  'Describe a moment you felt completely at peace.',
  'What is one boundary that would make life lighter?',
  'If this month had a title, what would it be?',
  'What are you looking forward to?',
];

export function libraryLetter(id: string) {
  return [...openWhenLetters, ...loveLetters].find((l) => l.id === id) ?? null;
}
