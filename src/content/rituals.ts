import type { ColorValue } from 'react-native';
import { colors } from '@/theme';

export type Period = 'morning' | 'afternoon' | 'evening';

export const periods: { key: Period; label: string; hint: string }[] = [
  { key: 'morning', label: 'Morning', hint: 'Rise & shine' },
  { key: 'afternoon', label: 'Afternoon', hint: 'Midday reset' },
  { key: 'evening', label: 'Evening', hint: 'Slow & cozy' },
];

export type CategoryKey = 'hydration' | 'meals' | 'movement' | 'sleep' | 'rest' | 'personal';

export const categories: { key: CategoryKey; label: string; color: ColorValue }[] = [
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

/** The parts of the day, in order. */
export const PERIOD_ORDER: Period[] = periods.map((p) => p.key);

type Tickable = { period: string; done: number };

/** The part of the day with something still open, starting from now. */
export function nextOpenPeriod(rituals: Tickable[], now: Period): Period | null {
  const fromNow = [now, ...PERIOD_ORDER.filter((k) => k !== now)];
  return fromNow.find((k) => rituals.some((r) => r.period === k && !r.done)) ?? null;
}

/** Earlier parts of today that still have open rituals (to gently point back to). */
export function openEarlier(rituals: Tickable[], now: Period, showing: Period) {
  return PERIOD_ORDER.slice(0, PERIOD_ORDER.indexOf(now))
    .filter((k) => k !== showing)
    .map((k) => ({ period: k, open: rituals.filter((r) => r.period === k && !r.done).length }))
    .filter((e) => e.open > 0);
}
