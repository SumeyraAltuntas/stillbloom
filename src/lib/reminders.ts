import * as Notifications from 'expo-notifications';
import type { SQLiteDatabase } from 'expo-sqlite';
import { getSetting, setSetting } from '@/db/home';
import { BRAND } from '@/content/brand';

// Reminders are local notifications scheduled on this phone. Nothing is sent to a server.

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

export async function loadPrefs(db: SQLiteDatabase): Promise<ReminderPrefs> {
  const raw = await getSetting(db, 'reminders');
  if (!raw) return defaultPrefs;
  try {
    const p = JSON.parse(raw) as Partial<ReminderPrefs>;
    return {
      breaks: { ...defaultPrefs.breaks, ...p.breaks },
      water: { ...defaultPrefs.water, ...p.water },
      meals: { ...defaultPrefs.meals, ...p.meals },
      morning: { ...defaultPrefs.morning, ...p.morning },
      evening: { ...defaultPrefs.evening, ...p.evening },
      weekly: { ...defaultPrefs.weekly, ...p.weekly },
      events: { ...defaultPrefs.events, ...p.events },
    };
  } catch {
    return defaultPrefs;
  }
}

export async function savePrefs(db: SQLiteDatabase, p: ReminderPrefs) {
  await setSetting(db, 'reminders', JSON.stringify(p));
}

export function anyOn(p: ReminderPrefs) {
  return Object.values(p).some((v) => v.on);
}

export async function permissionStatus(): Promise<'granted' | 'denied' | 'undetermined'> {
  const s = await Notifications.getPermissionsAsync();
  return s.granted ? 'granted' : s.canAskAgain ? 'undetermined' : 'denied';
}

/** Only ever called after the person turns a reminder on. */
export async function askPermission(): Promise<boolean> {
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  if (!cur.canAskAgain) return false;
  const res = await Notifications.requestPermissionsAsync();
  return res.granted;
}

const daily = (hour: number, minute: number) => ({ type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute }) as const;

const breakLines = [
  'Stretch break. Shoulders down, one big breath.',
  'Five minutes, just for you. Everyone else can wait.',
  'Treat time: tea, sunshine or a favorite song?',
];

// Only one reschedule runs at a time; overlapping requests wait their turn.
let queue: Promise<unknown> = Promise.resolve();

/** Clears and re-creates every reminder from the saved preferences. Resolves to how many were scheduled. */
export function rescheduleAll(db: SQLiteDatabase): Promise<number> {
  const run = queue.then(() => scheduleAll(db));
  queue = run.catch(() => undefined);
  return run;
}

/**
 * Wraps a calendar change so its reminders update right after it saves.
 * A reminder problem never turns a successful save into a failure.
 */
export function andSyncReminders<T>(mutation: (db: SQLiteDatabase) => Promise<T>) {
  return async (db: SQLiteDatabase) => {
    const result = await mutation(db);
    rescheduleAll(db).catch(() => {});
    return result;
  };
}

async function scheduleAll(db: SQLiteDatabase) {
  const prefs = await loadPrefs(db);
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!anyOn(prefs)) return 0;
  if ((await permissionStatus()) !== 'granted') return 0;

  const jobs: Notifications.NotificationRequestInput[] = [];
  const add = (title: string, body: string, trigger: Notifications.NotificationTriggerInput) =>
    jobs.push({ content: { title, body, sound: false }, trigger });

  if (prefs.breaks.on) {
    let i = 0;
    for (let h = prefs.breaks.from; h < prefs.breaks.to; h += prefs.breaks.everyHours) {
      if (h === prefs.breaks.from) continue; // no break reminder at the very start of the day
      add(BRAND.name, breakLines[i++ % breakLines.length], daily(h, 0));
    }
  }
  if (prefs.water.on) {
    [10, 13, 16].forEach((h) => add(BRAND.name, 'A glass of water for you?', daily(h, 30)));
  }
  if (prefs.meals.on) {
    add(BRAND.name, 'Lunch date with yourself. Sit down and enjoy it.', daily(12, 30));
    add(BRAND.name, 'Dinner time. Something good, on a real plate.', daily(18, 30));
  }
  if (prefs.morning.on) add(BRAND.name, 'Good morning. Your morning rituals are ready.', daily(prefs.morning.hour, prefs.morning.minute));
  if (prefs.evening.on) add(BRAND.name, 'Cozy hour: time to wind down and treat yourself.', daily(prefs.evening.hour, prefs.evening.minute));
  if (prefs.weekly.on) {
    add(BRAND.name, 'Your weekly check-in is ready. How was your week?', {
      type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
      weekday: prefs.weekly.weekday,
      hour: prefs.weekly.hour,
      minute: 0,
    });
  }

  if (prefs.events.on) {
    // iOS keeps at most 64 pending reminders, so only schedule the next few weeks.
    const now = new Date();
    const until = new Date(now.getTime() + 30 * 86400000);
    const events = await db.getAllAsync<{ kind: string; start_at: string }>(
      'SELECT kind, start_at FROM events WHERE start_at > ? AND start_at < ? ORDER BY start_at LIMIT ?',
      now.toISOString(), until.toISOString(), Math.max(0, 60 - jobs.length),
    );
    for (const e of events) {
      const at = new Date(new Date(e.start_at).getTime() - prefs.events.minutesBefore * 60000);
      if (at <= now) continue;
      // Lock screens are public: never show what the event is, only that something is coming up.
      const body =
        e.kind === 'joy'
          ? 'Something lovely is coming up soon.'
          : `Something on your calendar in ${prefs.events.minutesBefore} minutes.`;
      add(BRAND.name, body, { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at });
    }
  }

  for (const j of jobs.slice(0, 64)) {
    await Notifications.scheduleNotificationAsync(j);
  }
  return jobs.length;
}
