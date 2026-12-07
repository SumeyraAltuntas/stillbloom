import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useKindNote } from '@/components/KindNote';
import { dayKey } from '@/lib/dates';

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
  const latest = useRef(0);
  const loadedDay = useRef('');

  const reload = useCallback(async () => {
    // Only the newest request may update the screen, so a slow older load never overwrites fresh data.
    const request = ++latest.current;
    loadedDay.current = dayKey();
    try {
      const next = await loaderRef.current(db);
      if (request !== latest.current) return;
      setData(next);
      setError(null);
    } catch (e) {
      if (request !== latest.current) return;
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

  // Tab screens stay loaded in the background. If the app comes back on a new day (say, left open
  // overnight), refresh so nothing still shows yesterday as today.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && loadedDay.current && loadedDay.current !== dayKey()) reload();
    });
    return () => sub.remove();
  }, [reload]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  return { db, data, error, reload, act };
}
