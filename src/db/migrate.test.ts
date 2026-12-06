import { describe, expect, test } from '@jest/globals';
import { testDb } from '@/test/sqlite';
import { DATABASE_VERSION, migrateDbIfNeeded } from './migrate';

const count = async (db: ReturnType<typeof testDb>, table: string) =>
  (await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table}`))!.n;

describe('migrateDbIfNeeded', () => {
  test('a fresh install gets the latest schema and starter content', async () => {
    const db = testDb();
    await migrateDbIfNeeded(db);
    expect((await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))!.user_version).toBe(DATABASE_VERSION);
    expect(await count(db, 'rituals')).toBeGreaterThan(0);
    expect(await count(db, 'joy_items')).toBeGreaterThan(0);
  });

  test('sample joys are only ideas: nothing is put on the calendar', async () => {
    const db = testDb();
    await migrateDbIfNeeded(db);
    expect(await count(db, 'events')).toBe(0);
    expect(await count(db, "joy_items WHERE status != 'idea'")).toBe(0);
  });

  test('running again changes nothing (no duplicate starter content)', async () => {
    const db = testDb();
    await migrateDbIfNeeded(db);
    const rituals = await count(db, 'rituals');
    await migrateDbIfNeeded(db);
    expect(await count(db, 'rituals')).toBe(rituals);
  });

  test('an interrupted first launch leaves nothing half-done', async () => {
    const db = testDb();
    // Fail partway through setup by breaking one of the inserts.
    const realRun = db.runAsync.bind(db);
    let calls = 0;
    db.runAsync = (async (sql: string, ...args: unknown[]) => {
      if (++calls === 5) throw new Error('app closed');
      return realRun(sql, ...(args as never[]));
    }) as typeof db.runAsync;
    await expect(migrateDbIfNeeded(db)).rejects.toThrow('app closed');
    expect((await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))!.user_version).toBe(0);
    expect((await db.getFirstAsync<{ n: number }>("SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table'"))!.n).toBe(0);
  });
});
