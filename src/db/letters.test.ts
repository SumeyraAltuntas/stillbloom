import { expect, test } from '@jest/globals';
import { testDb } from '@/test/sqlite';
import { migrateDbIfNeeded } from './migrate';
import { clearDraft, draftKey, listLetters, loadDraft, saveDraft, saveLetter, validateLetter } from './letters';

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

test('the list loads previews in pages, while search still covers the full text', async () => {
  const db = testDb();
  await migrateDbIfNeeded(db);
  const long = 'a'.repeat(1000) + ' hidden-word';
  await saveLetter(db, { kind: 'journal', title: '', body: long, openWhen: '' });
  for (let i = 0; i < 5; i++) await saveLetter(db, { kind: 'journal', title: '', body: `entry ${i}`, openWhen: '' });

  const page = await listLetters(db, { preview: true, limit: 3 });
  expect(page).toHaveLength(3);
  const found = await listLetters(db, { q: 'hidden-word', preview: true });
  expect(found).toHaveLength(1);
  expect(found[0].body.length).toBe(400);
});

test('unsaved words are kept for the right entry until cleared', async () => {
  const db = testDb();
  await migrateDbIfNeeded(db);
  const words = { kind: 'journal' as const, title: 'Tuesday', body: 'half a thought', openWhen: '' };
  await saveDraft(db, draftKey('new', 'journal'), words);
  expect(await loadDraft(db, draftKey('new', 'journal'))).toEqual(words);
  expect(await loadDraft(db, draftKey(4, 'journal'))).toBeNull(); // not offered on another entry
  await clearDraft(db);
  expect(await loadDraft(db, draftKey('new', 'journal'))).toBeNull();
});
