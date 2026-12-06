import { useSyncExternalStore } from 'react';

/** Tracks whether the opening sunrise has finished, so the welcome can wait for it. */
let introDone = false;
const listeners = new Set<() => void>();

export function finishIntro() {
  if (introDone) return;
  introDone = true;
  listeners.forEach((l) => l());
}

export function isIntroDone() {
  return introDone;
}

export function useIntroDone() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => introDone,
  );
}
