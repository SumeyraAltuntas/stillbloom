import { Alert } from 'react-native';
import type { SQLiteDatabase } from 'expo-sqlite';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { BRAND } from '@/content/brand';
import { BACKUP_LIMITS, BackupError, exportAll, parseBackup, restoreAll, type Backup } from '@/db/account';
import { loadAppLock } from '@/lib/appLock';
import { rescheduleAll } from '@/lib/reminders';

/** A small promise wrapper around a two-button iOS alert. */
function confirm(title: string, message: string, action: string, destructive = false): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
      { text: action, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
    ]);
  });
}

/**
 * Saves a backup file and opens the share sheet, so the person can keep it in Files or iCloud Drive.
 * Resolves to false if they changed their mind.
 */
export async function saveBackup(db: SQLiteDatabase): Promise<boolean> {
  const ok = await confirm(
    'Save a backup?',
    'The file holds everything in the app as readable text: your journal entries, moods and check-ins, and the names and phone numbers of people you’ve added. Keep it somewhere only you can open, like your own Files or iCloud Drive.',
    'Continue',
  );
  if (!ok) return false;

  const day = new Date().toISOString().slice(0, 10);
  const file = new File(Paths.cache, `${BRAND.name} backup ${day}.json`);
  try {
    if (file.exists) file.delete();
    file.create();
    await file.write(await exportAll(db));
    await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: `${BRAND.name} backup` });
  } finally {
    // The share sheet has made its own copy by now; don't leave private data lying in the cache.
    if (file.exists) file.delete();
  }
  return true;
}

function summary(b: Backup) {
  const when = b.exportedAt ? new Date(b.exportedAt).toLocaleDateString(undefined, { dateStyle: 'medium' }) : 'an earlier date';
  const { entries, moods, rituals, joys } = b.counts;
  return `This backup is from ${when}: ${entries} entries, ${moods} mood check-ins, ${rituals} rituals and ${joys} joys.`;
}

/**
 * Lets the person pick a backup file, shows what's in it, and restores it after they confirm.
 * Resolves to true once restored, false if they cancelled. Throws BackupError with a friendly message.
 */
export async function restoreBackup(db: SQLiteDatabase): Promise<boolean> {
  const picked = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'public.json', 'public.text'], copyToCacheDirectory: true });
  if (picked.canceled || !picked.assets?.length) return false;

  const file = new File(picked.assets[0].uri);
  let backup: Backup;
  try {
    // Check the size before reading, so a huge file is refused without loading it.
    if ((file.size ?? 0) > BACKUP_LIMITS.bytes) throw new BackupError('This file is too large to be a backup from this app.');
    backup = parseBackup(await file.text());
  } catch (e) {
    throw e instanceof BackupError ? e : new BackupError('We couldn’t open that file.');
  } finally {
    if (file.exists) file.delete();
  }

  const ok = await confirm(
    'Restore this backup?',
    `${summary(backup)}\n\nEverything in ${BRAND.name} on this phone right now will be replaced.`,
    'Restore',
    true,
  );
  if (!ok) return false;

  try {
    await restoreAll(db, backup);
  } catch {
    throw new BackupError('The backup couldn’t be restored, so nothing was changed.');
  }
  // Reminders and app lock follow the restored settings.
  await Promise.allSettled([rescheduleAll(db), loadAppLock(db)]);
  return true;
}

export { BackupError };
