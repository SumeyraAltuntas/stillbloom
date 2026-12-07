import { useSyncExternalStore } from 'react';
import type { SQLiteDatabase } from 'expo-sqlite';
import * as LocalAuthentication from 'expo-local-authentication';
import { BRAND } from '@/content/brand';
import { clearSetting, getSetting, setSetting } from '@/db/home';

const KEY = 'app_lock';

// Whether app lock is on: null until read from the database.
let enabled: boolean | null = null;
const listeners = new Set<() => void>();

function publish(value: boolean) {
  enabled = value;
  listeners.forEach((l) => l());
}

export function useAppLockEnabled() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => enabled,
  );
}

/** Reads the setting into memory and returns it. */
export async function loadAppLock(db: SQLiteDatabase) {
  const on = (await getSetting(db, KEY)) === '1';
  publish(on);
  return on;
}

export async function saveAppLock(db: SQLiteDatabase, on: boolean) {
  if (on) await setSetting(db, KEY, '1');
  else await clearSetting(db, KEY);
  publish(on);
}

/** App lock needs at least a device passcode. */
export async function canLock() {
  return (await LocalAuthentication.getEnrolledLevelAsync()) !== LocalAuthentication.SecurityLevel.NONE;
}

/** "Face ID", "Touch ID" or "passcode", for labels. */
export async function lockMethodName() {
  const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
  const enrolled = await LocalAuthentication.isEnrolledAsync();
  if (enrolled && types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) return 'Face ID';
  if (enrolled && types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) return 'Touch ID';
  return 'passcode';
}

/** Asks the iPhone to confirm it's the owner (Face ID, Touch ID, or the passcode as a fallback). */
export async function verifyOwner(reason = `Unlock ${BRAND.name}`) {
  const result = await LocalAuthentication.authenticateAsync({ promptMessage: reason, cancelLabel: 'Cancel', disableDeviceFallback: false });
  return result.success;
}

// --- What the lock screen shows right now -------------------------------------------------------
// Shared so the same cover can be drawn in the main window and inside any open sheet, which iOS
// shows in a separate window above the app.

export type Shield = { visible: boolean; locked: boolean };
let shield: Shield = { visible: false, locked: false };
let unlockHandler: () => void = () => {};
const shieldListeners = new Set<() => void>();

export function setShield(next: Shield, onUnlock: () => void) {
  unlockHandler = onUnlock;
  if (next.visible === shield.visible && next.locked === shield.locked) return;
  shield = next;
  shieldListeners.forEach((l) => l());
}

export function useShield() {
  return useSyncExternalStore(
    (cb) => {
      shieldListeners.add(cb);
      return () => shieldListeners.delete(cb);
    },
    () => shield,
  );
}

export function requestUnlock() {
  unlockHandler();
}
