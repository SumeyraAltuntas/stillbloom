import type { SQLiteDatabase } from 'expo-sqlite';

export type LetterKind = 'journal' | 'affirmation' | 'letter' | 'open_when' | 'note' | 'care_journal';

export type Letter = {
  id: number;
  kind: LetterKind;
  title: string | null;
  body: string;
  open_when: string | null;
  created_at: string; // SQLite UTC "YYYY-MM-DD HH:MM:SS"
  updated_at: string;
};

export const letterKinds: { key: Exclude<LetterKind, 'care_journal'>; label: string; plural: string; prompt: string }[] = [
  { key: 'journal', label: 'Journal', plural: 'Journal', prompt: 'What is on your mind today?' },
  { key: 'letter', label: 'Letter', plural: 'Letters', prompt: 'Dear me,' },
  { key: 'affirmation', label: 'Affirmation', plural: 'Affirmations', prompt: 'I am…' },
  { key: 'open_when', label: 'Open when…', plural: 'Open when', prompt: 'Write what you will need to hear.' },
  { key: 'note', label: 'Note', plural: 'Notes', prompt: 'A quick thought to keep.' },
];

export const openWhenTopics = [
  'exhausted',
  'overwhelmed',
  'I need encouragement',
  'I feel alone',
  'I’m proud of myself',
  'I can’t sleep',
  'I doubt myself',
];

export function kindLabel(k: LetterKind) {
  if (k === 'care_journal') return 'Caregiving journal';
  return letterKinds.find((x) => x.key === k)?.label ?? 'Note';
}

/** SQLite datetime('now') is UTC without a zone marker; make it a real Date. */
export function sqlDate(s: string) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return new Date(`${s}T12:00:00`); // a local day key
  return new Date(s.includes('T') ? s : `${s.replace(' ', 'T')}Z`);
}

export function stamp(s: string) {
  return sqlDate(s).toLocaleDateString(undefined, { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' });
}

function escapeLike(q: string) {
  return q.replace(/[\\%_]/g, (m) => `\\${m}`);
}

/** How many entries the Letters list shows at a time. */
export const LETTER_PAGE = 50;
/** Characters of each entry loaded for list previews; the full text loads when an entry opens. */
const PREVIEW_CHARS = 400;

export async function listLetters(
  db: SQLiteDatabase,
  opts: { kind?: LetterKind | null; q?: string; includeCare?: boolean; preview?: boolean; limit?: number },
) {
  const where: string[] = [];
  const args: (string | number)[] = [];
  if (opts.kind) {
    where.push('kind = ?');
    args.push(opts.kind);
  } else if (!opts.includeCare) {
    where.push("kind != 'care_journal'");
  }
  const q = opts.q?.trim();
  if (q) {
    where.push("(title LIKE ? ESCAPE '\\' OR body LIKE ? ESCAPE '\\' OR open_when LIKE ? ESCAPE '\\')");
    const like = `%${escapeLike(q)}%`;
    args.push(like, like, like);
  }
  // Search always covers the full text; previews just keep the list light after years of writing.
  const columns = opts.preview ? `id, kind, title, substr(body, 1, ${PREVIEW_CHARS}) AS body, open_when, created_at, updated_at` : '*';
  if (opts.limit != null) args.push(opts.limit);
  return db.getAllAsync<Letter>(
    `SELECT ${columns} FROM letters ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY created_at DESC, id DESC${opts.limit != null ? ' LIMIT ?' : ''}`,
    ...args,
  );
}

export async function getLetter(db: SQLiteDatabase, id: number) {
  return db.getFirstAsync<Letter>('SELECT * FROM letters WHERE id = ?', id);
}

export type LetterDraft = { id?: number; kind: LetterKind; title: string; body: string; openWhen: string };

export function validateLetter(d: LetterDraft): string | null {
  if (!d.body.trim()) return d.kind === 'affirmation' ? 'Write your affirmation first.' : 'Write a few words first.';
  if (d.body.length > 20000) return 'This entry is very long. Try splitting it into two.';
  if (d.title.length > 120) return 'Keep the title under 120 characters.';
  if (d.kind === 'open_when' && !d.openWhen.trim()) return 'Choose when this letter should be opened.';
  return null;
}

export async function saveLetter(db: SQLiteDatabase, d: LetterDraft): Promise<number> {
  const openWhen = d.kind === 'open_when' ? d.openWhen.trim() : null;
  const title = d.kind === 'open_when' ? `Open when ${openWhen}` : d.title.trim() || null;
  if (d.id != null) {
    await db.runAsync(
      "UPDATE letters SET kind = ?, title = ?, body = ?, open_when = ?, updated_at = datetime('now') WHERE id = ?",
      d.kind, title, d.body.trim(), openWhen, d.id,
    );
    return d.id;
  }
  const r = await db.runAsync('INSERT INTO letters (kind, title, body, open_when) VALUES (?, ?, ?, ?)', d.kind, title, d.body.trim(), openWhen);
  return r.lastInsertRowId;
}

export async function deleteLetter(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM letters WHERE id = ?', id);
}

// Favorite affirmations from the app's library, stored as a small list of ids.
export async function getFavorites(db: SQLiteDatabase): Promise<string[]> {
  const r = await db.getFirstAsync<{ value: string | null }>("SELECT value FROM settings WHERE key = 'fav_affirmations'");
  try {
    return r?.value ? (JSON.parse(r.value) as string[]) : [];
  } catch {
    return [];
  }
}

export async function toggleFavorite(db: SQLiteDatabase, id: string) {
  const favs = await getFavorites(db);
  const next = favs.includes(id) ? favs.filter((f) => f !== id) : [...favs, id];
  await db.runAsync(
    "INSERT INTO settings (key, value) VALUES ('fav_affirmations', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    JSON.stringify(next),
  );
  return next;
}

// --- Unsaved drafts ------------------------------------------------------------------------------
// If iOS closes the app while someone is mid-entry, their words are kept here (on this iPhone, in
// the same private database) and offered back next time. One draft at a time is enough.

const DRAFT_KEY = 'letter_draft';
type StoredDraft = { key: string; draft: LetterDraft };

/** Which entry a draft belongs to: an existing entry, or a new one of a given kind. */
export function draftKey(id: number | 'new', kind: LetterKind) {
  return id === 'new' ? `new:${kind}` : `id:${id}`;
}

export async function saveDraft(db: SQLiteDatabase, key: string, draft: LetterDraft) {
  await db.runAsync(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    DRAFT_KEY,
    JSON.stringify({ key, draft } satisfies StoredDraft),
  );
}

export async function loadDraft(db: SQLiteDatabase, key: string): Promise<LetterDraft | null> {
  const row = await db.getFirstAsync<{ value: string | null }>('SELECT value FROM settings WHERE key = ?', DRAFT_KEY);
  if (!row?.value) return null;
  try {
    const stored = JSON.parse(row.value) as StoredDraft;
    const d = stored?.draft;
    const valid = d && typeof d.body === 'string' && typeof d.title === 'string' && typeof d.openWhen === 'string' && typeof d.kind === 'string';
    return stored.key === key && valid ? d : null;
  } catch {
    return null;
  }
}

export async function clearDraft(db: SQLiteDatabase) {
  await db.runAsync('DELETE FROM settings WHERE key = ?', DRAFT_KEY);
}
