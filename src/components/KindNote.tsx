import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts, shadow, space } from '@/theme';

export const kindWords = [
  'Look at you, glowing!',
  'Ooh, that’s the good stuff.',
  'Another little win. Love it.',
  'Main character move.',
  'Your future self is cheering.',
  'Chef’s kiss.',
  'One more leaf on your plant!',
  'Gorgeous work, truly.',
  'Treating yourself right. As you should.',
  'Small step, big glow.',
];

export function pickKindWord(avoid?: string | null) {
  const options = kindWords.filter((w) => w !== avoid);
  return options[Math.floor(Math.random() * options.length)];
}

/** A little handwritten note that floats in after you complete something, then fades away. */
export function KindNote({ text, onDone }: { text: string | null; onDone: () => void }) {
  const insets = useSafeAreaInsets();
  const [anim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!text) return;
    AccessibilityInfo.announceForAccessibility(text);
    anim.setValue(0);
    const seq = Animated.sequence([
      Animated.spring(anim, { toValue: 1, useNativeDriver: true, friction: 7 }),
      Animated.delay(2200),
      Animated.timing(anim, { toValue: 0, duration: 280, useNativeDriver: true }),
    ]);
    seq.start(({ finished }) => finished && onDone());
    return () => seq.stop();
  }, [text, anim, onDone]);

  if (!text) return null;
  return (
    <View pointerEvents="none" style={[styles.wrap, { top: insets.top + space.md }]}>
      <Animated.View
        style={[
          styles.note,
          {
            opacity: anim,
            transform: [
              { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) },
            ],
          },
        ]}
      >
        <Animated.Text style={styles.text}>{text}</Animated.Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', zIndex: 10 },
  note: {
    backgroundColor: '#FFFBEF',
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
    maxWidth: '85%',
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    ...shadow,
    shadowOpacity: 0.12,
  },
  text: { fontFamily: fonts.hand, fontSize: 21, lineHeight: 26, color: colors.ink, textAlign: 'center' },
});
