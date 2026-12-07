import { describe, expect, test } from '@jest/globals';
import { testDb } from '@/test/sqlite';
import { DATABASE_VERSION, migrateDbIfNeeded, SCHEMA_V1, SCHEMA_V2, SCHEMA_V3 } from './migrate';
import { saveCheckin } from './care';
import { dayKey } from '@/lib/dates';

/** Builds a database exactly as an older app version left it, with someone's real-looking data. */
async function oldInstall(version: number) {
  const db = testDb();
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await db.execAsync(SCHEMA_V1);
  if (version >= 2) await db.execAsync(SCHEMA_V2);
  if (version >= 3) await db.execAsync(SCHEMA_V3);
  await db.runAsync("INSERT INTO settings (key, value) VALUES ('name', 'Sam'), ('reminders', '{\"water\":{\"on\":true}}')");
  await db.runAsync("INSERT INTO rituals (id, title, period, category, sort) VALUES (7, 'My own tea ritual', 'evening', 'rest', 3)");
  await db.runAsync("INSERT INTO ritual_logs (ritual_id, day, completed_at) VALUES (7, '2026-01-02', '2026-01-02 21:00:00')");
  await db.runAsync("INSERT INTO moods (day, mood, note, updated_at) VALUES ('2026-01-02', 4, 'long day', '2026-01-02 22:00:00')");
  await db.runAsync("INSERT INTO letters (id, kind, title, body, created_at) VALUES (3, 'journal', 'Jan', 'my private words', '2026-01-02 20:00:00')");
  await db.runAsync("INSERT INTO joy_items (id, title, category, status) VALUES (5, 'Pottery', 'Creative Pursuits', 'planned')");
  await db.runAsync("INSERT INTO events (title, kind, start_at, joy_item_id) VALUES ('Pottery', 'joy', '2026-02-01T10:00:00Z', 5)");
  // two wellbeing answers on the same day, as older versions could leave behind
  await db.runAsync("INSERT INTO checkins (id, day, kind, data) VALUES (1, '2026-01-02', 'wellbeing', '{\"energy\":1,\"stress\":5,\"support\":1}')");
  await db.runAsync("INSERT INTO checkins (id, day, kind, data) VALUES (2, '2026-01-02', 'wellbeing', '{\"energy\":3,\"stress\":3,\"support\":3}')");
  await db.runAsync("INSERT INTO checkins (id, day, kind, data) VALUES (9, '2026-01-02', 'weekly_review', '{}')");
  if (version >= 2) await db.runAsync("INSERT INTO daily_stats (day, water, sleep_hours) VALUES ('2026-01-02', 6, 7.5)");
  if (version >= 3) await db.runAsync("INSERT INTO boundaries (text) VALUES ('No calls after 9')");
  await db.execAsync(`PRAGMA user_version = ${version}`);
  return db;
}

describe.each([1, 2, 3, 4])('upgrading from version %i', (from) => {
  test('keeps every entry, timestamp, link and setting', async () => {
    const db = await oldInstall(from);
    await migrateDbIfNeeded(db);
    expect((await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))!.user_version).toBe(DATABASE_VERSION);
    expect(await db.getFirstAsync('SELECT title, body, created_at FROM letters WHERE id = 3')).toEqual({ title: 'Jan', body: 'my private words', created_at: '2026-01-02 20:00:00' });
    expect(await db.getFirstAsync('SELECT mood, note, updated_at FROM moods')).toEqual({ mood: 4, note: 'long day', updated_at: '2026-01-02 22:00:00' });
    expect(await db.getFirstAsync('SELECT r.title, l.completed_at FROM ritual_logs l JOIN rituals r ON r.id = l.ritual_id')).toEqual({ title: 'My own tea ritual', completed_at: '2026-01-02 21:00:00' });
    expect(await db.getFirstAsync('SELECT j.title FROM events e JOIN joy_items j ON j.id = e.joy_item_id')).toEqual({ title: 'Pottery' });
    expect(await db.getAllAsync('SELECT key, value FROM settings ORDER BY key')).toEqual([
      { key: 'name', value: 'Sam' },
      { key: 'reminders', value: '{"water":{"on":true}}' },
    ]);
  });

  test('adds no starter content to an existing install', async () => {
    const db = await oldInstall(from);
    await migrateDbIfNeeded(db);
    expect((await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM rituals'))!.n).toBe(1);
  });

  test('folds duplicate wellbeing answers into the latest, keeping other check-ins', async () => {
    const db = await oldInstall(from);
    await migrateDbIfNeeded(db);
    expect(await db.getAllAsync("SELECT id, kind FROM checkins ORDER BY id")).toEqual([
      { id: 2, kind: 'wellbeing' },
      { id: 9, kind: 'weekly_review' },
    ]);
  });
});

test('after upgrading, the database itself refuses a second wellbeing answer for a day', async () => {
  const db = await oldInstall(4);
  await migrateDbIfNeeded(db);
  await expect(db.runAsync("INSERT INTO checkins (day, kind, data) VALUES ('2026-01-02', 'wellbeing', '{}')")).rejects.toThrow();
});

test('saving a wellbeing check-in twice updates it in place', async () => {
  const db = await oldInstall(4);
  await migrateDbIfNeeded(db);
  await saveCheckin(db, 'wellbeing', { energy: 2, stress: 2, support: 2 });
  await saveCheckin(db, 'wellbeing', { energy: 5, stress: 1, support: 5 });
  const rows = await db.getAllAsync<{ data: string }>("SELECT data FROM checkins WHERE kind = 'wellbeing' AND day = ?", dayKey());
  expect(rows.map((r) => JSON.parse(r.data))).toEqual([{ energy: 5, stress: 1, support: 5 }]);
});

test('an upgrade interrupted halfway can simply run again', async () => {
  const db = await oldInstall(2);
  const realExec = db.execAsync.bind(db);
  let failed = false;
  db.execAsync = (async (sql: string) => {
    if (!failed && sql.includes('checkins_one_wellbeing_per_day')) {
      failed = true;
      throw new Error('app closed');
    }
    return realExec(sql);
  }) as typeof db.execAsync;
  await expect(migrateDbIfNeeded(db)).rejects.toThrow('app closed');
  expect((await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))!.user_version).toBe(2);
  await migrateDbIfNeeded(db); // next launch
  expect((await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))!.user_version).toBe(DATABASE_VERSION);
  expect((await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM letters'))!.n).toBe(1);
});
