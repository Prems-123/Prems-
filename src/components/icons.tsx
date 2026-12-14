// Icônes Face B : trait fin arrondi, grille 24.
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type IconName = 'sorties' | 'pronos' | 'ligues' | 'profil' | 'notifs' | 'verrou' | 'delai' | 'ajouter' | 'partager' | 'monte' | 'serie' | 'valide' | 'retour' | 'suivant' | 'regles' | 'disque' | 'telecharger' | 'streaming' | 'croix' | 'badge';

export function Icon({ name, size = 24, color = '#1D1D1F', stroke = 1.7 }: { name: IconName; size?: number; color?: string; stroke?: number }) {
  const p = { fill: 'none', stroke: color, strokeWidth: stroke, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'sorties' && (<><Circle cx={12} cy={12} r={9} {...p} /><Circle cx={12} cy={12} r={2.5} {...p} /></>)}
      {name === 'pronos' && (<><Circle cx={12} cy={12} r={9} {...p} /><Circle cx={12} cy={12} r={5} {...p} /><Circle cx={12} cy={12} r={1} {...p} /></>)}
      {name === 'ligues' && <Path d="M8 4h8v5a4 4 0 0 1-8 0z M8 6H5a3 3 0 0 0 3 4 M16 6h3a3 3 0 0 1-3 4 M12 13v4 M8 20h8" {...p} />}
      {name === 'profil' && (<><Circle cx={12} cy={8} r={4} {...p} /><Path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6" {...p} /></>)}
      {name === 'notifs' && <Path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z M10 21a2 2 0 0 0 4 0" {...p} />}
      {name === 'verrou' && (<><Rect x={5} y={11} width={14} height={10} rx={2} {...p} /><Path d="M8 11V8a4 4 0 0 1 8 0v3" {...p} /></>)}
      {name === 'delai' && (<><Circle cx={12} cy={12} r={9} {...p} /><Path d="M12 7v5l3 2" {...p} /></>)}
      {name === 'ajouter' && <Path d="M12 5v14 M5 12h14" {...p} />}
      {name === 'partager' && <Path d="M12 3v12 M7 8l5-5 5 5 M5 14v6h14v-6" {...p} />}
      {name === 'monte' && <Path d="M12 19V5 M6 11l6-6 6 6" {...p} />}
      {name === 'serie' && <Path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 3 3 5 1-2 1-6 1-9z" {...p} />}
      {name === 'valide' && <Path d="M5 12l5 5 9-10" {...p} />}
      {name === 'retour' && <Path d="M15 5l-7 7 7 7" {...p} />}
      {name === 'regles' && <Path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5z M12 6v13.5" {...p} />}
      {name === 'suivant' && <Path d="M9 5l7 7-7 7" {...p} />}
      {name === 'disque' && (<><Circle cx={12} cy={12} r={9} {...p} /><Circle cx={12} cy={12} r={2} {...p} /><Path d="M12 6.5a5.5 5.5 0 0 1 5.5 5.5" {...p} /></>)}
      {name === 'telecharger' && <Path d="M12 4v11 M7 10l5 5 5-5 M5 20h14" {...p} />}
      {name === 'badge' && (<><Circle cx={12} cy={9} r={6} {...p} /><Path d="M8.5 14L7 21l5-2.5 5 2.5-1.5-7" {...p} /></>)}
      {name === 'croix' && <Path d="M6 6l12 12 M18 6L6 18" {...p} />}
      {name === 'streaming' && <Path d="M4 10v4 M8 7v10 M12 4v16 M16 8v8 M20 11v2" {...p} />}
    </Svg>
  );
}
