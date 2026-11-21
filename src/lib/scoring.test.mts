/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accuracyPct, closeness, scorePrediction, SCORING_CONFIG, type ScoringConfig } from './scoring.ts';

const noSmoothing: ScoringConfig = {
  ...SCORING_CONFIG,
  smoothing: { physical: 0, download: 0, streaming: 0, total: 0 },
};

const detail = { mode: 'detail' as const, physical: 4200, download: 180, streaming: 21000 };

test('prono pile = maximum de points, dans les deux modes', () => {
  const p = { physical: 4200, download: 180, streaming: 21000 };
  assert.equal(scorePrediction(p, detail).points, 1000);
  assert.equal(scorePrediction(p, { mode: 'total', total: 25380 }).points, 1000);
});

test('les deux modes ont le même maximum', () => {
  const p = { physical: 1, download: 1, streaming: 1 };
  assert.equal(scorePrediction(p, detail).maxPoints, SCORING_CONFIG.maxPoints);
  assert.equal(scorePrediction(p, { mode: 'total', total: 10 }).maxPoints, SCORING_CONFIG.maxPoints);
});

test('symétrie : ×2 et ÷2 coûtent pareil (sans lissage)', () => {
  const over = closeness(2000, 1000, 0, 3);
  const under = closeness(500, 1000, 0, 3);
  assert.equal(over, under);
  assert.equal(over, 1 / 8);
});

test('plus on est loin, moins on marque', () => {
  const pts = [0, 0.05, 0.1, 0.25, 0.5, 1].map(
    (g) => scorePrediction({ physical: 0, download: 0, streaming: 0 + Math.round(20000 * (1 + g)) }, { mode: 'total', total: 20000 }, noSmoothing).points,
  );
  for (let i = 1; i < pts.length; i++) assert.ok(pts[i] < pts[i - 1], `${pts}`);
});

test('mode total : seule la somme compte, pas la répartition', () => {
  const a = { physical: 10000, download: 0, streaming: 15380 };
  const b = { physical: 0, download: 380, streaming: 25000 };
  const r = { mode: 'total' as const, total: 25380 };
  assert.equal(scorePrediction(a, r).points, 1000);
  assert.equal(scorePrediction(b, r).points, 1000);
});

test('mode détail : la répartition compte', () => {
  const wrongSplit = { physical: 0, download: 180, streaming: 25200 }; // bon total, mauvaise répartition
  const s = scorePrediction(wrongSplit, detail);
  assert.ok(s.points < 700, `points=${s.points}`);
  assert.equal(s.lines.find((l) => l.key === 'download')!.points, 200);
});

test('chiffre réel à 0 : 0 pronostiqué = plein, sinon pénalité douce grâce au lissage', () => {
  assert.equal(closeness(0, 0, 10, 3), 1);
  assert.equal(closeness(0, 0, 0, 3), 1);
  const c = closeness(10, 0, 10, 3);
  assert.ok(c > 0 && c < 1);
  assert.equal(c, 1 / 8);
});

test('lissage : se tromper de 20 téléchargements sur 150 coûte peu', () => {
  const c = closeness(170, 150, SCORING_CONFIG.smoothing.download, SCORING_CONFIG.k);
  assert.ok(c > 0.65 && c < 0.8, `c=${c}`);
});

test('pas de prono = 0 point', () => {
  assert.equal(scorePrediction(null, detail).points, 0);
  assert.equal(scorePrediction(null, { mode: 'total', total: 1000 }).points, 0);
});

test('entrées invalides refusées', () => {
  assert.throws(() => closeness(-1, 10, 0, 3), RangeError);
  assert.throws(() => closeness(1.5, 10, 0, 3), RangeError);
});

test('écart signé et précision', () => {
  const s = scorePrediction({ physical: 4620, download: 180, streaming: 21000 }, detail);
  assert.equal(s.lines[0].gap, 0.1);
  assert.equal(s.lines[1].gap, 0);
  const acc = accuracyPct({ physical: 0, download: 0, streaming: 900 }, { mode: 'total', total: 1000 });
  assert.equal(Math.round(acc!), 90);
  assert.equal(accuracyPct({ physical: 0, download: 0, streaming: 1 }, { mode: 'total', total: 0 }), null);
});
