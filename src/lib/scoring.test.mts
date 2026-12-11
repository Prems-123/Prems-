/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accuracyPct, scorePrediction, splitDistance, SCORING_CONFIG, totalCloseness, type ScoringConfig } from './scoring.ts';

const noSmoothing: ScoringConfig = { ...SCORING_CONFIG, smoothing: 0 };

const detail = { mode: 'detail' as const, physical: 4200, download: 180, streaming: 21000 };

test('prono pile = maximum de points, dans les deux modes', () => {
  const p = { physical: 4200, download: 180, streaming: 21000 };
  assert.equal(scorePrediction(p, detail).points, 1000);
  assert.equal(scorePrediction(p, { mode: 'total', total: 25380 }).points, 1000);
});

test('les deux modes ont le même maximum ; en détail 800 total + 200 répartition', () => {
  const p = { physical: 1, download: 1, streaming: 1 };
  const s = scorePrediction(p, detail);
  assert.equal(s.maxPoints, SCORING_CONFIG.maxPoints);
  assert.deepEqual(s.lines.map((l) => [l.key, l.maxPoints]), [['total', 800], ['split', 200]]);
  assert.equal(scorePrediction(p, { mode: 'total', total: 10 }).maxPoints, SCORING_CONFIG.maxPoints);
});

test('symétrie : même écart en ventes au-dessus ou en dessous = mêmes points', () => {
  const r = { mode: 'total' as const, total: 50000 };
  const under = scorePrediction({ physical: 35000, download: 0, streaming: 0 }, r).points;
  const over = scorePrediction({ physical: 65000, download: 0, streaming: 0 }, r).points;
  assert.equal(under, over);
  assert.equal(totalCloseness(500, 1000, noSmoothing), totalCloseness(1500, 1000, noSmoothing));
});

test('plus on est loin, moins on marque, sans jamais tomber à 0', () => {
  const pts = [0, 0.05, 0.1, 0.25, 0.5, 1, 3].map(
    (g) => scorePrediction({ physical: 0, download: 0, streaming: Math.round(20000 * (1 + g)) }, { mode: 'total', total: 20000 }, noSmoothing).points,
  );
  for (let i = 1; i < pts.length; i++) assert.ok(pts[i] < pts[i - 1], `${pts}`);
  assert.ok(pts[pts.length - 1] >= 0);
});

test('mode total : seule la somme compte, pas la répartition', () => {
  const a = { physical: 10000, download: 0, streaming: 15380 };
  const b = { physical: 0, download: 380, streaming: 25000 };
  const r = { mode: 'total' as const, total: 25380 };
  assert.equal(scorePrediction(a, r).points, 1000);
  assert.equal(scorePrediction(b, r).points, 1000);
});

test('mode détail : bon total + mauvaise répartition garde les 800 points du total', () => {
  const wrongSplit = { physical: 0, download: 180, streaming: 25200 }; // bon total
  const s = scorePrediction(wrongSplit, detail);
  assert.equal(s.lines[0].points, 800);
  assert.ok(s.lines[1].points < 200 && s.lines[1].points > 0, `split=${s.lines[1].points}`);
});

test('le plus proche du total gagne, sauf écart de total minime', () => {
  // Plainte d'origine : A pile sur le total mais canaux inversés, B à −14 % mais bien réparti.
  const real = { mode: 'detail' as const, physical: 20000, download: 2000, streaming: 30000 };
  const a = scorePrediction({ physical: 30000, download: 2000, streaming: 20000 }, real).points;
  const b = scorePrediction({ physical: 18000, download: 1800, streaming: 25000 }, real).points;
  assert.ok(a > b, `A=${a} B=${b}`);
});

test('répartition : volume indifférent, seules les parts comptent', () => {
  assert.equal(splitDistance({ physical: 2, download: 1, streaming: 7 }, { physical: 200, download: 100, streaming: 700 }), 0);
  assert.equal(splitDistance({ physical: 10, download: 0, streaming: 0 }, { physical: 0, download: 0, streaming: 10 }), 1);
  assert.equal(splitDistance({ physical: 0, download: 0, streaming: 0 }, { physical: 0, download: 0, streaming: 10 }), 1);
});

test('chiffre réel à 0 : 0 pronostiqué = plein, sinon pénalité', () => {
  assert.equal(totalCloseness(0, 0), 1);
  assert.equal(totalCloseness(0, 0, noSmoothing), 1);
  assert.equal(totalCloseness(10, 0, noSmoothing), 0);
  const c = totalCloseness(10, 0);
  assert.ok(c > 0 && c < 1);
});

test('pas de prono = 0 point', () => {
  assert.equal(scorePrediction(null, detail).points, 0);
  assert.equal(scorePrediction(null, { mode: 'total', total: 1000 }).points, 0);
});

test('entrées invalides refusées', () => {
  assert.throws(() => totalCloseness(-1, 10), RangeError);
  assert.throws(() => totalCloseness(1.5, 10), RangeError);
  assert.throws(() => splitDistance({ physical: -1, download: 0, streaming: 0 }, { physical: 1, download: 0, streaming: 0 }), RangeError);
});

test('écart signé et précision', () => {
  const s = scorePrediction({ physical: 4200, download: 180, streaming: 23538 }, detail); // total 27 918 = +10 %
  const t = s.lines[0];
  assert.ok(t.key === 'total' && Math.abs(t.gap! - 0.1) < 1e-9);
  const acc = accuracyPct({ physical: 0, download: 0, streaming: 900 }, { mode: 'total', total: 1000 });
  assert.equal(Math.round(acc!), 90);
  assert.equal(accuracyPct({ physical: 0, download: 0, streaming: 1 }, { mode: 'total', total: 0 }), null);
});
