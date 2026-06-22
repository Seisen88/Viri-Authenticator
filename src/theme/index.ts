import { StyleSheet } from 'react-native';

export const darkColors = {
  black: '#000000',
  white: '#FFFFFF',
  gray100: '#F5F5F5',
  gray200: '#E5E5E5',
  gray300: '#D4D4D4',
  gray400: '#A3A3A3',
  gray500: '#737373',
  gray600: '#525252',
  gray700: '#404040',
  gray800: '#262626',
  gray900: '#171717',
  expiring: '#DC2626',
  expiringBg: 'rgba(220, 38, 38, 0.12)',
  surface: '#111111',
  surfaceElevated: '#1A1A1A',
  border: '#2A2A2A',
  borderLight: '#3A3A3A',
  // Semantic aliases
  background: '#000000',
  card: '#1A1A1A',
  text: '#FFFFFF',
  textSecondary: '#A3A3A3',
  textMuted: '#525252',
} as const;

export const lightColors = {
  black: '#FFFFFF',
  white: '#000000',
  gray100: '#1A1A1A',
  gray200: '#2D2D2D',
  gray300: '#525252',
  gray400: '#737373',
  gray500: '#909090',
  gray600: '#B0B0B0',
  gray700: '#D0D0D0',
  gray800: '#E8E8E8',
  gray900: '#F5F5F5',
  expiring: '#DC2626',
  expiringBg: 'rgba(220, 38, 38, 0.10)',
  surface: '#F0F0F0',
  surfaceElevated: '#FFFFFF',
  border: '#E0E0E0',
  borderLight: '#CCCCCC',
  // Semantic aliases
  background: '#F5F5F5',
  card: '#FFFFFF',
  text: '#000000',
  textSecondary: '#737373',
  textMuted: '#B0B0B0',
} as const;

export type ColorTheme = typeof darkColors;

// Default export kept for files not yet migrated
export const Colors = darkColors;

export const Typography = {
  fontSizeXs: 11,
  fontSizeSm: 13,
  fontSizeMd: 15,
  fontSizeLg: 17,
  fontSizeXl: 20,
  fontSize2xl: 24,
  fontSize3xl: 32,
  fontSize4xl: 40,

  fontWeightNormal: '400' as const,
  fontWeightMedium: '500' as const,
  fontWeightSemibold: '600' as const,
  fontWeightBold: '700' as const,

  lineHeightSm: 18,
  lineHeightMd: 22,
  lineHeightLg: 26,
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
} as const;

export const BorderRadius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  full: 9999,
} as const;

export const globalStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: darkColors.black,
  },
  safeArea: {
    flex: 1,
    backgroundColor: darkColors.black,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: darkColors.border,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
