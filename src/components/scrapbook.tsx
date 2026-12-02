import { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, radius, shadow, space } from '@/theme';

/** An elegant softly tinted card. */
export function Paper({
  children,
  tone = 'paper',
  style,
}: {
  children: ReactNode;
  tone?: 'paper' | 'cream' | 'blush' | 'butter' | 'sage' | 'lavender';
  style?: StyleProp<ViewStyle>;
}) {
  const bg = {
    paper: colors.paper,
    cream: colors.cream,
    blush: '#F7EBE7',
    butter: '#FAF3DE',
    sage: '#EBEEE5',
    lavender: '#EFEDF5',
  }[tone];
  return <View style={[styles.paper, { backgroundColor: bg }, style]}>{children}</View>;
}

/** Perforated postage-stamp outline (notches bite inward along every edge). */
function stampPath(w: number, h: number, r: number) {
  const nx = Math.max(3, Math.round(w / (r * 3.2)));
  const ny = Math.max(3, Math.round(h / (r * 3.2)));
  const sx = w / nx;
  const sy = h / ny;
  let d = `M0 0`;
  for (let i = 0; i < nx; i++) {
    const c = sx * i + sx / 2;
    d += ` L${c - r} 0 A${r} ${r} 0 0 0 ${c + r} 0`;
  }
  d += ` L${w} 0`;
  for (let i = 0; i < ny; i++) {
    const c = sy * i + sy / 2;
    d += ` L${w} ${c - r} A${r} ${r} 0 0 0 ${w} ${c + r}`;
  }
  d += ` L${w} ${h}`;
  for (let i = nx - 1; i >= 0; i--) {
    const c = sx * i + sx / 2;
    d += ` L${c + r} ${h} A${r} ${r} 0 0 0 ${c - r} ${h}`;
  }
  d += ` L0 ${h}`;
  for (let i = ny - 1; i >= 0; i--) {
    const c = sy * i + sy / 2;
    d += ` L0 ${c + r} A${r} ${r} 0 0 0 0 ${c - r}`;
  }
  return d + ' Z';
}

export function Stamp({
  width = 56,
  height = 66,
  fill = colors.paper,
  border,
  children,
}: {
  width?: number;
  height?: number;
  fill?: string;
  border?: string;
  children: ReactNode;
}) {
  return (
    <View style={{ width, height, ...shadow, shadowOpacity: 0.08 }}>
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Path d={stampPath(width, height, 2.6)} fill={fill} stroke={border ?? 'none'} strokeWidth={border ? 1.5 : 0} />
      </Svg>
      <View style={{ flex: 1, margin: 6, alignItems: 'center', justifyContent: 'center' }}>{children}</View>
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
