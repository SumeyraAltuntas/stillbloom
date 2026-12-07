import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSQLiteContext } from 'expo-sqlite';
import { canLock, loadAppLock, requestUnlock, saveAppLock, setShield, useAppLockEnabled, useShield, verifyOwner } from '@/lib/appLock';
import { setLocked as shareLocked } from '@/lib/launch';
import { colors, space } from '@/theme';
import { useKindNote } from './KindNote';
import { Button, Txt } from './ui';
import { Wordmark } from './Wordmark';

/** How long the app can be away before it asks to unlock again. */
const LOCK_AFTER_MS = 60 * 1000;

/**
 * When app lock is on: asks for Face ID / passcode on launch and after time away, and hides
 * everything behind a plain cover in the app switcher. Renders nothing itself except the cover;
 * open sheets draw the same cover through <LockShield />.
 */
export function AppLock() {
  const db = useSQLiteContext();
  const kindNote = useKindNote();
  const enabled = useAppLockEnabled();
  const [locked, setLockedState] = useState(true); // hide everything until we know the setting
  const [cover, setCover] = useState(false);
  const authenticating = useRef(false);
  const backgroundAt = useRef(0);
  const enabledRef = useRef(enabled);

  const lock = useCallback((value: boolean) => {
    setLockedState(value);
    shareLocked(value);
  }, []);

  const unlock = useCallback(async () => {
    if (authenticating.current) return;
    authenticating.current = true;
    try {
      if (!(await canLock())) {
        // The iPhone no longer has a passcode, so it can never verify the owner. Rather than lock
        // someone out of their own journal, turn the lock off and say why.
        await saveAppLock(db, false);
        lock(false);
        setCover(false);
        kindNote.show('App lock is off because this iPhone no longer has a passcode.');
        return;
      }
      if (await verifyOwner()) {
        lock(false);
        setCover(false);
      }
      // Cancelled or failed: stay locked, with the Unlock button to try again.
    } finally {
      authenticating.current = false;
    }
  }, [db, lock, kindNote]);

  useEffect(() => {
    enabledRef.current = enabled;
  });

  // On launch: read the setting, then stay locked and ask right away only if it's on.
  // (Turning the lock on later, from Settings, applies the next time you leave the app.)
  useEffect(() => {
    let alive = true;
    loadAppLock(db)
      .then((on) => {
        if (!alive) return;
        lock(on);
        if (on) unlock();
      })
      .catch(() => alive && lock(false));
    return () => {
      alive = false;
    };
  }, [db, lock, unlock]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (!enabledRef.current) return;
      if (state === 'background') {
        backgroundAt.current = Date.now();
        setCover(true);
      } else if (state === 'inactive') {
        // The Face ID prompt itself makes the app inactive; don't cover for that.
        if (!authenticating.current) setCover(true);
      } else if (state === 'active') {
        const away = backgroundAt.current ? Date.now() - backgroundAt.current : 0;
        if (away >= LOCK_AFTER_MS) {
          lock(true);
          unlock();
        } else {
          setCover(false);
        }
      }
    });
    return () => sub.remove();
  }, [lock, unlock]);

  // Share what to show, so open sheets can cover themselves too.
  useEffect(() => {
    setShield({ visible: enabled !== false && (locked || cover), locked: locked && enabled === true }, unlock);
  }, [enabled, locked, cover, unlock]);

  return <LockShield />;
}

/** The lock cover. Drawn by the app, and inside every sheet (sheets sit in their own window). */
export function LockShield() {
  const { visible, locked } = useShield();
  const insets = useSafeAreaInsets();
  if (!visible) return null;
  return (
    <View
      style={[StyleSheet.absoluteFill, styles.wrap, { paddingTop: insets.top + space.xxl, paddingBottom: insets.bottom + space.xl }]}
      accessibilityViewIsModal
    >
      <View />
      <View style={{ alignItems: 'center', gap: space.md }}>
        <Wordmark size={44} />
        {locked && <Txt variant="hand" style={{ textAlign: 'center' }}>Your space is locked, just for you.</Txt>}
      </View>
      <View style={{ alignSelf: 'stretch', paddingHorizontal: space.page }}>{locked && <Button title="Unlock" onPress={requestUnlock} />}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.ivory, alignItems: 'center', justifyContent: 'space-between', zIndex: 100 },
});
