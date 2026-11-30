// Jetons du design system Face B v0.2 « Épure » (clair / sombre).
// Fond gris très clair, cartes blanches sans contour, une seule couleur
// d'accent (bleu) pour les actions, les liens et les curseurs.
import { useColorScheme } from 'react-native';

export const light = {
  bg: '#F5F5F7',
  surface: '#FFFFFF',
  sand: '#F2F2F5', // aplat discret (champs, étiquettes, sélection)
  line: '#E5E5EA', // séparateurs
  text: '#1D1D1F',
  text2: '#3A3A3C',
  text3: '#6E6E73',
  primary: '#0A66D6', // boutons, liens, curseurs
  onPrimary: '#FFFFFF',
  accent: '#0A66D6',
  live: '#34A853', // point « ouvert »
  disabledBg: '#E5E5EA',
  disabledText: '#8E8E93',
  success: '#1E7F4F',
  successBg: '#E3F3EA',
  error: '#C4321F',
  errorBg: '#FCE7E3',
  warning: '#8A5A00',
  warningBg: '#FFF4D6',
  info: '#0A4FA6',
  infoBg: '#E6F0FC',
  overlay: 'rgba(0,0,0,0.16)',
};

export type Palette = typeof light;

export const dark: Palette = {
  bg: '#0E0F12', // presque noir, légèrement froid (le noir pur paraît dur)
  surface: '#1C1C1E',
  sand: '#2C2C2E',
  line: '#38383A',
  text: '#F5F5F7',
  text2: '#D1D1D6',
  text3: '#98989D',
  primary: '#1F6FE0',
  onPrimary: '#FFFFFF',
  accent: '#4C95FF',
  live: '#30D158',
  disabledBg: '#2C2C2E',
  disabledText: '#636366',
  success: '#30D158',
  successBg: '#16301F',
  error: '#FF6B5A',
  errorBg: '#3A1D19',
  warning: '#FFD60A',
  warningBg: '#332B0A',
  info: '#64A8FF',
  infoBg: '#14243A',
  overlay: 'rgba(0,0,0,0.5)',
};

export const space = { xs: 4, s: 8, m: 12, l: 16, screen: 20, xl: 24, section: 32, xxl: 48 } as const;
export const radius = { field: 10, card: 16, cover: 8, button: 14, pill: 999 } as const;

export const font = {
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semi: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export function useTheme() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  return { c: isDark ? dark : light, isDark };
}
