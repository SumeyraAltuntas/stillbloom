import type { SQLiteDatabase } from 'expo-sqlite';
import { addDays, dayKey } from '@/lib/dates';

export type Milestone = { key: string; title: string; detail: string; reached: boolean };

export type JourneyData = {
  totals: { acts: number; joys: number; letters: number; moods: number; water: number; breaks: number; reviews: number };
  week: { acts: number; joys: string[]; topMood: number | null; bestDay: string | null };
  month: { acts: number; joys: number; letters: number; moods: Record<number, number> };
  milestones: Milestone[];
  memories: { id: number; title: string; category: string; memory: string | null; completed_at: string }[];
};

async function n(db: SQLiteDatabase, sql: string, ...args: (string | number)[]) {
  const r = await db.getFirstAsync<{ n: number | null }>(sql, ...args);
  return r?.n ?? 0;
}

export async function loadJourney(db: SQLiteDatabase): Promise<JourneyData> {
  const weekStartKey = dayKey(addDays(new Date(), -6));
  const now = new Date();
  const monthStartKey = dayKey(new Date(now.getFullYear(), now.getMonth(), 1));
  const monthStartIso = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const weekStartIso = new Date(`${weekStartKey}T00:00:00`).toISOString();

  const totals = {
    acts: await n(db, 'SELECT COUNT(*) AS n FROM ritual_logs'),
    joys: await n(db, "SELECT COUNT(*) AS n FROM joy_items WHERE status = 'completed'"),
    letters: await n(db, "SELECT COUNT(*) AS n FROM letters WHERE kind != 'care_journal'"),
    moods: await n(db, 'SELECT COUNT(*) AS n FROM moods'),
    water: await n(db, 'SELECT SUM(water) AS n FROM daily_stats'),
    breaks: await n(db, "SELECT COUNT(*) AS n FROM events WHERE kind = 'rest' AND start_at <= ?", new Date().toISOString()),
    reviews: await n(db, "SELECT COUNT(*) AS n FROM checkins WHERE kind = 'weekly_review'"),
  };
  const openWhen = await n(db, "SELECT COUNT(*) AS n FROM letters WHERE kind = 'open_when'");

  const weekActs = await n(db, 'SELECT COUNT(*) AS n FROM ritual_logs WHERE day >= ?', weekStartKey);
  const weekJoys = await db.getAllAsync<{ title: string }>(
    "SELECT title FROM joy_items WHERE status = 'completed' AND completed_at >= ? ORDER BY completed_at DESC",
    weekStartIso,
  );
  const topMood = await db.getFirstAsync<{ mood: number }>(
    'SELECT mood, COUNT(*) AS c FROM moods WHERE day >= ? GROUP BY mood ORDER BY c DESC LIMIT 1',
    weekStartKey,
  );
  const bestDay = await db.getFirstAsync<{ day: string; c: number }>(
    'SELECT day, COUNT(*) AS c FROM ritual_logs WHERE day >= ? GROUP BY day ORDER BY c DESC LIMIT 1',
    weekStartKey,
  );

  const monthMoods = await db.getAllAsync<{ mood: number; c: number }>('SELECT mood, COUNT(*) AS c FROM moods WHERE day >= ? GROUP BY mood', monthStartKey);
  const month = {
    acts: await n(db, 'SELECT COUNT(*) AS n FROM ritual_logs WHERE day >= ?', monthStartKey),
    joys: await n(db, "SELECT COUNT(*) AS n FROM joy_items WHERE status = 'completed' AND completed_at >= ?", monthStartIso),
    letters: await n(db, "SELECT COUNT(*) AS n FROM letters WHERE kind != 'care_journal' AND created_at >= ?", monthStartIso.replace('T', ' ').slice(0, 19)),
    moods: Object.fromEntries(monthMoods.map((m) => [m.mood, m.c])) as Record<number, number>,
  };

  const memories = await db.getAllAsync<JourneyData['memories'][number]>(
    "SELECT id, title, category, memory, completed_at FROM joy_items WHERE status = 'completed' AND completed_at IS NOT NULL ORDER BY completed_at DESC LIMIT 30",
  );

  const m = (key: string, title: string, detail: string, reached: boolean): Milestone => ({ key, title, detail, reached });
  const milestones = [
    m('first-act', 'A first kindness', 'Completed your first ritual', totals.acts >= 1),
    m('acts-10', 'Ten small kindnesses', '10 rituals completed', totals.acts >= 10),
    m('acts-50', 'A habit of care', '50 rituals completed', totals.acts >= 50),
    m('acts-100', 'One hundred moments', '100 rituals completed', totals.acts >= 100),
    m('acts-250', 'Deeply rooted', '250 rituals completed', totals.acts >= 250),
    m('first-joy', 'Joy, lived', 'Completed your first Joy Edit item', totals.joys >= 1),
    m('joy-5', 'A collection of joys', '5 joyful experiences', totals.joys >= 5),
    m('joy-12', 'A year of delight', '12 joyful experiences', totals.joys >= 12),
    m('first-letter', 'Dear me', 'Wrote your first letter or entry', totals.letters >= 1),
    m('open-when', 'For a harder day', 'Wrote an open-when letter', openWhen >= 1),
    m('moods-7', 'Checking in', 'Shared how you feel on 7 days', totals.moods >= 7),
    m('moods-30', 'Knowing yourself', 'Shared how you feel on 30 days', totals.moods >= 30),
    m('water-50', 'Well watered', '50 glasses of water logged', totals.water >= 50),
    m('first-break', 'Permission to pause', 'Took a scheduled break', totals.breaks >= 1),
    m('first-review', 'Looking back kindly', 'Completed a weekly review', totals.reviews >= 1),
  ];

  return {
    totals,
    week: { acts: weekActs, joys: weekJoys.map((j) => j.title), topMood: topMood?.mood ?? null, bestDay: bestDay?.day ?? null },
    month,
    milestones,
    memories,
  };
}
