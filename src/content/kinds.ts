import type { ColorValue } from 'react-native';
import { colors } from '@/theme';

export type EventKind = 'personal' | 'selfcare' | 'joy' | 'caregiving' | 'rest' | 'important';

export const eventKinds: { key: EventKind; label: string; color: ColorValue }[] = [
  { key: 'personal', label: 'Personal', color: colors.taupe },
  { key: 'selfcare', label: 'Self-care', color: colors.sage },
  { key: 'joy', label: 'Joy', color: colors.terracotta },
  { key: 'caregiving', label: 'Caregiving', color: colors.forest },
  { key: 'rest', label: 'Rest & respite', color: colors.lavender },
  { key: 'important', label: 'Important date', color: colors.rose },
];

export function kindOf(key: string) {
  return eventKinds.find((k) => k.key === key) ?? eventKinds[0];
}

export type JoyCategory =
  | 'Experiences'
  | 'Food & Dining'
  | 'Little Gifts'
  | 'Creative Pursuits'
  | 'Nature'
  | 'Social Time'
  | 'Beauty & Relaxation'
  | 'Learning'
  | 'Places to Visit'
  | 'Solo Dates';

export const joyCategories: { key: JoyCategory; label: string; color: ColorValue }[] = [
  { key: 'Experiences', label: 'Experiences', color: colors.terracotta },
  { key: 'Food & Dining', label: 'Food & Dining', color: colors.butter },
  { key: 'Little Gifts', label: 'Little Gifts', color: colors.blush },
  { key: 'Creative Pursuits', label: 'Creative', color: colors.lavender },
  { key: 'Nature', label: 'Nature', color: colors.sage },
  { key: 'Social Time', label: 'Social Time', color: colors.sky },
  { key: 'Beauty & Relaxation', label: 'Beauty & Relaxation', color: colors.rose },
  { key: 'Learning', label: 'Learning', color: colors.forest },
  { key: 'Places to Visit', label: 'Places to Visit', color: colors.taupe },
  { key: 'Solo Dates', label: 'Solo Dates', color: '#D8B4A0' },
];

export function joyCategoryOf(key: string) {
  return joyCategories.find((c) => c.key === key) ?? joyCategories[0];
}

export type JoyStatus = 'idea' | 'planned' | 'completed' | 'postponed';
export const joyStatuses: { key: JoyStatus; label: string }[] = [
  { key: 'idea', label: 'Wishlist' },
  { key: 'planned', label: 'Planned' },
  { key: 'completed', label: 'Done' },
  { key: 'postponed', label: 'Later' },
];
