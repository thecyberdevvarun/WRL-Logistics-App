import { Platform, type TextStyle, type ViewStyle } from 'react-native';

/**
 * Design tokens. The palette is the original WRL "amber beam on ink" identity,
 * extended into a full dark system (warehouses are dim; dark-only on purpose).
 */
export const colors = {
  canvas: '#0A0E14',
  surface: '#121823',
  surfaceRaised: '#1A2230',
  surfaceInset: '#0D121B',
  line: '#222C3B',
  lineStrong: '#34415A',

  amber: '#FFB020',
  amberBright: '#FFC857',
  amberDeep: '#F08C00',
  amberInk: '#1A1204',

  green: '#35D399',
  red: '#FF5C5C',
  blue: '#6AB0FF',

  text: '#EEF1F6',
  textMuted: '#8E98AA',
  textDim: '#5D687A',
} as const;

/** "#RRGGBB" + 0..1 -> "rgba(r,g,b,a)" */
export function alpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

export const fonts = {
  regular: 'SpaceGrotesk_400Regular',
  medium: 'SpaceGrotesk_500Medium',
  semibold: 'SpaceGrotesk_600SemiBold',
  bold: 'SpaceGrotesk_700Bold',
  mono: 'JetBrainsMono_400Regular',
  monoBold: 'JetBrainsMono_600SemiBold',
} as const;

export const radius = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

/** Content never stretches beyond this on tablets / rotated scanners. */
export const MAX_CONTENT_WIDTH = 560;

export const type = {
  display: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 34, letterSpacing: -0.4, color: colors.text },
  title: { fontFamily: fonts.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.2, color: colors.text },
  heading: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, color: colors.text },
  body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.text },
  muted: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18, color: colors.textMuted },
  label: {
    fontFamily: fonts.medium,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  eyebrow: {
    fontFamily: fonts.monoBold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: colors.amber,
  },
  mono: { fontFamily: fonts.mono, fontSize: 14, lineHeight: 20, color: colors.text },
} satisfies Record<string, TextStyle>;

export const shadow = {
  card: Platform.select<ViewStyle>({
    android: { elevation: 2 },
    default: { shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
  }) as ViewStyle,
  glow: {
    shadowColor: colors.amber,
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  } satisfies ViewStyle,
};
