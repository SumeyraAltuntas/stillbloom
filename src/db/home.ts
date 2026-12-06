import type { SQLiteDatabase } from 'expo-sqlite';
import { dayKey, lastNDays } from '@/lib/dates';
import { needsGentleSupport } from '@/lib/support';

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
  /** False until the person has been through the welcome screen. */
  onboarded: boolean;
  name: string | null;
  mood: number | null;
  comfortLetter: { id: string; topic: string } | null;
  /** Several heavy days in a row: gently offer the person's own support (hidden for today if dismissed). */
  offerSupport: boolean;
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

export async function clearSetting(db: SQLiteDatabase, key: string) {
  await db.runAsync('DELETE FROM settings WHERE key = ?', key);
}

export async function loadHome(db: SQLiteDatabase): Promise<HomeData> {
  const today = dayKey();
  const name = await getSetting(db, 'name');
  // Older installs only stored a name, so a name also means onboarding is done.
  const onboarded = (await getSetting(db, 'onboarded')) === '1' || name != null;
  const moodRow = await db.getFirstAsync<{ mood: number }>('SELECT mood FROM moods WHERE day = ?', today);

  const recentDays = lastNDays(4).map((d) => dayKey(d));
  const recent = await db.getAllAsync<{ day: string; mood: number }>(
    `SELECT day, mood FROM moods WHERE day IN (${recentDays.map(() => '?').join(',')})`,
    ...recentDays,
  );

  // When today feels heavy, surface a letter you wrote for exactly this moment.
  const topic = moodRow?.mood === 5 ? 'overwhelmed' : moodRow?.mood === 4 ? 'exhausted' : null;
  const letter = topic
    ? await db.getFirstAsync<{ id: number }>("SELECT id FROM letters WHERE kind = 'open_when' AND open_when = ? ORDER BY RANDOM() LIMIT 1", topic)
    : null;

  return {
    onboarded,
    name,
    mood: moodRow?.mood ?? null,
    // your own letter first; otherwise the app's ready-written one
    comfortLetter: topic ? { id: letter ? String(letter.id) : topic === 'overwhelmed' ? 'lib-ow-overwhelmed' : 'lib-ow-exhausted', topic } : null,
    offerSupport: topic != null && (await getSetting(db, 'support_hidden_on')) !== today && needsGentleSupport(recent, recentDays),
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

export async function logEveryoneFirst(db: SQLiteDatabase, action: string, accepted: boolean) {
  await db.runAsync(
    'INSERT INTO checkins (day, kind, data) VALUES (?, ?, ?)',
    dayKey(), 'everyone_first', JSON.stringify({ action, accepted }),
  );
}
