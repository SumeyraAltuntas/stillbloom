import type { SQLiteDatabase } from 'expo-sqlite';
import { addDays } from '@/lib/dates';

const DATABASE_VERSION = 4;

// Everything lives in a single on-device SQLite file. Nothing is sent anywhere.
const SCHEMA_V1 = `
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT
);

CREATE TABLE IF NOT EXISTS rituals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  period TEXT NOT NULL CHECK (period IN ('morning','afternoon','evening')),
  category TEXT NOT NULL DEFAULT 'personal',
  sort INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- One row per ritual per local day. A new day simply has no rows yet, so rituals "reset" naturally.
CREATE TABLE IF NOT EXISTS ritual_logs (
  ritual_id INTEGER NOT NULL REFERENCES rituals(id) ON DELETE CASCADE,
  day TEXT NOT NULL,
  completed_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (ritual_id, day)
);

CREATE TABLE IF NOT EXISTS moods (
  day TEXT PRIMARY KEY NOT NULL,
  mood INTEGER NOT NULL CHECK (mood BETWEEN 1 AND 5),
  note TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS joy_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'idea' CHECK (status IN ('idea','planned','completed','postponed')),
  notes TEXT,
  cost REAL,
  memory TEXT,
  completed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('personal','selfcare','joy','caregiving','rest','important')),
  start_at TEXT NOT NULL,           -- ISO 8601 UTC
  end_at TEXT,
  notes TEXT,
  joy_item_id INTEGER REFERENCES joy_items(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_events_start ON events(start_at);

CREATE TABLE IF NOT EXISTS letters (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL CHECK (kind IN ('journal','affirmation','letter','open_when','note','care_journal')),
  title TEXT,
  body TEXT NOT NULL,
  open_when TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Care & Balance: care-recipient tasks are kept separate from your own wellbeing data.
CREATE TABLE IF NOT EXISTS care_tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  recipient TEXT,
  due_at TEXT,
  done INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  role TEXT,
  phone TEXT,
  is_backup INTEGER NOT NULL DEFAULT 0,
  notes TEXT
);

CREATE TABLE IF NOT EXISTS checkins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  day TEXT NOT NULL,
  kind TEXT NOT NULL,               -- 'everyone_first' | 'wellbeing' | 'weekly_review' | ...
  data TEXT,                        -- JSON
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`;

// v2: simple daily tracking (water glasses, hours slept)
const SCHEMA_V2 = `
CREATE TABLE IF NOT EXISTS daily_stats (
  day TEXT PRIMARY KEY NOT NULL,
  water INTEGER NOT NULL DEFAULT 0,
  sleep_hours REAL
);
`;

// v3: personal boundary reminders
const SCHEMA_V3 = `
CREATE TABLE IF NOT EXISTS boundaries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  text TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`;

export async function migrateDbIfNeeded(db: SQLiteDatabase) {
  // Connection settings. These can't run inside a transaction, so they come first.
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const from = row?.user_version ?? 0;
  if (from >= DATABASE_VERSION) return;

  // All steps and the new version number commit together. If the app is closed halfway,
  // nothing is half-applied and the next launch simply starts over from `from`.
  await db.withTransactionAsync(async () => {
    let version = from;
    if (version === 0) {
      await db.execAsync(SCHEMA_V1);
      await seed(db);
      version = 1;
    }
    if (version === 1) {
      await db.execAsync(SCHEMA_V2);
      version = 2;
    }
    if (version === 2) {
      await db.execAsync(SCHEMA_V3);
    }
    // v4 moves sample letters into the library. Existing letters may have been personalized.
    await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
  });
}

async function seed(db: SQLiteDatabase) {
  const rituals: [string, string, string][] = [
    ['A glass of water on waking', 'morning', 'hydration'],
    ['Three slow breaths before the phone', 'morning', 'rest'],
    ['A nourishing breakfast', 'morning', 'meals'],
    ['Refill your water', 'afternoon', 'hydration'],
    ['A nourishing lunch, sitting down', 'afternoon', 'meals'],
    ['Ten minutes outside', 'afternoon', 'movement'],
    ['Screens down, lights low', 'evening', 'rest'],
    ['One line in your journal', 'evening', 'personal'],
    ['In bed by eleven', 'evening', 'sleep'],
  ];
  for (let i = 0; i < rituals.length; i++) {
    const [title, period, category] = rituals[i];
    await db.runAsync('INSERT INTO rituals (title, period, category, sort) VALUES (?, ?, ?, ?)', title, period, category, i);
  }

  const joy: [string, string, string][] = [
    ['Buy fresh flowers', 'Little Gifts', 'idea'],
    ['Visit a new café', 'Food & Dining', 'idea'],
    ['Try a pottery class', 'Creative Pursuits', 'planned'],
    ['Have a solo brunch', 'Food & Dining', 'idea'],
    ['Take a peaceful walk', 'Nature', 'idea'],
    ['Write a letter to myself', 'Creative Pursuits', 'idea'],
    ['Schedule a personal rest break', 'Beauty & Relaxation', 'planned'],
  ];
  const ids: Record<string, number> = {};
  for (const [title, category, status] of joy) {
    const r = await db.runAsync('INSERT INTO joy_items (title, category, status) VALUES (?, ?, ?)', title, category, status);
    ids[title] = r.lastInsertRowId;
  }

  const at = (daysFromNow: number, hour: number, minute = 0) => {
    const d = addDays(new Date(), daysFromNow);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
  };
  await db.runAsync(
    'INSERT INTO events (title, kind, start_at, joy_item_id) VALUES (?, ?, ?, ?)',
    'Personal rest break', 'rest', at(1, 15), ids['Schedule a personal rest break'],
  );
  await db.runAsync(
    'INSERT INTO events (title, kind, start_at, joy_item_id) VALUES (?, ?, ?, ?)',
    'Pottery class', 'joy', at(5, 10, 30), ids['Try a pottery class'],
  );

  // Ready-written letters now live in the app's library (src/content/library.ts).
}
