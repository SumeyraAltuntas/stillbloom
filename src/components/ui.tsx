import { ReactNode } from 'react';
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
import { colors, fonts, radius, shadow, space } from '@/theme';

type Variant = 'display' | 'title' | 'heading' | 'quote' | 'body' | 'label' | 'caption' | 'button' | 'hand';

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
  button: { fontFamily: fonts.sansMedium, fontSize: 16, lineHeight: 20, letterSpacing: 0.1 },
  // A quiet supporting line under a heading (sans, so the serif stays special).
  hand: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 22, color: '#55605A' },
};

export function Txt({ variant = 'body', style, ...rest }: TextProps & { variant?: Variant }) {
  return <Text maxFontSizeMultiplier={1.6} {...rest} style={[variants[variant], style]} />;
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

export function Card({ children, style, tone = 'paper' }: { children: ReactNode; style?: StyleProp<ViewStyle>; tone?: 'paper' | 'cream' | 'forest' | 'sage' }) {
  const bg = { paper: colors.paper, cream: colors.cream, forest: colors.forest, sage: colors.sageSoft }[tone];
  return <View style={[styles.card, { backgroundColor: bg }, tone === 'forest' && { borderColor: colors.forest }, style]}>{children}</View>;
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

export function Button({ title, kind = 'primary', style, small, ...rest }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      hitSlop={6}
      {...rest}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        kind === 'primary' && { backgroundColor: colors.forest },
        kind === 'secondary' && { borderWidth: 1, borderColor: colors.forest },
        kind === 'ghost' && { paddingHorizontal: 4 },
        pressed && { opacity: 0.75 },
        rest.disabled && { opacity: 0.4 },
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

export function Divider() {
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: colors.line, marginVertical: space.md }} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ivory },
  scroll: { paddingHorizontal: space.page, paddingTop: space.lg, paddingBottom: 48, gap: space.lg },
  card: {
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    padding: space.xl - 4,
    ...shadow,
  },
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
