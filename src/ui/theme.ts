import { useColorScheme } from 'react-native';

export const lightColors = {
  background: '#F5F4EF',
  surface: '#FFFFFF',
  surfaceMuted: '#ECEBE5',
  ink: '#182330',
  inkMuted: '#68727C',
  border: '#E2E1DB',
  primary: '#173D4B',
  primarySoft: '#DCE9E8',
  accent: '#D9A441',
  positive: '#26735A',
  positiveSoft: '#DDEDE5',
  negative: '#B6534D',
  negativeSoft: '#F5E1DC',
  investment: '#7A5B9E',
  investmentSoft: '#E9E1F1',
  neutral: '#8A8175',
  white: '#FFFFFF',
};

export const darkColors = {
  background: '#121A1D',
  surface: '#1C282B',
  surfaceMuted: '#273539',
  ink: '#F4F1E9',
  inkMuted: '#AAB5B5',
  border: '#344448',
  primary: '#B9D4D0',
  primarySoft: '#294344',
  accent: '#E6B75C',
  positive: '#8BC6A8',
  positiveSoft: '#204638',
  negative: '#F0A19A',
  negativeSoft: '#4A2928',
  investment: '#C6A7E1',
  investmentSoft: '#392E46',
  neutral: '#B9B0A4',
  white: '#FFFFFF',
};

export type AppColors = typeof lightColors;

export function useAppColors(): AppColors {
  return useColorScheme() === 'dark' ? darkColors : lightColors;
}

export const spacing = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 44,
};

export const radii = {
  sm: 10,
  md: 16,
  lg: 24,
  pill: 999,
};
