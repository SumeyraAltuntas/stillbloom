import { ReactNode, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, radius, space } from '@/theme';

type Variant = 'display' | 'title' | 'heading' | 'quote' | 'body' | 'label' | 'caption' | 'link' | 'button' | 'hand';

/**
 * The type scale. Seven sizes only: 34 · 26 · 21 · 16 · 15 · 13 · 11.
 * Serif (Cormorant) for headlines and quotes; sans (Inter) for everything you read or tap.
 */
const variants: Record<Variant, TextStyle> = {
  display: { fontFamily: fonts.serif, fontSize: 34, lineHeight: 40, color: colors.charcoal, letterSpacing: -0.2 },
  title: { fontFamily: fonts.serif, fontSize: 26, lineHeight: 32, color: colors.charcoal },
  heading: { fontFamily: fonts.serifSemi, fontSize: 21, lineHeight: 26, color: colors.charcoal },
  quote: { fontFamily: fonts.serifItalic, fontSize: 21, lineHeight: 29, color: colors.charcoal },
  body: { fontFamily: fonts.sans, fontSize: 16, lineHeight: 23, color: colors.charcoal },
  label: { fontFamily: fonts.sansMedium, fontSize: 11, lineHeight: 14, letterSpacing: 1.4, textTransform: 'uppercase', color: colors.muted },
  caption: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 18, color: colors.muted },
  // A small tappable word, like "Change" or "Show all".
  link: { fontFamily: fonts.sansMedium, fontSize: 13, lineHeight: 18, color: colors.forest },
  button: { fontFamily: fonts.sansMedium, fontSize: 16, lineHeight: 20, letterSpacing: 0.1 },
  // A quiet supporting line under a heading (sans, so the serif stays special).
  hand: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 22, color: colors.hand },
};

/**
 * How far each style may grow with the iPhone's text size setting. Reading text grows the most;
 * headlines are already large, so they grow less and layouts stay intact.
 */
const maxScale: Record<Variant, number> = {
  display: 1.4,
  title: 1.4,
  heading: 1.5,
  quote: 1.6,
  body: 2,
  label: 2,
  caption: 2,
  link: 2,
  button: 1.8,
  hand: 2,
};

export function Txt({ variant = 'body', style, ...rest }: TextProps & { variant?: Variant }) {
  return <Text maxFontSizeMultiplier={maxScale[variant]} {...rest} style={[variants[variant], style]} />;
}

/**
 * A scrolling page. Tab screens draw their own title (`header` false); screens pushed on the
 * stack use the native iOS navigation bar (`header`), so the scroll view lets iOS manage insets
 * for the large title and the tab bar.
 */
export function Screen({ children, scroll = true, header = false }: { children: ReactNode; scroll?: boolean; header?: boolean }) {
  const body = scroll ? (
    <ScrollView
      contentContainerStyle={[styles.scroll, header && { paddingTop: space.sm }]}
      contentInsetAdjustmentBehavior="automatic"
      showsVerticalScrollIndicator={false}
      keyboardDismissMode="interactive"
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.scroll, { flex: 1 }]}>{children}</View>
  );
  if (header) return <View style={styles.screen}>{body}</View>;
  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      {body}
    </SafeAreaView>
  );
}

export function SectionLabel({ children, action }: { children: string; action?: ReactNode }) {
  return (
    <View style={styles.sectionLabel}>
      <Txt variant="label" accessibilityRole="header">{children}</Txt>
      {action}
    </View>
  );
}

type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  title: string;
  kind?: 'primary' | 'secondary' | 'ghost';
  style?: StyleProp<ViewStyle>;
  small?: boolean;
};

export function Button({ title, kind = 'primary', style, small, onPress, ...rest }: ButtonProps) {
  // While an action is still saving, further taps are ignored, so a quick double-tap can't
  // save twice. (Any button whose action returns a promise gets this automatically.)
  const [pending, setPending] = useState(false);
  const press: PressableProps['onPress'] = (e) => {
    if (pending) return;
    const result = onPress?.(e) as unknown;
    if (result instanceof Promise) {
      setPending(true);
      // The action reports its own errors; the button just needs to become tappable again.
      result.finally(() => setPending(false)).catch(() => {});
    }
  };
  const disabled = !!rest.disabled || pending;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled, busy: pending }}
      hitSlop={6}
      {...rest}
      disabled={disabled}
      onPress={press}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        kind === 'primary' && { backgroundColor: colors.forest },
        kind === 'secondary' && { borderWidth: 1, borderColor: colors.forest },
        kind === 'ghost' && { paddingHorizontal: 4 },
        pressed && { opacity: 0.75 },
        disabled && { opacity: 0.4 },
        style,
      ]}
    >
      <Txt variant="button" style={{ color: kind === 'primary' ? colors.ivory : colors.forest, fontSize: small ? 15 : 16 }}>
        {title}
      </Txt>
    </Pressable>
  );
}

/** An in-page title for stack screens whose native bar stays compact. */
export function PageTitle({ title, eyebrow }: { title: string; eyebrow?: string }) {
  return (
    <View style={{ gap: 4 }}>
      {eyebrow && <Txt variant="label">{eyebrow}</Txt>}
      <Txt variant="title" accessibilityRole="header">{title}</Txt>
    </View>
  );
}

/** A small tappable word, like "Change" or "+ Add". */
export function TextLink({ label, style, ...rest }: Omit<PressableProps, 'children' | 'style'> & { label: string; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable accessibilityRole="button" hitSlop={10} {...rest} style={({ pressed }) => [style, pressed && { opacity: 0.6 }]}>
      <Txt variant="link">{label}</Txt>
    </Pressable>
  );
}

/** Shown when a screen's saved data could not be opened. */
export function LoadFailed({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <Screen>
      <Txt variant="title">Something went wrong.</Txt>
      <Txt variant="body">We couldn’t open {what} just now. Your entries are safe on this iPhone. Please try again.</Txt>
      <Button title="Try again" onPress={onRetry} style={{ alignSelf: 'flex-start' }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ivory },
  scroll: { paddingHorizontal: space.page, paddingTop: space.lg, paddingBottom: 48, gap: space.lg },
  sectionLabel: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.md },
  button: {
    minHeight: 46,
    paddingHorizontal: space.xl,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonSmall: { minHeight: 36, paddingHorizontal: space.lg },
});
