import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, useColorScheme, View, type ColorValue } from 'react-native';
import { currentPeriod } from '@/lib/dates';
import { colors } from '@/theme';

/** One slow breath of the glow: in, then out. */
const BREATH_MS = 4200;

type Layers = { outer: ColorValue; middle: ColorValue; inner: ColorValue };

/** The same soft layers as the splash and breathing circle, tinted for the time of day. */
const byPeriod: Record<'morning' | 'afternoon' | 'evening', Layers> = {
  morning: { outer: colors.blush, middle: colors.butter, inner: colors.peach },
  afternoon: { outer: colors.peach, middle: colors.butter, inner: colors.butter },
  evening: { outer: colors.lavender, middle: colors.blush, inner: colors.peach },
};

/**
 * A little sun that glows behind the greeting and breathes slowly.
 * Tapping it opens a one-breath pause. Holds still when Reduce Motion is on.
 */
export function GlowHalo({ size = 220, onPress }: { size?: number; onPress: () => void }) {
  const dark = useColorScheme() === 'dark';
  const layers = byPeriod[dark ? 'evening' : currentPeriod()];
  const [breath] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (!alive || reduce) return;
      const ease = Easing.inOut(Easing.sin);
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(breath, { toValue: 1, duration: BREATH_MS, easing: ease, useNativeDriver: true }),
          Animated.timing(breath, { toValue: 0, duration: BREATH_MS, easing: ease, useNativeDriver: true }),
        ]),
      );
      loop.start();
    });
    return () => {
      alive = false;
      loop?.stop();
    };
  }, [breath]);

  const grow = (amount: number) => ({ transform: [{ scale: breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1 + amount] }) }] });

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Take one slow breath"
      style={[styles.wrap, { width: size, height: size, opacity: dark ? 0.6 : 1 }]}
    >
      <View style={[styles.layer, { width: size, height: size, backgroundColor: layers.outer, opacity: 0.35 }]} />
      <Animated.View style={[styles.layer, { width: size * 0.82, height: size * 0.82, backgroundColor: layers.middle, opacity: 0.55 }, grow(0.05)]} />
      <Animated.View style={[styles.layer, { width: size * 0.5, height: size * 0.5, backgroundColor: layers.inner }, grow(0.09)]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
  layer: { position: 'absolute', borderRadius: 999 },
});
