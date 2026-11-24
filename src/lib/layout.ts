import { useWindowDimensions } from 'react-native';

/** Points de rupture : barre latérale dès 960 px, deux colonnes dès 720 px de contenu. */
export function useLayout() {
  const { width } = useWindowDimensions();
  const wide = width >= 960;
  const content = Math.min(1080, width - (wide ? SIDEBAR : 0));
  return { wide, columns: content >= 720 ? 2 : 1 };
}
export const SIDEBAR = 232;
export const MAX_CONTENT = 1080;
