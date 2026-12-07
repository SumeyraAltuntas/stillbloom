import type { SQLiteDatabase } from 'expo-sqlite';
import * as Notifications from 'expo-notifications';
import { Directory, File, Paths } from 'expo-file-system';
import { BRAND } from '@/content/brand';
import { clearSetting, getSetting, setSetting } from '@/db/home';

// Things outside the database that can hold private information: reminders (scheduled and
// already delivered) and temporary files the app created for backups.

const PENDING_KEY = 'device_cleanup_pending';

/** Removes temporary backup files from the app's cache (normally deleted right after sharing). */
export function removeTemporaryFiles() {
  for (const item of Paths.cache.list()) {
    if (item instanceof File && item.name.startsWith(`${BRAND.name} backup`) && item.name.endsWith('.json')) item.delete();
    // Copies the document picker made when choosing a backup to restore.
    if (item instanceof Directory && item.name === 'DocumentPicker') item.delete();
  }
}

/** Clears every reminder and temporary file. Throws if any part fails. */
export async function clearDeviceLeftovers() {
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
  removeTemporaryFiles();
}

/**
 * After an erase: clear reminders and temporary files. If that doesn't finish, remember it,
 * so it's retried the next time the app opens. Resolves to whether everything was cleared.
 */
export async function cleanUpAfterErase(db: SQLiteDatabase): Promise<boolean> {
  try {
    await clearDeviceLeftovers();
    await clearSetting(db, PENDING_KEY);
    return true;
  } catch {
    await setSetting(db, PENDING_KEY, '1').catch(() => {});
    return false;
  }
}

/** On launch: finish any cleanup an earlier erase couldn't, and tidy stale temporary files. */
export async function finishPendingCleanup(db: SQLiteDatabase) {
  try {
    removeTemporaryFiles();
  } catch {
    // nothing private is lost by trying again next time
  }
  if ((await getSetting(db, PENDING_KEY)) !== '1') return;
  await cleanUpAfterErase(db);
}
