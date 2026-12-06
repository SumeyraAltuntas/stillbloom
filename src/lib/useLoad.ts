import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useKindNote } from '@/components/KindNote';

type Mutation = (db: SQLiteDatabase) => Promise<unknown>;

/**
 * Loads a screen's data from the local database whenever the screen comes into focus,
 * and gives it one safe way to change that data: `act`.
 */
export function useLoad<T>(loader: (db: SQLiteDatabase) => Promise<T>) {
  const db = useSQLiteContext();
  const note = useKindNote();
  const loaderRef = useRef(loader);
  useLayoutEffect(() => {
    loaderRef.current = loader;
  });
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setData(await loaderRef.current(db));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong loading your data.');
    }
  }, [db]);

  /**
   * Runs a change, then refreshes the screen. If the change fails, it says so gently
   * instead of failing silently. Resolves to whether it worked.
   */
  const act = useCallback(
    async (mutation: Mutation): Promise<boolean> => {
      try {
        await mutation(db);
        await reload();
        return true;
      } catch {
        note.show('That didn’t save. Please try again.');
        return false;
      }
    },
    [db, reload, note],
  );

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { db, data, error, reload, act };
}
