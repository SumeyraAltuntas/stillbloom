import { DynamicColorIOS, Platform, useColorScheme, type ColorValue } from 'react-native';

/**
 * The palette, in daylight and in the evening (dark mode). Names describe the role, not the hue:
 * `ivory` is always the page and `charcoal` always the main text, whichever mode is on.
 * Every text pair meets WCAG AA in both modes.
 */
const light = {
  ivory: '#F7F5F0', // the page
  cream: '#F0EDE5',
  paper: '#FFFDF9', // the single card surface
  sage: '#A5AD9A',
  sageSoft: '#DDE1D6',
  forest: '#49584C', // primary actions and links
  taupe: '#A99E91',
  charcoal: '#30332F', // main text
  muted: '#67645D', // secondary text
  control: '#7F8A78', // outlines of unselected controls (3:1 on cards)
  hand: '#55605A', // quiet supporting lines
  rose: '#B88F91',
  roseSoft: '#EFE3E2',
  line: '#E3DED4',
  danger: '#8A5A5C', // errors and destructive buttons
  // warm pops
  terracotta: '#C47A5A',
  terracottaText: '#955234', // terracotta for small text
  butter: '#EBD38E',
  blush: '#EBC9C2',
  peach: '#F6D9C6',
  lavender: '#C9C3DA',
  lavenderDeep: '#7D7696',
  sky: '#A9C2CC',
  water: '#5E7F8C',
  ink: '#4A4F5C', // handwritten notes
  // special surfaces
  note: '#FFFBEF',
  envelope: '#F4EFDF',
  loveCard: '#F3EAE4',
  surprise: '#F7EBE7',
};

const dark: typeof light = {
  ivory: '#1D1C1A',
  cream: '#26241F',
  paper: '#272521',
  sage: '#7F8B76',
  sageSoft: '#323A30',
  forest: '#A9BEA2',
  taupe: '#8D857A',
  charcoal: '#EEE9E0',
  muted: '#ABA498',
  control: '#8F9A87',
  hand: '#C9CCC3',
  rose: '#C79A9C',
  roseSoft: '#3A2D2D',
  line: '#3A3732',
  danger: '#E3A5A8',
  terracotta: '#D9906F',
  terracottaText: '#E8AC8E',
  butter: '#C9AE62',
  blush: '#8E6A66',
  peach: '#B98C74',
  lavender: '#8E86A8',
  lavenderDeep: '#B7B0D0',
  sky: '#6F8E99',
  water: '#8FB3C0',
  ink: '#E4E0EA',
  note: '#302D28',
  envelope: '#34302A',
  loveCard: '#342C2A',
  surprise: '#352B29',
};

type ColorName = keyof typeof light;
export type Palette = typeof light;

/** Colors that follow the iPhone's appearance automatically. */
export const colors = Object.fromEntries(
  (Object.keys(light) as ColorName[]).map((k) => [
    k,
    Platform.OS === 'ios' ? DynamicColorIOS({ light: light[k], dark: dark[k] }) : light[k],
  ]),
) as Record<ColorName, ColorValue>;

/** Plain color strings, for the few places that need them (like the splash screen). */
export const palette = { light, dark };

/** The current mode's plain color strings, for APIs that only accept strings. */
export function usePalette() {
  return useColorScheme() === 'dark' ? dark : light;
}

export const fonts = {
  serif: 'CormorantGaramond_500Medium',
  serifItalic: 'CormorantGaramond_500Medium_Italic',
  serifSemi: 'CormorantGaramond_600SemiBold',
  sans: 'Inter_400Regular',
  sansMedium: 'Inter_500Medium',
  sansSemi: 'Inter_600SemiBold',
  hand: 'Caveat_500Medium',
  handBold: 'Caveat_700Bold',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, page: 22 } as const;
export const radius = { sm: 4, md: 8, lg: 12, pill: 999 } as const;

export const shadow = {
  shadowColor: '#000000',
  shadowOpacity: 0.025,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 1,
} as const;
