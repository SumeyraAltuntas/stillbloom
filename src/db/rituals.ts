import type { SQLiteDatabase } from 'expo-sqlite';
import { dayKey, lastNDays } from '@/lib/dates';
import type { Period } from '@/content/rituals';
import { loadWeek, type DaySummary, type RitualToday } from './home';

export type RitualsData = {
  rituals: RitualToday[];
  water: number;
  sleepHours: number | null;
  mood: number | null;
  moodNote: string;
  week: DaySummary[];
  weekStats: { acts: number; caredDays: number; water: number };
};

export async function loadRituals(db: SQLiteDatabase): Promise<RitualsData> {
  const today = dayKey();
  const rituals = await db.getAllAsync<RitualToday>(
    `SELECT r.id, r.title, r.period, r.category,
            CASE WHEN l.ritual_id IS NULL THEN 0 ELSE 1 END AS done
       FROM rituals r
       LEFT JOIN ritual_logs l ON l.ritual_id = r.id AND l.day = ?
      WHERE r.active = 1
      ORDER BY CASE r.period WHEN 'morning' THEN 0 WHEN 'afternoon' THEN 1 ELSE 2 END, r.sort, r.id`,
    today,
  );
  const stats = await db.getFirstAsync<{ water: number; sleep_hours: number | null }>(
    'SELECT water, sleep_hours FROM daily_stats WHERE day = ?',
    today,
  );
  const mood = await db.getFirstAsync<{ mood: number; note: string | null }>('SELECT mood, note FROM moods WHERE day = ?', today);
  const week = await loadWeek(db, rituals.length);

  const keys = lastNDays(7).map((d) => dayKey(d));
  const ph = keys.map(() => '?').join(',');
  const water = await db.getFirstAsync<{ w: number | null }>(`SELECT SUM(water) AS w FROM daily_stats WHERE day IN (${ph})`, ...keys);

  return {
    rituals,
    water: stats?.water ?? 0,
    sleepHours: stats?.sleep_hours ?? null,
    mood: mood?.mood ?? null,
    moodNote: mood?.note ?? '',
    week,
    weekStats: {
      acts: week.reduce((n, d) => n + d.done, 0),
      caredDays: week.filter((d) => d.done > 0).length,
      water: water?.w ?? 0,
    },
  };
}

export function validateRitualTitle(title: string): string | null {
  const t = title.trim();
  if (!t) return 'Give your ritual a short name.';
  if (t.length > 60) return 'Keep it under 60 characters so it stays easy to read.';
  return null;
}

export async function addRitual(db: SQLiteDatabase, title: string, period: Period, category: string) {
  const max = await db.getFirstAsync<{ m: number | null }>('SELECT MAX(sort) AS m FROM rituals WHERE period = ?', period);
  await db.runAsync(
    'INSERT INTO rituals (title, period, category, sort) VALUES (?, ?, ?, ?)',
    title.trim(), period, category, (max?.m ?? 0) + 1,
  );
}

export async function updateRitual(db: SQLiteDatabase, id: number, title: string, period: Period, category: string) {
  const current = await db.getFirstAsync<{ period: string }>('SELECT period FROM rituals WHERE id = ?', id);
  if (current && current.period !== period) {
    const max = await db.getFirstAsync<{ m: number | null }>('SELECT MAX(sort) AS m FROM rituals WHERE period = ?', period);
    await db.runAsync('UPDATE rituals SET title = ?, period = ?, category = ?, sort = ? WHERE id = ?', title.trim(), period, category, (max?.m ?? 0) + 1, id);
  } else {
    await db.runAsync('UPDATE rituals SET title = ?, period = ?, category = ? WHERE id = ?', title.trim(), period, category, id);
  }
}

/** Removing a ritual hides it but keeps your past days intact. */
export async function removeRitual(db: SQLiteDatabase, id: number) {
  await db.runAsync('UPDATE rituals SET active = 0 WHERE id = ?', id);
}

export async function moveRitual(db: SQLiteDatabase, list: RitualToday[], id: number, dir: -1 | 1) {
  const idx = list.findIndex((r) => r.id === id);
  const target = idx + dir;
  if (idx < 0 || target < 0 || target >= list.length) return;
  const reordered = [...list];
  [reordered[idx], reordered[target]] = [reordered[target], reordered[idx]];
  await db.withTransactionAsync(async () => {
    for (let i = 0; i < reordered.length; i++) {
      await db.runAsync('UPDATE rituals SET sort = ? WHERE id = ?', i, reordered[i].id);
    }
  });
}

export async function setWater(db: SQLiteDatabase, glasses: number) {
  const g = Math.max(0, Math.min(20, glasses));
  await db.runAsync(
    'INSERT INTO daily_stats (day, water) VALUES (?, ?) ON CONFLICT(day) DO UPDATE SET water = excluded.water',
    dayKey(), g,
  );
}

export async function setSleep(db: SQLiteDatabase, hours: number | null) {
  const h = hours == null ? null : Math.max(0, Math.min(14, Math.round(hours * 2) / 2));
  await db.runAsync(
    'INSERT INTO daily_stats (day, sleep_hours) VALUES (?, ?) ON CONFLICT(day) DO UPDATE SET sleep_hours = excluded.sleep_hours',
    dayKey(), h,
  );
}

export async function saveMoodNote(db: SQLiteDatabase, mood: number, note: string) {
  await db.runAsync(
    `INSERT INTO moods (day, mood, note) VALUES (?, ?, ?)
     ON CONFLICT(day) DO UPDATE SET mood = excluded.mood, note = excluded.note, updated_at = datetime('now')`,
    dayKey(), mood, note.trim() || null,
  );
}
