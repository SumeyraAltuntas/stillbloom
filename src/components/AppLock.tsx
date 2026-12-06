import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSQLiteContext } from 'expo-sqlite';
import { loadAppLock, useAppLockEnabled, verifyOwner } from '@/lib/appLock';
import { setLocked as shareLocked } from '@/lib/launch';
import { colors, space } from '@/theme';
import { Button, Txt } from './ui';
import { Wordmark } from './Wordmark';

/** How long the app can be away before it asks to unlock again. */
const LOCK_AFTER_MS = 60 * 1000;

/**
 * When app lock is on: asks for Face ID / passcode on launch and after time away,
 * and hides everything behind a plain cover in the app switcher.
 */
export function AppLock() {
  const db = useSQLiteContext();
  const enabled = useAppLockEnabled();
  const insets = useSafeAreaInsets();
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
      if (await verifyOwner()) {
        lock(false);
        setCover(false);
      }
    } finally {
      authenticating.current = false;
    }
  }, [lock]);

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

  if (enabled === false || (!locked && !cover)) return null;

  return (
    <View style={[StyleSheet.absoluteFill, styles.wrap, { paddingTop: insets.top + space.xxl, paddingBottom: insets.bottom + space.xl }]} accessibilityViewIsModal>
      <View />
      <View style={{ alignItems: 'center', gap: space.md }}>
        <Wordmark size={44} />
        {locked && enabled && <Txt variant="hand" style={{ textAlign: 'center' }}>Your space is locked, just for you.</Txt>}
      </View>
      <View style={{ alignSelf: 'stretch', paddingHorizontal: space.page }}>
        {locked && enabled && <Button title="Unlock" onPress={unlock} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.ivory, alignItems: 'center', justifyContent: 'space-between', zIndex: 100 },
});
