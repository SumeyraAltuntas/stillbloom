export const colors = {
  ivory: '#F7F5F0',
  cream: '#F0EDE5',
  paper: '#FFFDF9', // the single card surface
  sage: '#A5AD9A',
  sageSoft: '#DDE1D6',
  forest: '#49584C',
  taupe: '#A99E91',
  charcoal: '#30332F',
  muted: '#67645D', // readable secondary text (AA on ivory)
  control: '#7F8A78', // outlines of unselected controls (3:1 on cards)
  rose: '#B88F91',
  roseSoft: '#EFE3E2',
  line: '#E3DED4',
  // warm pops
  terracotta: '#C47A5A',
  terracottaText: '#955234', // terracotta for small text (4.7:1 or better on every surface)
  butter: '#EBD38E',
  blush: '#EBC9C2',
  lavender: '#C9C3DA',
  sky: '#A9C2CC',
  ink: '#4A4F5C', // handwritten notes
} as const;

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
  shadowColor: '#30332F',
  shadowOpacity: 0.025,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 1,
} as const;
