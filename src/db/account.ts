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

/** Everything Ma stores, as one JSON document. */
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

/** Permanently erases every record on this phone. */
export async function eraseAll(db: SQLiteDatabase) {
  await db.withTransactionAsync(async () => {
    // children first so foreign keys are satisfied
    for (const t of ['ritual_logs', 'events', 'joy_items', 'rituals', 'moods', 'daily_stats', 'letters', 'care_tasks', 'contacts', 'checkins', 'boundaries', 'settings']) {
      await db.execAsync(`DELETE FROM ${t}`);
    }
  });
  await db.execAsync('VACUUM');
}
