import { expect, test } from '@jest/globals';
import { testDb } from './sqlite';
import { migrateDbIfNeeded } from '@/db/migrate';
import { exportAll, parseBackup, restoreAll } from '@/db/account';
import { loadCare } from '@/db/care';
import { loadHome } from '@/db/home';
import { loadJourney } from '@/db/journey';
import { loadJoy } from '@/db/joy';
import { getLetter, listLetters, LETTER_PAGE } from '@/db/letters';
import { loadRituals } from '@/db/rituals';
import { addDays, dayKey } from '@/lib/dates';

// Synthetic five-year history (no real data). Run with: PERF=1 npx jest src/test/perf.test.ts
const run = process.env.PERF ? test : test.skip;
const YEARS = 5;
const words = 'today I noticed the light on the kitchen table and felt a little calmer after a long morning '.repeat(20); // ~1.9k chars

async function timed<T>(label: string, fn: () => Promise<T>, results: string[]) {
  const t = performance.now();
  const out = await fn();
  results.push(`${label}: ${(performance.now() - t).toFixed(1)} ms`);
  return out;
}

run('five years of daily use stays fast', async () => {
  const db = testDb();
  await migrateDbIfNeeded(db);
  const days = YEARS * 365;
  const start = addDays(new Date(), -days);
  await db.withTransactionAsync(async () => {
    for (let i = 0; i < days; i++) {
      const day = dayKey(addDays(start, i));
      await db.runAsync('INSERT INTO moods (day, mood, note) VALUES (?, ?, ?)', day, (i % 5) + 1, 'a short note about today');
      await db.runAsync('INSERT INTO daily_stats (day, water, sleep_hours) VALUES (?, ?, ?)', day, i % 9, 7);
      await db.runAsync('INSERT INTO ritual_logs (ritual_id, day) SELECT id, ? FROM rituals WHERE id % 2 = ?', day, i % 2);
      await db.runAsync("INSERT INTO letters (kind, title, body, created_at) VALUES ('journal', ?, ?, ?)", `Day ${i}`, `${words} entry ${i}`, `${day} 21:00:00`);
      if (i % 3 === 0) await db.runAsync("INSERT INTO letters (kind, body, created_at) VALUES ('care_journal', ?, ?)", words, `${day} 22:00:00`);
      if (i % 7 === 0) await db.runAsync("INSERT INTO checkins (day, kind, data) VALUES (?, 'wellbeing', '{\"energy\":3,\"stress\":3,\"support\":3}')", day);
      if (i % 4 === 0) await db.runAsync("INSERT INTO events (title, kind, start_at) VALUES ('Appointment', 'selfcare', ?)", `${day}T15:00:00.000Z`);
    }
  });
  const count = async (t: string) => (await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM ${t}`))!.n;
  const results: string[] = [`fixture: ${await count('letters')} letters, ${await count('moods')} moods, ${await count('ritual_logs')} ritual ticks, ${await count('events')} events`];

  await timed('Letters first page (previews)', () => listLetters(db, { preview: true, limit: LETTER_PAGE + 1 }), results);
  await timed('Search across all entries', () => listLetters(db, { q: 'entry 17', preview: true, limit: LETTER_PAGE + 1 }), results);
  await timed('Open the oldest entry', () => getLetter(db, 1), results);
  await timed('Home', () => loadHome(db), results);
  await timed('Rituals', () => loadRituals(db), results);
  await timed('Joy', () => loadJoy(db), results);
  await timed('Care (all caregiving entries)', () => loadCare(db), results);
  await timed('Journey', () => loadJourney(db), results);
  const file = await timed('Export everything', () => exportAll(db), results);
  results.push(`backup file size: ${(file.length / 1024 / 1024).toFixed(1)} MB`);
  const fresh = testDb();
  await migrateDbIfNeeded(fresh);
  await timed('Restore it on a new phone', () => restoreAll(fresh, parseBackup(file)), results);
  console.log(results.join('\n'));
  expect(await count('letters')).toBeGreaterThan(days);
}, 120_000);
