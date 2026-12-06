import { ReactNode } from 'react';
import { StyleSheet, View, type ColorValue, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius, shadow, space } from '@/theme';

/** An elegant softly tinted card. */
export function Paper({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  // One surface for every card: color is saved for things that carry meaning.
  const bg = colors.paper;
  return <View style={[styles.paper, { backgroundColor: bg }, style]}>{children}</View>;
}

/** A quiet tile framing a small picture: soft corners and a fine border. */
export function Stamp({
  width = 56,
  height = 64,
  fill = colors.paper,
  border,
  children,
}: {
  width?: number;
  height?: number;
  fill?: ColorValue;
  border?: ColorValue;
  children: ReactNode;
}) {
  return (
    <View
      style={{
        width,
        height,
        backgroundColor: fill,
        borderRadius: radius.md,
        borderWidth: border ? 1.5 : StyleSheet.hairlineWidth,
        borderColor: border ?? colors.line,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  paper: {
    borderRadius: radius.lg,
    padding: space.xl - 4,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    ...shadow,
  },
});
