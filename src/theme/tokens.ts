// Jetons du design system Face B v0.1 (clair / sombre).
import { useColorScheme } from 'react-native';

const brand = {
  violet: '#5B3DF5',
  navy: '#1B1A2E',
  coral: '#FF6B4A',
  sun: '#FFD84D',
  mint: '#B8F2D0',
  lavender: '#E6E0FF',
  blush: '#FFE3DB',
  gold: '#F2C230',
  silver: '#C9CCD6',
  bronze: '#D98E4F',
};

export const light = {
  ...brand,
  bg: '#FFFDF7',
  surface: '#FFFFFF',
  sand: '#F4F1E8',
  line: '#E6E2D6',
  text: '#1B1A2E',
  text2: '#3B3A52',
  text3: '#5E5C75',
  stroke: '#1B1A2E',
  shadow: '#1B1A2E',
  primary: '#5B3DF5',
  onPrimary: '#FFFFFF',
  disabledBg: '#F4F1E8',
  disabledStroke: '#C9C5B8',
  disabledText: '#8E8AA0',
  success: '#127A43',
  successBg: '#DDF5E7',
  error: '#B83A1F',
  errorBg: '#FDE3DC',
  warning: '#8A5A00',
  warningBg: '#FFF1C9',
  info: '#2457C5',
  infoBg: '#E1EAFE',
};

export type Palette = typeof light;

export const dark: Palette = {
  ...light,
  bg: '#14132A',
  surface: '#201F3B',
  sand: '#2A2948',
  line: '#34335A',
  text: '#FFF8EA',
  text2: '#CFCBE0',
  text3: '#9B98B5',
  stroke: '#4A4878',
  shadow: '#07061A',
  primary: '#8A73FF',
  onPrimary: '#14132A',
  disabledBg: '#2A2948',
  disabledStroke: '#4A4878',
  disabledText: '#6F6C8F',
  success: '#5FD39A',
  successBg: '#1E3B30',
  error: '#FF8F75',
  errorBg: '#45242A',
  warning: '#FFD27A',
  warningBg: '#3D3420',
  info: '#8FB0FF',
  infoBg: '#232F55',
};

export const space = { xs: 4, s: 8, m: 12, l: 16, screen: 20, xl: 24, section: 32, xxl: 48 } as const;
export const radius = { sticker: 8, field: 14, card: 18, sheet: 28, cover: 10, pill: 999 } as const;
export const shadow = { s: 2, m: 4, l: 6 } as const;

export const font = {
  display: 'Unbounded_900Black',
  title: 'Unbounded_700Bold',
  titleMedium: 'Unbounded_500Medium',
  body: 'Manrope_500Medium',
  bodySemi: 'Manrope_600SemiBold',
  bodyBold: 'Manrope_700Bold',
  bodyHeavy: 'Manrope_800ExtraBold',
} as const;

export function useTheme() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  return { c: isDark ? dark : light, isDark };
}
