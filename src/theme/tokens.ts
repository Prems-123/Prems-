// Jetons du design system Face B v0.2 « Édito » (clair / sombre).
// Papier chaud, encre presque noire, filets fins ; une seule couleur
// d'accent (lie-de-vin) réservée aux liens et aux points d'attention.
import { useColorScheme } from 'react-native';

export const light = {
  bg: '#F4F2EE', // papier
  surface: '#FFFFFF',
  sand: '#ECE9E3', // aplat discret (champs, avatars, sélection)
  line: '#DDD8CF', // filets
  text: '#161514',
  text2: '#4A4640',
  text3: '#6B6760',
  primary: '#161514', // boutons principaux : encre
  onPrimary: '#FFFFFF',
  accent: '#8A2B1F', // liens, « ferme bientôt »
  disabledBg: '#E4E0D8',
  disabledText: '#8C877E',
  success: '#1E6B45',
  successBg: '#E3EFE6',
  error: '#A3341F',
  errorBg: '#F6E3DE',
  warning: '#7A5600',
  warningBg: '#F5ECD6',
  info: '#2B4A6F',
  infoBg: '#E5EBF1',
  overlay: 'rgba(22,21,20,0.16)',
};

export type Palette = typeof light;

export const dark: Palette = {
  bg: '#121110',
  surface: '#1C1B19',
  sand: '#272522',
  line: '#34312D',
  text: '#F2EFE9',
  text2: '#C9C4BA',
  text3: '#9A948A',
  primary: '#F2EFE9',
  onPrimary: '#121110',
  accent: '#E39A86',
  disabledBg: '#272522',
  disabledText: '#6F6A62',
  success: '#7CC79A',
  successBg: '#1D2E23',
  error: '#F09682',
  errorBg: '#3A221D',
  warning: '#E8C377',
  warningBg: '#332A17',
  info: '#9DB8D9',
  infoBg: '#1E2833',
  overlay: 'rgba(0,0,0,0.4)',
};

export const space = { xs: 4, s: 8, m: 12, l: 16, screen: 20, xl: 24, section: 32, xxl: 48 } as const;
export const radius = { field: 10, card: 14, cover: 4, pill: 999 } as const;

export const font = {
  /** Titres : sérif italique, registre édito / mode. */
  display: 'InstrumentSerif_400Regular_Italic',
  displayRoman: 'InstrumentSerif_400Regular',
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semi: 'Inter_600SemiBold',
} as const;

export function useTheme() {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  return { c: isDark ? dark : light, isDark };
}
