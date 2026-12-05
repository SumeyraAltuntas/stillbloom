import { Image } from 'react-native';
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

/** A peony bud for the Sunlight wordmark and letter seals. */
/** A tiny sun on its arc, placed by the time of day (sunrise on the left, sunset on the right). */
export function SunPosition({ size = 30, date = new Date() }: { size?: number; date?: Date }) {
  const h = date.getHours() + date.getMinutes() / 60;
  const day = h >= 6 && h <= 20;
  const f = Math.min(1, Math.max(0, (h - 6) / 14));
  const cx = 15 - 11 * Math.cos(Math.PI * f);
  const cy = 15 - 11 * Math.sin(Math.PI * f);
  return (
    <Svg width={size} height={size * 0.6} viewBox="0 0 30 18" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M4 15 A11 11 0 0 1 26 15" stroke={colors.line} strokeWidth={1.2} fill="none" strokeDasharray="1.5 2.5" strokeLinecap="round" />
      <Path d="M1 15.5h28" stroke={colors.taupe} strokeWidth={1} strokeLinecap="round" />
      <Circle cx={day ? cx : 26} cy={day ? cy : 15} r={3.4} fill={day ? colors.butter : colors.lavender} stroke={day ? colors.terracotta : '#7D7696'} strokeWidth={1} />
    </Svg>
  );
}

/** The brand star: the same glint that sits on the Sunlight wordmark. */
export function StarMark({ color = colors.terracotta, size = 16 }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 12 12" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path fill={color} d="M6 0C6.5 4.3 7.5 5.4 11 6C7.5 6.6 6.5 7.7 6 12C5.5 7.7 4.5 6.6 1 6C4.5 5.4 5.5 4.3 6 0Z" />
    </Svg>
  );
}

/** The peony: the bloom your plant reaches, used for achievements. */
export function PeonyMark({ color = colors.forest, size = 28 }: P) {
  return (
    <Svg {...base(size)} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path
        d="M6 8c1.2-.6 3.4.1 5.3 2.3 1.6-3.4 4.1-5 7.1-5 .7 5.5-1.9 9.1-6.2 9.3C8.9 14.6 6.1 12.2 6 8ZM8.1 7.8C8 5.9 8.5 4.7 9.2 4c1.4.1 2.6 1 3.4 2.1.8-1.7 2-2.8 3.3-3 .6.6.9 1.6.9 2.6M12.2 14.6c-.3 2.5-1.3 5-3.2 7M11.1 18.3c2.3-2.3 4.2-2.8 7-2.7-1.5 2.8-3.9 3.9-7 2.7Z"
        stroke={color}
        strokeWidth={1.45}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function CalendarIcon({ color = colors.forest, size = 20, strokeWidth = 1.4 }: P) {
  return (
    <Svg {...base(size)}>
      <Path d="M4.5 6.5h15v13a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1v-13ZM4.5 10.5h15M8.5 4v4M15.5 4v4" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function SparkleIcon({ color = colors.forest, size = 20, strokeWidth = 1.4 }: P) {
  return (
    <Svg {...base(size)}>
      <Path d="M12 3.5c.6 4.2 2.3 5.9 6.5 6.5-4.2.6-5.9 2.3-6.5 6.5-.6-4.2-2.3-5.9-6.5-6.5 4.2-.6 5.9-2.3 6.5-6.5ZM18.5 15.5c.3 1.6.9 2.2 2.5 2.5-1.6.3-2.2.9-2.5 2.5-.3-1.6-.9-2.2-2.5-2.5 1.6-.3 2.2-.9 2.5-2.5Z" stroke={color} strokeWidth={strokeWidth} strokeLinejoin="round" />
    </Svg>
  );
}

export function SlidersIcon({ color = colors.forest, size = 20, strokeWidth = 1.4 }: P) {
  return (
    <Svg {...base(size)}>
      <Path d="M5 7h9M18 7h1M5 17h1M10 17h9" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" />
      <Circle cx={16} cy={7} r={2} stroke={color} strokeWidth={strokeWidth} />
      <Circle cx={8} cy={17} r={2} stroke={color} strokeWidth={strokeWidth} />
    </Svg>
  );
}

export function Sprig({ size = 64 }: { size?: number }) {
  return (
    <Image
      source={require('../../assets/botanical/sprig.png')}
      style={{ width: size, height: size }}
      resizeMode="contain"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
