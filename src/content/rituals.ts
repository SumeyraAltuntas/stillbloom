import { colors } from '@/theme';

export type Period = 'morning' | 'afternoon' | 'evening';

export const periods: { key: Period; label: string; hint: string }[] = [
  { key: 'morning', label: 'Morning', hint: 'Begin gently' },
  { key: 'afternoon', label: 'Afternoon', hint: 'A pause in the middle' },
  { key: 'evening', label: 'Evening', hint: 'Wind down softly' },
];

export type CategoryKey = 'hydration' | 'meals' | 'movement' | 'sleep' | 'rest' | 'personal';

export const categories: { key: CategoryKey; label: string; color: string }[] = [
  { key: 'hydration', label: 'Hydration', color: colors.sky },
  { key: 'meals', label: 'Nourishment', color: colors.butter },
  { key: 'movement', label: 'Movement', color: colors.sage },
  { key: 'sleep', label: 'Sleep', color: colors.lavender },
  { key: 'rest', label: 'Rest', color: colors.blush },
  { key: 'personal', label: 'Personal time', color: colors.terracotta },
];

export function categoryOf(key: string) {
  return categories.find((c) => c.key === key) ?? categories[categories.length - 1];
}

export const WATER_GOAL = 8;
