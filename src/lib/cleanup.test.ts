import { beforeEach, expect, jest, test } from '@jest/globals';
import { testDb } from '@/test/sqlite';
import { migrateDbIfNeeded } from '@/db/migrate';
import { eraseAll } from '@/db/account';
import { getSetting } from '@/db/home';

// Stand-ins for the iPhone's notification and file APIs, so failures can be simulated.
const mockCancelAll = jest.fn<() => Promise<void>>();
const mockDismissAll = jest.fn<() => Promise<void>>();
const mockDeleted: string[] = [];
jest.mock('expo-notifications', () => ({
  cancelAllScheduledNotificationsAsync: () => mockCancelAll(),
  dismissAllNotificationsAsync: () => mockDismissAll(),
}));
jest.mock('expo-file-system', () => {
  class File {
    name: string;
    constructor(n: string) {
      this.name = n;
    }
    delete() {
      mockDeleted.push(this.name);
    }
  }
  class Directory {
    name: string;
    constructor(n: string) {
      this.name = n;
    }
    delete() {
      mockDeleted.push(`${this.name}/`);
    }
  }
  const cache = { list: () => [new File('Stillbloom backup 2026-12-06.json'), new File('unrelated.png'), new Directory('DocumentPicker')] };
  return { File, Directory, Paths: { cache } };
});

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { cleanUpAfterErase, finishPendingCleanup } = require('./cleanup') as typeof import('./cleanup');

beforeEach(() => {
  mockCancelAll.mockReset().mockResolvedValue(undefined);
  mockDismissAll.mockReset().mockResolvedValue(undefined);
  mockDeleted.length = 0;
});

test('erase clears upcoming and delivered reminders and temporary backup files', async () => {
  const db = testDb();
  await migrateDbIfNeeded(db);
  await eraseAll(db);
  expect(await cleanUpAfterErase(db)).toBe(true);
  expect(mockCancelAll).toHaveBeenCalled();
  expect(mockDismissAll).toHaveBeenCalled();
  expect(mockDeleted).toEqual(['Stillbloom backup 2026-12-06.json', 'DocumentPicker/']); // never unrelated files
});

test('if cleanup fails after the erase committed, it is reported and finished on the next launch', async () => {
  const db = testDb();
  await migrateDbIfNeeded(db);
  await eraseAll(db);
  mockDismissAll.mockRejectedValueOnce(new Error('notification center busy'));
  expect(await cleanUpAfterErase(db)).toBe(false); // the screen tells the person what happened
  expect(await getSetting(db, 'device_cleanup_pending')).toBe('1');

  await finishPendingCleanup(db); // next launch
  expect(mockDismissAll).toHaveBeenCalledTimes(2);
  expect(await getSetting(db, 'device_cleanup_pending')).toBeNull();
});
