// uBIQ IriZ design tokens — taken from ubiqautomation.com/iriz-app
export const colors = {
  bg: '#111113',
  bgPhone: '#111113',
  // Apple dark-mode grouped backgrounds and separators.
  // Neutral warm graphite: calm and premium, with violet kept for small accents only.
  surface: '#1E1E21',
  surfaceLow: '#18181B',
  surfaceHigh: '#2A2A2E',
  surfaceActive: '#333338',
  border: 'rgba(84,84,88,0.42)',
  borderStrong: 'rgba(84,84,88,0.7)',

  text: '#FFFFFF',
  textSoft: 'rgba(235,235,245,0.86)',
  textMuted: 'rgba(235,235,245,0.6)',
  textFaint: 'rgba(235,235,245,0.42)',
  textOnLight: '#121016',

  primary: '#7B2CBF',
  primaryDeep: '#5A189A',
  lavender: '#D9C2FF',
  lavenderMid: '#C9A6FF',
  violet: '#B47CF0',

  bubbleUser: '#E9E6E1',
  bubbleIriz: '#262628',

  success: '#7FD9A0',
  warning: '#F6AE5B',
  danger: '#FF7A70',
};

/** Removes the browser focus outline on web; focus is shown by our own border instead. */
export const noOutline = { outlineStyle: 'none', outlineWidth: 0 } as unknown as Record<string, never>;

export const fonts = {
  extralight: 'PlusJakartaSans_200ExtraLight',
  light: 'PlusJakartaSans_300Light',
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
};

export const radius = {
  sm: 8,
  md: 11,
  lg: 16,
  xl: 20,
  pill: 999,
};

export const space = (n: number) => n * 4;

export const type = {
  title: { fontFamily: fonts.light, fontSize: 26, color: colors.text, letterSpacing: -0.9 },
  screenTitle: { fontFamily: fonts.light, fontSize: 20, color: colors.text, letterSpacing: -0.5 },
  h2: { fontFamily: fonts.regular, fontSize: 17, color: colors.text, letterSpacing: -0.35 },
  body: { fontFamily: fonts.regular, fontSize: 14, color: colors.text },
  small: { fontFamily: fonts.regular, fontSize: 12.5, color: colors.textMuted },
  tiny: { fontFamily: fonts.medium, fontSize: 11, color: colors.textFaint },
} as const;
