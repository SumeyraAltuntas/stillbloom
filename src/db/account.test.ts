import { describe, expect, test } from '@jest/globals';
import { testDb } from '@/test/sqlite';
import { BACKUP_LIMITS, BackupError, eraseAll, exportAll, parseBackup, restoreAll } from './account';
import { migrateDbIfNeeded } from './migrate';
import { saveLetter } from './letters';

async function freshDb() {
  const db = testDb();
  await migrateDbIfNeeded(db);
  return db;
}
const letters = async (db: Awaited<ReturnType<typeof freshDb>>) =>
  (await db.getAllAsync<{ body: string }>('SELECT body FROM letters ORDER BY id')).map((l) => l.body);

describe('eraseAll', () => {
  test('removes every record', async () => {
    const db = await freshDb();
    await saveLetter(db, { kind: 'journal', title: '', body: 'private words', openWhen: '' });
    await eraseAll(db);
    for (const t of ['letters', 'rituals', 'joy_items', 'settings', 'moods', 'checkins']) {
      expect((await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM ${t}`))!.n).toBe(0);
    }
  });
});

describe('backup and restore', () => {
  test('a backup restores everything exactly, on another phone', async () => {
    const a = await freshDb();
    await saveLetter(a, { kind: 'journal', title: 'Dear me', body: 'I am proud of you', openWhen: '' });
    await a.runAsync("INSERT INTO settings (key, value) VALUES ('name', 'Sam')");
    const file = await exportAll(a);

    const b = await freshDb();
    await saveLetter(b, { kind: 'journal', title: '', body: 'old phone entry', openWhen: '' });
    await restoreAll(b, parseBackup(file));

    for (const t of ['letters', 'rituals', 'joy_items', 'settings']) {
      expect(await b.getAllAsync(`SELECT * FROM ${t} ORDER BY rowid`)).toEqual(await a.getAllAsync(`SELECT * FROM ${t} ORDER BY rowid`));
    }
    expect(await letters(b)).not.toContain('old phone entry');
  });

  test('the summary counts what is inside', async () => {
    const a = await freshDb();
    await saveLetter(a, { kind: 'journal', title: '', body: 'one', openWhen: '' });
    const backup = parseBackup(await exportAll(a));
    expect(backup.counts.entries).toBe(1);
    expect(backup.exportedAt).not.toBeNull();
  });

  test('a crafted column name cannot change the database', async () => {
    const a = await freshDb();
    const doc = JSON.parse(await exportAll(a));
    doc.letters.push({ kind: 'journal', body: 'x', 'title") VALUES (1); DROP TABLE letters; --': 'evil' });
    const b = await freshDb();
    await restoreAll(b, parseBackup(JSON.stringify(doc)));
    expect(await letters(b)).toEqual(['x']);
  });

  test('a damaged backup leaves the current data untouched', async () => {
    const db = await freshDb();
    await saveLetter(db, { kind: 'journal', title: '', body: 'keep me', openWhen: '' });
    const doc = JSON.parse(await exportAll(db));
    doc.ritual_logs = [{ ritual_id: 99999, day: '2026-01-01' }]; // points at a ritual that doesn't exist
    await expect(restoreAll(db, parseBackup(JSON.stringify(doc)))).rejects.toThrow();
    expect(await letters(db)).toEqual(['keep me']);
  });

  test.each([
    ['not JSON', 'hello'],
    ['another app', JSON.stringify({ hello: 'world' })],
    ['a list', '[]'],
    ['nested values', JSON.stringify({ format: 'stillbloom-backup', letters: [{ body: { nested: true } }], settings: [] })],
  ])('rejects %s with a friendly message', (_name, text) => {
    expect(() => parseBackup(text)).toThrow(BackupError);
  });

  test('refuses a backup from a newer version of the app', () => {
    const text = JSON.stringify({ format: 'stillbloom-backup', schema: 999, letters: [], settings: [] });
    expect(() => parseBackup(text)).toThrow(/newer version/);
  });
});

describe('backup limits', () => {
  const base = { format: 'stillbloom-backup', schema: 5, settings: [] as unknown[], letters: [] as unknown[] };
  test('refuses an oversized value', () => {
    const doc = { ...base, letters: [{ kind: 'journal', body: 'x'.repeat(BACKUP_LIMITS.valueChars + 1) }] };
    expect(() => parseBackup(JSON.stringify(doc))).toThrow(BackupError);
  });
  test('refuses too many rows', () => {
    const doc = { ...base, moods: Array.from({ length: BACKUP_LIMITS.rowsPerTable + 1 }, () => ({})) };
    expect(() => parseBackup(JSON.stringify(doc))).toThrow(/larger than/);
  });
});
