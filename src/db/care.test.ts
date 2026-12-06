import { expect, test } from '@jest/globals';
import { testDb } from '@/test/sqlite';
import { migrateDbIfNeeded } from './migrate';
import { loadCare, saveCheckin } from './care';

test("a second wellbeing check-in replaces today's, never duplicates it", async () => {
  const db = testDb();
  await migrateDbIfNeeded(db);
  await saveCheckin(db, 'wellbeing', { energy: 2, stress: 4, support: 3 });
  await saveCheckin(db, 'wellbeing', { energy: 4, stress: 2, support: 5 });
  const rows = await db.getAllAsync("SELECT * FROM checkins WHERE kind = 'wellbeing'");
  expect(rows).toHaveLength(1);
  expect((await loadCare(db)).todayWellbeing).toEqual({ energy: 4, stress: 2, support: 5 });
});

test("a failed wellbeing save keeps today's earlier answer", async () => {
  const db = testDb();
  await migrateDbIfNeeded(db);
  await saveCheckin(db, 'wellbeing', { energy: 3, stress: 3, support: 3 });
  const realRun = db.runAsync.bind(db);
  db.runAsync = (async (sql: string, ...args: unknown[]) => {
    if (sql.startsWith('INSERT')) throw new Error('disk full');
    return realRun(sql, ...(args as never[]));
  }) as typeof db.runAsync;
  await expect(saveCheckin(db, 'wellbeing', { energy: 1, stress: 5, support: 1 })).rejects.toThrow();
  db.runAsync = realRun;
  expect((await loadCare(db)).todayWellbeing).toEqual({ energy: 3, stress: 3, support: 3 });
});

test('every caregiving journal entry is available, not just the newest three', async () => {
  const db = testDb();
  await migrateDbIfNeeded(db);
  for (let i = 0; i < 5; i++) await db.runAsync("INSERT INTO letters (kind, body) VALUES ('care_journal', ?)", `entry ${i}`);
  expect((await loadCare(db)).journal).toHaveLength(5);
});
