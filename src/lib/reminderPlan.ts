import { BRAND } from '@/content/brand';

// Pure reminder planning: what to schedule and when. No notification or database calls here,
// so it can be tested on its own; reminders.ts turns the plan into real notifications.

export type ReminderPrefs = {
  breaks: { on: boolean; everyHours: 2 | 3 | 4; from: number; to: number };
  water: { on: boolean };
  meals: { on: boolean };
  morning: { on: boolean; hour: number; minute: number };
  evening: { on: boolean; hour: number; minute: number };
  weekly: { on: boolean; weekday: number; hour: number }; // weekday 1 = Sunday
  events: { on: boolean; minutesBefore: 15 | 30 | 60 };
};

export const defaultPrefs: ReminderPrefs = {
  breaks: { on: false, everyHours: 3, from: 9, to: 18 },
  water: { on: false },
  meals: { on: false },
  morning: { on: false, hour: 8, minute: 0 },
  evening: { on: false, hour: 21, minute: 0 },
  weekly: { on: false, weekday: 1, hour: 18 },
  events: { on: false, minutesBefore: 30 },
};

/** iOS keeps at most 64 pending notifications per app. */
export const MAX_PENDING = 64;
/** Calendar reminders are planned this many days ahead. */
export const EVENT_WINDOW_DAYS = 30;

export type Trigger =
  | { kind: 'daily'; hour: number; minute: number }
  | { kind: 'weekly'; weekday: number; hour: number; minute: number }
  | { kind: 'date'; date: Date };

export type PlannedReminder = { title: string; body: string; trigger: Trigger };

type UpcomingEvent = { kind: string; start_at: string };

const breakLines = [
  'Stretch break. Shoulders down, one big breath.',
  'Five minutes, just for you. Everyone else can wait.',
  'Treat time: tea, sunshine or a favorite song?',
];

// --- reading saved settings safely -------------------------------------------------------------

const bool = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback);
const int = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : fallback;
const oneOf = <T extends number>(v: unknown, options: readonly T[], fallback: T): T =>
  options.includes(v as T) ? (v as T) : fallback;
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

/**
 * Turns whatever was saved (or restored from a backup) into valid preferences.
 * Anything missing, malformed or out of range falls back to the default.
 */
export function sanitizePrefs(raw: unknown): ReminderPrefs {
  const p = obj(raw);
  const d = defaultPrefs;
  const breaks = obj(p.breaks);
  const from = int(breaks.from, 0, 23, d.breaks.from);
  const to = int(breaks.to, 1, 24, d.breaks.to);
  const morning = obj(p.morning);
  const evening = obj(p.evening);
  const weekly = obj(p.weekly);
  const events = obj(p.events);
  return {
    breaks: {
      on: bool(breaks.on, d.breaks.on),
      everyHours: oneOf(breaks.everyHours, [2, 3, 4] as const, d.breaks.everyHours),
      from: from < to ? from : d.breaks.from,
      to: from < to ? to : d.breaks.to,
    },
    water: { on: bool(obj(p.water).on, d.water.on) },
    meals: { on: bool(obj(p.meals).on, d.meals.on) },
    morning: { on: bool(morning.on, d.morning.on), hour: int(morning.hour, 0, 23, d.morning.hour), minute: int(morning.minute, 0, 59, d.morning.minute) },
    evening: { on: bool(evening.on, d.evening.on), hour: int(evening.hour, 0, 23, d.evening.hour), minute: int(evening.minute, 0, 59, d.evening.minute) },
    weekly: { on: bool(weekly.on, d.weekly.on), weekday: int(weekly.weekday, 1, 7, d.weekly.weekday), hour: int(weekly.hour, 0, 23, d.weekly.hour) },
    events: { on: bool(events.on, d.events.on), minutesBefore: oneOf(events.minutesBefore, [15, 30, 60] as const, d.events.minutesBefore) },
  };
}

export function anyOn(p: ReminderPrefs) {
  return Object.values(p).some((v) => v.on);
}

// --- planning -----------------------------------------------------------------------------------

/** The repeating reminders (breaks, water, meals, morning, evening, weekly). */
export function planRoutine(prefs: ReminderPrefs): PlannedReminder[] {
  const out: PlannedReminder[] = [];
  const add = (body: string, trigger: Trigger) => out.push({ title: BRAND.name, body, trigger });
  const daily = (hour: number, minute: number): Trigger => ({ kind: 'daily', hour, minute });

  if (prefs.breaks.on) {
    let i = 0;
    // Start one interval after the day begins: no break reminder at the very start of the day.
    for (let h = prefs.breaks.from + prefs.breaks.everyHours; h < prefs.breaks.to; h += prefs.breaks.everyHours) {
      add(breakLines[i++ % breakLines.length], daily(h, 0));
    }
  }
  if (prefs.water.on) [10, 13, 16].forEach((h) => add('A glass of water for you?', daily(h, 30)));
  if (prefs.meals.on) {
    add('Lunch date with yourself. Sit down and enjoy it.', daily(12, 30));
    add('Dinner time. Something good, on a real plate.', daily(18, 30));
  }
  if (prefs.morning.on) add('Good morning. Your morning rituals are ready.', daily(prefs.morning.hour, prefs.morning.minute));
  if (prefs.evening.on) add('Cozy hour: time to wind down and treat yourself.', daily(prefs.evening.hour, prefs.evening.minute));
  if (prefs.weekly.on) {
    add('Your weekly check-in is ready. How was your week?', { kind: 'weekly', weekday: prefs.weekly.weekday, hour: prefs.weekly.hour, minute: 0 });
  }
  return out;
}

/**
 * One reminder before each upcoming event. Lock screens are public, so a reminder never says
 * what the event is, only that something is coming up.
 */
export function planEvents(prefs: ReminderPrefs, events: UpcomingEvent[], now: Date): PlannedReminder[] {
  if (!prefs.events.on) return [];
  const out: PlannedReminder[] = [];
  for (const e of events) {
    const at = new Date(new Date(e.start_at).getTime() - prefs.events.minutesBefore * 60000);
    if (!(at > now)) continue; // already passed (or an unreadable date)
    const body = e.kind === 'joy' ? 'Something lovely is coming up soon.' : `Something on your calendar in ${prefs.events.minutesBefore} minutes.`;
    out.push({ title: BRAND.name, body, trigger: { kind: 'date', date: at } });
  }
  return out;
}

/** Everything to schedule, capped at what iOS allows. */
export function planReminders(prefs: ReminderPrefs, events: UpcomingEvent[], now: Date): PlannedReminder[] {
  return [...planRoutine(prefs), ...planEvents(prefs, events, now)].slice(0, MAX_PENDING);
}
