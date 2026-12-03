import Svg, { Circle, Path } from 'react-native-svg';
import { colors } from '@/theme';

type P = { color?: string; size?: number; strokeWidth?: number };
const base = (size: number) => ({ width: size, height: size, viewBox: '0 0 24 24', fill: 'none' as const });

export function HomeIcon({ color = colors.charcoal, size = 24, strokeWidth = 1.4 }: P) {
  return (
    <Svg {...base(size)}>
      <Path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1v-9.5Z" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
    </Svg>
  );
}

export function RitualIcon({ color = colors.charcoal, size = 24, strokeWidth = 1.4 }: P) {
  return (
    <Svg {...base(size)}>
      <Circle cx={12} cy={13} r={4} stroke={color} strokeWidth={strokeWidth} />
      <Path d="M12 4v2.5M4 13h2.5M17.5 13H20M6.3 7.3l1.8 1.8M17.7 7.3l-1.8 1.8M4 20h16" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    </Svg>
  );
}

export function JoyIcon({ color = colors.charcoal, size = 24, strokeWidth = 1.4 }: P) {
  // A simple five-petal bloom
  return (
    <Svg {...base(size)}>
      <Circle cx={12} cy={11} r={2} stroke={color} strokeWidth={strokeWidth} />
      <Path
        d="M12 9c-1.6-2.6-.6-5 0-5.5.6.5 1.6 2.9 0 5.5ZM14 10.4c2.7-1.2 4.9.1 5.2.8-.4.7-2.7 1.8-5.2.3ZM13.4 12.8c1.6 2.5 1 5 .4 5.6-.7-.3-2.1-2.5-1-5.4ZM10.6 12.8c-1.6 2.5-1 5-.4 5.6.7-.3 2.1-2.5 1-5.4ZM10 10.4C7.3 9.2 5.1 10.5 4.8 11.2c.4.7 2.7 1.8 5.2.3Z"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <Path d="M12 18.5V21" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    </Svg>
  );
}

export function LetterIcon({ color = colors.charcoal, size = 24, strokeWidth = 1.4 }: P) {
  return (
    <Svg {...base(size)}>
      <Path d="M3.5 6.5h17v11a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1v-11Z" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
      <Path d="m3.5 7 8.5 6.5L20.5 7" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
    </Svg>
  );
}

export function CareIcon({ color = colors.charcoal, size = 24, strokeWidth = 1.4 }: P) {
  return (
    <Svg {...base(size)}>
      <Path
        d="M12 19.5s-7-4.3-7-9.3A3.7 3.7 0 0 1 12 8.6a3.7 3.7 0 0 1 7 1.6c0 5-7 9.3-7 9.3Z"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <Path d="M3 20.5c2.5 0 3.5-1 5-1M21 20.5c-2.5 0-3.5-1-5-1" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
    </Svg>
  );
}

export function CheckIcon({ color = colors.ivory, size = 14 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 14 14" fill="none">
      <Path d="m3 7.3 2.6 2.5L11 4.4" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function GlassIcon({ filled, size = 28 }: { filled: boolean; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {filled && <Path d="M6.6 9h10.8l-1 10.2a1 1 0 0 1-1 .8H8.6a1 1 0 0 1-1-.8L6.6 9Z" fill={colors.sky} />}
      <Path d="M5.5 4h13l-1.6 15.2a1 1 0 0 1-1 .8H8.1a1 1 0 0 1-1-.8L5.5 4Z" stroke={filled ? '#5E7F8C' : colors.taupe} strokeWidth={1.3} strokeLinejoin="round" />
    </Svg>
  );
}

export function ChevronIcon({ dir, color = colors.forest, size = 18 }: { dir: 'up' | 'down'; color?: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d={dir === 'up' ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'} stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** A restrained botanical sprig for editorial decoration. */
export function Sprig({ color = colors.sage, size = 64 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" fill="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M14 56C26 44 36 30 44 8" stroke={color} strokeWidth={1.1} strokeLinecap="round" />
      <Path d="M22 46c-6-1-10-5-11-10 6 0 10 4 11 10ZM28 38c-1-6 1-11 6-14 1 6-1 11-6 14ZM31 32c-6-2-9-6-9-11 6 1 9 5 9 11ZM37 23c0-6 3-10 8-12 0 6-3 10-8 12ZM39 18c-5-3-7-7-6-12 5 2 7 7 6 12Z" stroke={color} strokeWidth={1.1} strokeLinejoin="round" />
    </Svg>
  );
}
