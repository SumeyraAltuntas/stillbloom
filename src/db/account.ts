import type { SQLiteDatabase } from 'expo-sqlite';
import { BRAND } from '@/content/brand';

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

/** Everything the app stores, as one JSON document. */
export async function exportAll(db: SQLiteDatabase) {
  const out: Record<string, unknown> = {
    app: BRAND.name,
    exported_at: new Date().toISOString(),
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
  for (const t of TABLES) {
    out[t] = await db.getAllAsync(`SELECT * FROM ${t}`);
  }
  return JSON.stringify(out, null, 2);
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
