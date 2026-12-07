import type { SQLiteDatabase } from 'expo-sqlite';
import { BRAND } from '@/content/brand';
import { DATABASE_VERSION } from './migrate';

const TABLES = [
  'settings',
  'rituals',
  'ritual_logs',
  'moods',
  'daily_stats',
  'joy_items',
  'events',
  'letters',
  'care_tasks',
  'contacts',
  'checkins',
  'boundaries',
] as const;

type Table = (typeof TABLES)[number];
type Row = Record<string, string | number | null>;

/** Marks a file as one of our backups, so restore can recognise it. */
const BACKUP_FORMAT = 'stillbloom-backup';

/** Everything the app stores, as one JSON document. Read in one transaction, so it's a consistent snapshot. */
export async function exportAll(db: SQLiteDatabase) {
  const out: Record<string, unknown> = {
    format: BACKUP_FORMAT,
    schema: DATABASE_VERSION,
    app: BRAND.name,
    exported_at: new Date().toISOString(),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
  await db.withTransactionAsync(async () => {
    for (const t of TABLES) {
      out[t] = await db.getAllAsync(`SELECT * FROM ${t}`);
    }
  });
  return JSON.stringify(out, null, 2);
}

export type Backup = {
  exportedAt: string | null;
  tables: Record<Table, Row[]>;
  /** A friendly summary for the confirmation step. */
  counts: { entries: number; moods: number; rituals: number; joys: number };
};

export class BackupError extends Error {}

/** Limits far above any real journal, so a damaged or unrelated file can't overwhelm the phone. */
export const BACKUP_LIMITS = { bytes: 50 * 1024 * 1024, rowsPerTable: 200_000, valueChars: 100_000 } as const;

/**
 * Checks that a file is a backup this app can restore, without changing anything.
 * Only known tables, plain values and objects are accepted.
 */
export function parseBackup(text: string): Backup {
  if (text.length > BACKUP_LIMITS.bytes) throw new BackupError('This file is too large to be a backup from this app.');
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BackupError('This file isn’t a backup we can read.');
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new BackupError('This file isn’t a backup we can read.');
  const doc = raw as Record<string, unknown>;
  // Backups made before the format marker existed still have every table, so accept those too.
  const looksLikeOurs = doc.format === BACKUP_FORMAT || (Array.isArray(doc.letters) && Array.isArray(doc.settings));
  if (!looksLikeOurs) throw new BackupError('This file isn’t a backup from this app.');
  if (typeof doc.schema === 'number' && doc.schema > DATABASE_VERSION) {
    throw new BackupError('This backup was made with a newer version of the app. Please update the app first.');
  }

  const tables = {} as Record<Table, Row[]>;
  for (const t of TABLES) {
    const rows = doc[t] ?? [];
    if (!Array.isArray(rows)) throw new BackupError('This backup looks damaged.');
    if (rows.length > BACKUP_LIMITS.rowsPerTable) throw new BackupError('This backup is larger than the app can restore.');
    tables[t] = rows.map((r) => {
      if (!r || typeof r !== 'object' || Array.isArray(r)) throw new BackupError('This backup looks damaged.');
      for (const v of Object.values(r)) {
        if (v !== null && typeof v !== 'string' && typeof v !== 'number') throw new BackupError('This backup looks damaged.');
        if (typeof v === 'string' && v.length > BACKUP_LIMITS.valueChars) throw new BackupError('This backup looks damaged.');
        if (typeof v === 'number' && !Number.isFinite(v)) throw new BackupError('This backup looks damaged.');
      }
      return r as Row;
    });
  }
  return {
    exportedAt: typeof doc.exported_at === 'string' ? doc.exported_at : null,
    tables,
    counts: {
      entries: tables.letters.length,
      moods: tables.moods.length,
      rituals: tables.rituals.length,
      joys: tables.joy_items.length,
    },
  };
}

/**
 * Replaces everything on this phone with a backup, all or nothing:
 * if any row can't be restored, the current data stays exactly as it was.
 */
export async function restoreAll(db: SQLiteDatabase, backup: Backup) {
  await db.withTransactionAsync(async () => {
    for (const t of ERASE_ORDER) {
      await db.execAsync(`DELETE FROM ${t}`);
    }
    // Parents before children, so links between records stay intact.
    for (const t of [...ERASE_ORDER].reverse()) {
      // Column names come from the file, so only columns that really exist in this table are used.
      const columns = new Set((await db.getAllAsync<{ name: string }>(`PRAGMA table_info(${t})`)).map((c) => c.name));
      for (const row of backup.tables[t]) {
        const keys = Object.keys(row).filter((k) => columns.has(k));
        if (keys.length === 0) continue;
        await db.runAsync(
          `INSERT INTO ${t} (${keys.map((k) => `"${k}"`).join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`,
          ...keys.map((k) => row[k]),
        );
      }
    }
  });
}

/** Children first, so foreign keys are satisfied while deleting. */
const ERASE_ORDER = ['ritual_logs', 'events', 'joy_items', 'rituals', 'moods', 'daily_stats', 'letters', 'care_tasks', 'contacts', 'checkins', 'boundaries', 'settings'] as const;

/**
 * Permanently erases every record on this phone.
 * Resolves once the records are gone; throws only if nothing was erased.
 */
export async function eraseAll(db: SQLiteDatabase) {
  await db.withTransactionAsync(async () => {
    for (const t of ERASE_ORDER) {
      await db.execAsync(`DELETE FROM ${t}`);
    }
  });
  // The records are gone at this point. Also scrub leftovers from the file itself;
  // if this tidy-up fails, the erase has still happened.
  try {
    await db.execAsync('PRAGMA wal_checkpoint(TRUNCATE); VACUUM; PRAGMA wal_checkpoint(TRUNCATE);');
  } catch {
    // best effort
  }
}
