import { expect, test } from '@jest/globals';
import { testDb } from '@/test/sqlite';
import { migrateDbIfNeeded } from './migrate';
import { listLetters, saveLetter, validateLetter } from './letters';

test('search treats % and _ as plain characters', async () => {
  const db = testDb();
  await migrateDbIfNeeded(db);
  await saveLetter(db, { kind: 'journal', title: '', body: 'saved 100% of it', openWhen: '' });
  await saveLetter(db, { kind: 'journal', title: '', body: 'saved 100 of it', openWhen: '' });
  const found = await listLetters(db, { q: '100%' });
  expect(found.map((l) => l.body)).toEqual(['saved 100% of it']);
});

test('the caregiving journal stays out of Letters', async () => {
  const db = testDb();
  await migrateDbIfNeeded(db);
  await db.runAsync("INSERT INTO letters (kind, body) VALUES ('care_journal', 'private care note')");
  expect(await listLetters(db, {})).toHaveLength(0);
});

test('an empty entry is not saved', () => {
  expect(validateLetter({ kind: 'journal', title: '', body: '   ', openWhen: '' })).not.toBeNull();
  expect(validateLetter({ kind: 'journal', title: '', body: 'hello', openWhen: '' })).toBeNull();
});
