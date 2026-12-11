// Affiche la courbe de points pour régler le barème : `npm run score:table`
import { scorePrediction, SCORING_CONFIG } from '../src/lib/scoring.ts';

const { kTotal, kSplit, splitWeight, maxPoints } = SCORING_CONFIG;
const totalMax = maxPoints * (1 - splitWeight);
const real = { physical: 6000, download: 200, streaming: 18800 }; // 25 000
const gaps = [0, 0.05, 0.1, 0.25, 0.5, 1];

console.log(`k total = ${kTotal}, k répartition = ${kSplit}, max = ${maxPoints} (total ${totalMax}, répartition ${maxPoints - totalMax})\n`);
console.log('Total — réel 25 000, bonne répartition');
console.log('écart   | trop haut | trop bas');
const at = (f: number) => scorePrediction({ physical: Math.round(real.physical * f), download: Math.round(real.download * f), streaming: Math.round(real.streaming * f) }, { mode: 'detail', ...real }).points;
for (const g of gaps) console.log(`${String(Math.round(g * 100)).padStart(4)} %  | ${String(at(1 + g)).padStart(9)} | ${String(at(1 - g)).padStart(8)}`);

console.log('\nRépartition — bon total (25 000), parts déplacées du streaming vers le physique');
console.log('déplacé | points');
for (const moved of [0, 0.05, 0.1, 0.2, 0.4]) {
  const m = Math.round(25000 * moved);
  const s = scorePrediction({ physical: real.physical + m, download: real.download, streaming: real.streaming - m }, { mode: 'detail', ...real });
  console.log(`${String(Math.round(moved * 100)).padStart(4)} %  | ${String(s.points).padStart(6)}`);
}
