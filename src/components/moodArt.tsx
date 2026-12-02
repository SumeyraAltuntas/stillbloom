import Svg, { Circle, Path } from 'react-native-svg';
import { colors } from '@/theme';

// Small hand-drawn style pictures for each mood (viewBox 40×40).
const S = { strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

function Peaceful({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
      <Path d="M20 30C12 26 10 17 14 9c7 4 10 12 6 21Z" fill="#C9D0BE" stroke={colors.forest} strokeWidth={1.3} {...S} />
      <Path d="M20 30c-2-6-3-11-5-17" stroke={colors.forest} strokeWidth={1.1} {...S} />
      <Path d="M5 33c3-2 5-2 8 0s5 2 8 0 5-2 8 0 5 2 6 1" stroke={colors.sage} strokeWidth={1.4} {...S} />
    </Svg>
  );
}

function Happy({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
      <Circle cx={20} cy={20} r={8} fill={colors.butter} stroke={colors.terracotta} strokeWidth={1.3} />
      <Path
        d="M20 5v5M20 30v5M5 20h5M30 20h5M9.5 9.5l3.5 3.5M27 27l3.5 3.5M9.5 30.5 13 27M27 13l3.5-3.5"
        stroke={colors.terracotta}
        strokeWidth={1.4}
        {...S}
      />
      <Path d="M17 21.5c1.6 1.8 4.4 1.8 6 0" stroke={colors.terracotta} strokeWidth={1.2} {...S} />
    </Svg>
  );
}

function Okay({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
      <Path d="M9 18h18v6a8 8 0 0 1-8 8h-2a8 8 0 0 1-8-8v-6Z" fill="#EFE7DA" stroke={colors.muted} strokeWidth={1.3} {...S} />
      <Path d="M27 20h2a3.5 3.5 0 0 1 0 7h-2.5" stroke={colors.muted} strokeWidth={1.3} {...S} />
      <Path d="M6 35h26" stroke={colors.muted} strokeWidth={1.3} {...S} />
      <Path d="M15 14c-2-2 2-4 0-7M20 14c-2-2 2-4 0-7" stroke={colors.taupe} strokeWidth={1.2} {...S} />
    </Svg>
  );
}

function Tired({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
      <Path d="M24 7a13 13 0 1 0 9 22A11 11 0 0 1 24 7Z" fill={colors.lavender} stroke="#7D7696" strokeWidth={1.3} {...S} />
      <Path d="M14 21c1 .8 2.4.8 3.4 0M20.5 23c1 .8 2.4.8 3.4 0" stroke="#7D7696" strokeWidth={1.2} {...S} />
      <Path d="M30 8l1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2Z" fill={colors.butter} />
      <Path d="M8 9l.7 1.4 1.4.7-1.4.7L8 13.2l-.7-1.4-1.4-.7 1.4-.7L8 9Z" fill={colors.butter} />
    </Svg>
  );
}

function Overwhelmed({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
      <Path
        d="M11 23a6 6 0 0 1 .8-11.9A8 8 0 0 1 27 10a6.5 6.5 0 0 1 2 13H11Z"
        fill={colors.blush}
        stroke={colors.rose}
        strokeWidth={1.3}
        {...S}
      />
      <Path d="M13 28l-1.5 4M20 28l-1.5 4M27 28l-1.5 4M16.5 33l-1 2.5M23.5 33l-1 2.5" stroke={colors.rose} strokeWidth={1.3} {...S} />
    </Svg>
  );
}

export const moodArt: Record<number, (p: { size: number }) => React.JSX.Element> = {
  1: Peaceful,
  2: Happy,
  3: Okay,
  4: Tired,
  5: Overwhelmed,
};
