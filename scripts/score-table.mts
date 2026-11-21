// Affiche la courbe de points pour régler k et le lissage : `npm run score:table`
import { closeness, SCORING_CONFIG } from '../src/lib/scoring.ts';

const { k, smoothing, maxPoints, weights } = SCORING_CONFIG;
const gaps = [0, 0.05, 0.1, 0.25, 0.5, 1];
const cases = [
  { label: 'Total (mode total)', key: 'total' as const, real: 25000, max: maxPoints },
  { label: 'Streaming éq. ventes', key: 'streaming' as const, real: 18000, max: maxPoints * weights.streaming },
  { label: 'Physique', key: 'physical' as const, real: 6000, max: maxPoints * weights.physical },
  { label: 'Téléchargement', key: 'download' as const, real: 200, max: maxPoints * weights.download },
];

console.log(`k = ${k}, max = ${maxPoints}\n`);
for (const c of cases) {
  console.log(`${c.label} — réel ${c.real}, lissage ${smoothing[c.key]}, max ${Math.round(c.max)} pts`);
  console.log('écart   | trop haut | trop bas');
  for (const g of gaps) {
    const up = Math.round(c.max * closeness(Math.round(c.real * (1 + g)), c.real, smoothing[c.key], k));
    const down = Math.round(c.max * closeness(Math.round(c.real * (1 - g)), c.real, smoothing[c.key], k));
    console.log(`${String(Math.round(g * 100)).padStart(4)} %  | ${String(up).padStart(9)} | ${String(down).padStart(8)}`);
  }
  console.log('');
}
