import * as Notifications from 'expo-notifications';
import type { SQLiteDatabase } from 'expo-sqlite';
import { getSetting, setSetting } from '@/db/home';
import { anyOn, defaultPrefs, EVENT_WINDOW_DAYS, MAX_PENDING, planReminders, sanitizePrefs, type ReminderPrefs, type Trigger } from './reminderPlan';

// Reminders are local notifications scheduled on this phone. Nothing is sent to a server.

export { defaultPrefs, type ReminderPrefs } from './reminderPlan';

export async function loadPrefs(db: SQLiteDatabase): Promise<ReminderPrefs> {
  const raw = await getSetting(db, 'reminders');
  if (!raw) return defaultPrefs;
  try {
    return sanitizePrefs(JSON.parse(raw));
  } catch {
    return defaultPrefs;
  }
}

export async function savePrefs(db: SQLiteDatabase, p: ReminderPrefs) {
  await setSetting(db, 'reminders', JSON.stringify(p));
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

function toTrigger(t: Trigger): Notifications.NotificationTriggerInput {
  const T = Notifications.SchedulableTriggerInputTypes;
  if (t.kind === 'daily') return { type: T.DAILY, hour: t.hour, minute: t.minute };
  if (t.kind === 'weekly') return { type: T.WEEKLY, weekday: t.weekday, hour: t.hour, minute: t.minute };
  return { type: T.DATE, date: t.date };
}

async function scheduleAll(db: SQLiteDatabase) {
  const prefs = await loadPrefs(db);
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!anyOn(prefs)) return 0;
  if ((await permissionStatus()) !== 'granted') return 0;

  const now = new Date();
  const events = prefs.events.on
    ? await db.getAllAsync<{ kind: string; start_at: string }>(
        'SELECT kind, start_at FROM events WHERE start_at > ? AND start_at < ? ORDER BY start_at LIMIT ?',
        now.toISOString(),
        new Date(now.getTime() + EVENT_WINDOW_DAYS * 86400000).toISOString(),
        MAX_PENDING,
      )
    : [];
  const plan = planReminders(prefs, events, now);
  for (const r of plan) {
    await Notifications.scheduleNotificationAsync({ content: { title: r.title, body: r.body, sound: false }, trigger: toTrigger(r.trigger) });
  }
  return plan.length;
}
