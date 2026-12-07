import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { currentPeriod, greeting } from '@/lib/dates';
import { useWelcomeReady } from '@/lib/launch';
import { colors, fonts, space } from '@/theme';
import { Wordmark } from './Wordmark';
import { Button, Txt } from './ui';

const IN = 4000;
const HOLD = 1200;
const OUT = 5000;

const { Soft, Light, Medium } = Haptics.ImpactFeedbackStyle;

/**
 * A haptic "breath": taps that gather and strengthen while breathing in,
 * then slow and soften while breathing out. Returns [delay ms, strength] pairs.
 */
function breathPulse(): [number, Haptics.ImpactFeedbackStyle][] {
  const beats: [number, Haptics.ImpactFeedbackStyle][] = [];
  // inhale: gaps shrink from ~520ms to ~200ms
  for (let t = 0, gap = 520; t < IN - 100; gap = Math.max(200, gap * 0.86), t += gap) {
    beats.push([t, t < IN * 0.4 ? Soft : t < IN * 0.75 ? Light : Medium]);
  }
  // exhale: gaps grow from ~220ms to ~700ms
  const start = IN + HOLD;
  for (let t = 0, gap = 220; t < OUT - 200; gap = Math.min(700, gap * 1.14), t += gap) {
    beats.push([start + t, t < OUT * 0.3 ? Medium : t < OUT * 0.65 ? Light : Soft]);
  }
  return beats;
}

/** A gentle one-breath welcome shown when the app opens. */
export function BreathingWelcome({
  name,
  onDone,
  mode = 'welcome',
}: {
  name: string | null;
  onDone: () => void;
  /** 'welcome' when the app opens; 'pause' when the person taps the glow on Home for a breath. */
  mode?: 'welcome' | 'pause';
}) {
  const pause = mode === 'pause';
  const insets = useSafeAreaInsets();
  const [scale] = useState(() => new Animated.Value(0.55));
  // Starts fully opaque: at launch it waits hidden under the opening animation, so the app goes
  // splash → breathing → home without Home flashing in between. It only fades on the way out.
  const [fade] = useState(() => new Animated.Value(pause ? 0 : 1));
  const [phase, setPhase] = useState<'in' | 'out' | 'ready'>('in');
  const [still, setStill] = useState(false);
  const stopped = useRef(false);
  const introDone = useWelcomeReady(); // begin after the opening sunrise (and unlocking)

  useEffect(() => {
    if (!introDone) return;
    let timers: ReturnType<typeof setTimeout>[] = [];
    // A pause chosen from Home fades in gently; the welcome is already showing under the splash.
    if (pause) Animated.timing(fade, { toValue: 1, duration: 450, useNativeDriver: true }).start();
    AccessibilityInfo.isReduceMotionEnabled().then((reduce) => {
      if (reduce) {
        setStill(true);
        setPhase('ready');
        return;
      }
      Animated.sequence([
        Animated.timing(scale, { toValue: 1, duration: IN, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.delay(HOLD),
        Animated.timing(scale, { toValue: 0.62, duration: OUT, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]).start();
      timers = [
        ...breathPulse().map(([at, style]) =>
          setTimeout(() => {
            if (!stopped.current) Haptics.impactAsync(style);
          }, at),
        ),
        setTimeout(() => setPhase('out'), IN + HOLD),
        setTimeout(() => {
          setPhase('ready');
          Haptics.selectionAsync();
        }, IN + HOLD + OUT),
      ];
    });
    return () => timers.forEach(clearTimeout);
  }, [fade, scale, introDone, pause]);

  function finish() {
    stopped.current = true; // no more taps once you move on
    Animated.timing(fade, { toValue: 0, duration: 380, useNativeDriver: true }).start(() => onDone());
  }

  const prompt = still ? 'Take one slow breath with me.' : phase === 'in' ? 'Breathe in…' : phase === 'out' ? 'and slowly out…' : 'Lovely. Your day is ready for you.';

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.wrap, { opacity: fade, paddingTop: insets.top + space.xxl, paddingBottom: insets.bottom + space.xl }]} accessibilityViewIsModal>
      <View><Wordmark size={30} /></View>

      <View style={{ alignItems: 'center', gap: 6 }}>
        <Txt variant="display" style={{ textAlign: 'center' }} accessibilityRole="header">
          {name ? (
            <>
              {greeting()},{'\n'}
              <Txt style={styles.name}>{name}.</Txt>
            </>
          ) : (
            `${greeting()}.`
          )}
        </Txt>
        <Txt variant="hand" style={{ textAlign: 'center' }}>{pause ? 'A moment, just for you.' : 'Welcome back. This space is all yours.'}</Txt>
      </View>

      <View style={{ alignItems: 'center', gap: space.sm }}>
      <Txt variant="label" style={{ color: colors.terracottaText }}>
        {{ morning: 'Morning light', afternoon: 'Afternoon light', evening: 'Evening glow' }[currentPeriod()]}
      </Txt>
      <View style={styles.circleBox} accessible accessibilityLabel={prompt} accessibilityLiveRegion="polite">
        <View style={[styles.glow, { width: 260, height: 260, opacity: 0.35 }]} />
        <Animated.View style={[styles.glow, { width: 230, height: 230, backgroundColor: colors.butter, opacity: 0.55, transform: [{ scale }] }]} />
        <Animated.View style={[styles.glow, { width: 150, height: 150, backgroundColor: colors.peach, transform: [{ scale }] }]} />
        <Txt variant="quote" style={styles.prompt}>{prompt}</Txt>
      </View>
      </View>

      <View style={{ alignItems: 'center', gap: space.md, alignSelf: 'stretch', paddingHorizontal: space.page }}>
        <Button title={pause ? 'Back to my day' : 'Begin my day'} onPress={finish} style={{ alignSelf: 'stretch', opacity: phase === 'ready' ? 1 : 0.55 }} />
        {phase !== 'ready' && (
          <Pressable onPress={finish} accessibilityRole="button" hitSlop={10}>
            <Txt variant="link">{pause ? 'Not now' : 'Skip for now'}</Txt>
          </Pressable>
        )}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.ivory, alignItems: 'center', justifyContent: 'space-between', zIndex: 20 },
  name: { fontFamily: fonts.serifItalic, color: colors.terracotta },
  circleBox: { width: 270, height: 270, alignItems: 'center', justifyContent: 'center' },
  glow: { position: 'absolute', borderRadius: 999, backgroundColor: colors.blush },
  prompt: { fontSize: 21, lineHeight: 28, textAlign: 'center', paddingHorizontal: space.xl },
});
