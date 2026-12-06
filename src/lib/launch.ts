import { useSyncExternalStore } from 'react';

/**
 * Tracks what the welcome moment waits for: the opening sunrise to finish,
 * and the app to be unlocked (when app lock is on).
 */
let introDone = false;
let locked = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

export function finishIntro() {
  if (introDone) return;
  introDone = true;
  notify();
}

export function isIntroDone() {
  return introDone;
}

export function setLocked(value: boolean) {
  if (locked === value) return;
  locked = value;
  notify();
}

/** True once the intro is over and nothing is locked, so the breathing welcome can begin. */
export function useWelcomeReady() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => introDone && !locked,
  );
}
