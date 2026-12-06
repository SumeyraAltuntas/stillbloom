import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { finishIntro, isIntroDone } from '@/lib/launch';
import { colors } from '@/theme';
import { Wordmark } from './Wordmark';

/** Matches the native splash image (240pt wide), so the hand-off is seamless. */
const SIZE = 60;
const RISE = 1100;
const TWINKLE_AT = 750;
const HOLD = 450;
const FADE = 450;

/**
 * The opening moment: the splash wordmark stays put while a soft sunrise glow
 * lifts up behind it and the star twinkles once, then it all fades into the app.
 */
export function LaunchIntro() {
  const [visible, setVisible] = useState(() => !isIntroDone());
  const [rise] = useState(() => new Animated.Value(0));
  const [twinkle] = useState(() => new Animated.Value(0));
  const [fade] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    const end = () => {
      Animated.timing(fade, { toValue: 0, duration: FADE, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(() => {
        if (cancelled) return;
        finishIntro();
        setVisible(false);
      });
    };
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (cancelled) return;
      if (reduce) {
        setTimeout(end, 300);
        return;
      }
      Animated.timing(rise, { toValue: 1, duration: RISE, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
      Animated.sequence([
        Animated.delay(TWINKLE_AT),
        Animated.timing(twinkle, { toValue: 1, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(twinkle, { toValue: 0, duration: 420, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      ]).start();
      setTimeout(() => !cancelled && Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft), TWINKLE_AT + 120);
      setTimeout(end, RISE + HOLD);
    });
    return () => {
      cancelled = true;
    };
  }, [visible, rise, twinkle, fade]);

  if (!visible) return null;

  const glowStyle = {
    opacity: rise,
    transform: [
      { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [180, 0] }) },
      { scale: rise.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) },
    ],
  };

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.wrap, { opacity: fade }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {/* the same warm layers as the breathing circle, so one flows into the other */}
      <Animated.View style={[styles.sun, glowStyle]}>
        <View style={[styles.glow, { width: 300, height: 300, backgroundColor: colors.blush, opacity: 0.35 }]} />
        <View style={[styles.glow, { width: 230, height: 230, backgroundColor: colors.butter, opacity: 0.55 }]} />
        <View style={[styles.glow, { width: 150, height: 150, backgroundColor: colors.peach }]} />
      </Animated.View>

      <View>
        <Wordmark size={SIZE} />
        {/* a brief glint over the wordmark's own star */}
        <Animated.View
          style={[
            styles.glint,
            {
              opacity: twinkle,
              transform: [
                { scale: twinkle.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.5] }) },
                { rotate: twinkle.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '45deg'] }) },
              ],
            },
          ]}
        >
          <Svg width={SIZE * 0.5} height={SIZE * 0.5} viewBox="0 0 12 12">
            <Path fill={colors.terracotta} opacity={0.5} d="M6 0C6.5 4.3 7.5 5.4 11 6C7.5 6.6 6.5 7.7 6 12C5.5 7.7 4.5 6.6 1 6C4.5 5.4 5.5 4.3 6 0Z" />
          </Svg>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.ivory, alignItems: 'center', justifyContent: 'center', zIndex: 50 },
  sun: { position: 'absolute', width: 300, height: 300, alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', borderRadius: 999 },
  // centered on the wordmark's star (top-right, 0.26 × size)
  glint: { position: 'absolute', right: -SIZE * 0.12, top: -SIZE * 0.12 },
});
