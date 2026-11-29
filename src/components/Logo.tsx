// Logo Prems : le 1 et le P partagent la même barre (drapeau du 1 en bleu).
import Svg, { G, Path } from 'react-native-svg';
import { useTheme } from '../theme/tokens';

export function LogoMark({ size = 32 }: { size?: number }) {
  const { c } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="Prems">
      <G transform="translate(-1.5 -1)" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth={12}>
        <Path d="M50 24 L31 39" stroke={c.accent} />
        <Path d="M50 24 V78" stroke={c.text} />
        <Path d="M50 24 H58 A13 13 0 0 1 58 50 H50" stroke={c.text} />
      </G>
    </Svg>
  );
}
