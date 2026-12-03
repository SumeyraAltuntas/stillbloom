import type { SQLiteDatabase } from 'expo-sqlite';
import { dayKey, lastNDays } from '@/lib/dates';

export type RitualToday = {
  id: number;
  title: string;
  period: 'morning' | 'afternoon' | 'evening';
  category: string;
  done: number;
};

export type EventRow = {
  id: number;
  title: string;
  kind: string;
  start_at: string;
};

export type JoyRow = { id: number; title: string; category: string; status: string };

export type DaySummary = { day: string; date: Date; done: number; total: number; mood: number | null };

export type HomeData = {
  name: string | null;
  mood: number | null;
  rituals: RitualToday[];
  todayEvents: EventRow[];
  nextEvent: EventRow | null;
  joy: JoyRow | null;
  week: DaySummary[];
  comfortLetter: { id: number; topic: string } | null;
};

export async function getSetting(db: SQLiteDatabase, key: string) {
  const r = await db.getFirstAsync<{ value: string | null }>('SELECT value FROM settings WHERE key = ?', key);
  return r?.value ?? null;
}

export async function setSetting(db: SQLiteDatabase, key: string, value: string) {
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    key, value,
  );
}

export async function loadHome(db: SQLiteDatabase, joyAvoid?: number): Promise<HomeData> {
  const today = dayKey();
  const now = new Date();
  const startOfDay = new Date(now); startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(now); endOfDay.setHours(23, 59, 59, 999);

  const name = await getSetting(db, 'name');
  const moodRow = await db.getFirstAsync<{ mood: number }>('SELECT mood FROM moods WHERE day = ?', today);

  const rituals = await db.getAllAsync<RitualToday>(
    `SELECT r.id, r.title, r.period, r.category,
            CASE WHEN l.ritual_id IS NULL THEN 0 ELSE 1 END AS done
       FROM rituals r
       LEFT JOIN ritual_logs l ON l.ritual_id = r.id AND l.day = ?
      WHERE r.active = 1
      ORDER BY CASE r.period WHEN 'morning' THEN 0 WHEN 'afternoon' THEN 1 ELSE 2 END, r.sort`,
    today,
  );

  const todayEvents = await db.getAllAsync<EventRow>(
    'SELECT id, title, kind, start_at FROM events WHERE start_at BETWEEN ? AND ? ORDER BY start_at',
    startOfDay.toISOString(), endOfDay.toISOString(),
  );
  const nextEvent = await db.getFirstAsync<EventRow>(
    'SELECT id, title, kind, start_at FROM events WHERE start_at > ? ORDER BY start_at LIMIT 1',
    now.toISOString(),
  );

  const joy = await db.getFirstAsync<JoyRow>(
    `SELECT id, title, category, status FROM joy_items
      WHERE status IN ('idea','postponed') AND id != ?
      ORDER BY RANDOM() LIMIT 1`,
    joyAvoid ?? -1,
  );

  const week = await loadWeek(db, rituals.length);

  // When today feels heavy, surface a letter you wrote for exactly this moment.
  const topic = moodRow?.mood === 5 ? 'overwhelmed' : moodRow?.mood === 4 ? 'exhausted' : null;
  const letter = topic
    ? await db.getFirstAsync<{ id: number }>("SELECT id FROM letters WHERE kind = 'open_when' AND open_when = ? ORDER BY RANDOM() LIMIT 1", topic)
    : null;

  return {
    name,
    mood: moodRow?.mood ?? null,
    rituals,
    todayEvents,
    nextEvent,
    joy,
    week,
    comfortLetter: letter && topic ? { id: letter.id, topic } : null,
  };
}

export async function loadWeek(db: SQLiteDatabase, total: number): Promise<DaySummary[]> {
  const days = lastNDays(7);
  const keys = days.map((d) => dayKey(d));
  const placeholders = keys.map(() => '?').join(',');
  const logCounts = await db.getAllAsync<{ day: string; n: number }>(
    `SELECT day, COUNT(*) AS n FROM ritual_logs WHERE day IN (${placeholders}) GROUP BY day`,
    ...keys,
  );
  const moodRows = await db.getAllAsync<{ day: string; mood: number }>(
    `SELECT day, mood FROM moods WHERE day IN (${placeholders})`,
    ...keys,
  );
  return days.map((date, i) => ({
    day: keys[i],
    date,
    done: logCounts.find((r) => r.day === keys[i])?.n ?? 0,
    total,
    mood: moodRows.find((r) => r.day === keys[i])?.mood ?? null,
  }));
}

export async function setMood(db: SQLiteDatabase, mood: number) {
  await db.runAsync(
    `INSERT INTO moods (day, mood) VALUES (?, ?)
     ON CONFLICT(day) DO UPDATE SET mood = excluded.mood, updated_at = datetime('now')`,
    dayKey(), mood,
  );
}

export async function toggleRitual(db: SQLiteDatabase, ritualId: number, done: boolean) {
  if (done) {
    await db.runAsync('INSERT OR IGNORE INTO ritual_logs (ritual_id, day) VALUES (?, ?)', ritualId, dayKey());
  } else {
    await db.runAsync('DELETE FROM ritual_logs WHERE ritual_id = ? AND day = ?', ritualId, dayKey());
  }
}

export async function planJoy(db: SQLiteDatabase, id: number) {
  await db.runAsync("UPDATE joy_items SET status = 'planned' WHERE id = ?", id);
}

export async function logEveryoneFirst(db: SQLiteDatabase, action: string, accepted: boolean) {
  await db.runAsync(
    'INSERT INTO checkins (day, kind, data) VALUES (?, ?, ?)',
    dayKey(), 'everyone_first', JSON.stringify({ action, accepted }),
  );
}
