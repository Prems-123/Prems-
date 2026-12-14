/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateRule, mondayOf, parseRule, type BadgeInput } from './badges.ts';

const NOW = Date.parse('2026-12-14T12:00:00Z'); // lundi

/** Album sorti le vendredi `day` (verrouillé la veille), avec ses ventes réelles. */
const album = (id: string, day: string, realTotal: number | null) => ({
  id, release_date: day, locks_at: `${day}T00:00:00+01:00`, cancelled: false, realTotal, publishedAt: realTotal != null ? `${day}T18:00:00Z` : null,
});

const base: BadgeInput = {
  now: NOW,
  joinedAt: '2026-10-01T10:00:00Z',
  userId: 'me',
  albums: [
    album('a', '2026-11-06', 20000),
    album('b', '2026-11-13', 60000),
    album('c', '2026-11-20', 10000),
    album('d', '2026-11-27', 5000),
    album('e', '2026-12-04', null),
  ],
  predictions: [],
  scores: [],
  leagues: [],
};
const withPreds = (preds: [string, number][]): BadgeInput => ({
  ...base, predictions: preds.map(([album_id, total], i) => ({ album_id, total, created_at: `2026-11-0${i + 1}T10:00:00Z` })),
});

test('mondayOf : lundi de la semaine', () => {
  assert.equal(mondayOf('2026-11-06'), '2026-11-02'); // vendredi → lundi
  assert.equal(mondayOf('2026-11-02'), '2026-11-02');
  assert.equal(mondayOf('2026-11-08'), '2026-11-02'); // dimanche
});

test('nombre de pronos : progression puis déblocage daté', () => {
  const s = evaluateRule({ type: 'predictions_count', min: 5 }, withPreds([['a', 1], ['b', 1], ['c', 1]]));
  assert.deepEqual([s.unlocked, s.current, s.target], [false, 3, 5]);
  const ok = evaluateRule({ type: 'predictions_count', min: 2 }, withPreds([['a', 1], ['b', 1], ['c', 1]]));
  assert.equal(ok.unlocked, true);
  assert.equal(ok.since, '2026-11-02T10:00:00Z');
});

test('pronos précis : à moins de X %, et exact à l\'unité pour 0 %', () => {
  const input = withPreds([['a', 20100], ['b', 60000], ['c', 13000]]); // +0,5 %, exact, +30 %
  assert.equal(evaluateRule({ type: 'close_calls', max_gap_pct: 1, count: 2 }, input).unlocked, true);
  assert.equal(evaluateRule({ type: 'close_calls', max_gap_pct: 1, count: 3 }, input).current, 2);
  assert.equal(evaluateRule({ type: 'close_calls', max_gap_pct: 0, count: 1 }, input).unlocked, true);
  assert.equal(evaluateRule({ type: 'close_calls', max_gap_pct: 0, count: 2 }, input).unlocked, false);
});

test('un album non publié ne compte pas', () => {
  assert.equal(evaluateRule({ type: 'close_calls', max_gap_pct: 50, count: 1 }, withPreds([['e', 1000]])).unlocked, false);
});

test('gros album : ventes minimum et précision', () => {
  assert.equal(evaluateRule({ type: 'big_album', min_sales: 50000, max_gap_pct: 10 }, withPreds([['b', 56000]])).unlocked, true);
  assert.equal(evaluateRule({ type: 'big_album', min_sales: 50000, max_gap_pct: 10 }, withPreds([['b', 50000]])).unlocked, false); // −16,7 %
  assert.equal(evaluateRule({ type: 'big_album', min_sales: 50000, max_gap_pct: 10 }, withPreds([['a', 20000]])).unlocked, false); // album trop petit
});

test('gros raté : plus de X % d\'écart, dans les deux sens', () => {
  assert.equal(evaluateRule({ type: 'big_miss', min_gap_pct: 50 }, withPreds([['a', 9000]])).unlocked, true); // −55 %
  assert.equal(evaluateRule({ type: 'big_miss', min_gap_pct: 50 }, withPreds([['c', 16000]])).unlocked, true); // +60 %
  assert.equal(evaluateRule({ type: 'big_miss', min_gap_pct: 50 }, withPreds([['a', 12000]])).unlocked, false); // −40 %
});

test('série de semaines : semaines de sorties consécutives', () => {
  const four = withPreds([['a', 1], ['b', 1], ['c', 1], ['d', 1]]);
  assert.equal(evaluateRule({ type: 'weekly_streak', weeks: 4 }, four).unlocked, true);
  const broken = withPreds([['a', 1], ['b', 1], ['d', 1]]);
  assert.equal(evaluateRule({ type: 'weekly_streak', weeks: 4 }, broken).current, 2);
});

test('semaine sans prono : seulement après l\'inscription, semaine terminée', () => {
  const all = withPreds([['a', 1], ['b', 1], ['c', 1], ['d', 1], ['e', 1]]);
  assert.equal(evaluateRule({ type: 'skipped_week' }, all).unlocked, false);
  const missed = withPreds([['a', 1], ['b', 1], ['d', 1], ['e', 1]]);
  assert.equal(evaluateRule({ type: 'skipped_week' }, missed).unlocked, true);
  // Inscrit après ces semaines : rien à lui reprocher.
  assert.equal(evaluateRule({ type: 'skipped_week' }, { ...base, joinedAt: '2026-12-10T10:00:00Z' }).unlocked, false);
});

test('ligues : même personne dans N ligues, ligue fondée de N membres', () => {
  const input: BadgeInput = {
    ...base,
    leagues: [
      { id: 'l1', owner_id: 'me', members: ['me', 'nico', 'sam'] },
      { id: 'l2', owner_id: 'x', members: ['me', 'nico'] },
      { id: 'l3', owner_id: 'y', members: ['me', 'nico', 'sam', 'lea', 'tom'] },
    ],
  };
  assert.equal(evaluateRule({ type: 'shared_leagues', leagues: 3 }, input).unlocked, true);
  assert.equal(evaluateRule({ type: 'shared_leagues', leagues: 4 }, input).current, 3);
  assert.equal(evaluateRule({ type: 'league_founder', members: 5 }, input).current, 3); // l3 n'est pas à moi
  assert.equal(evaluateRule({ type: 'leagues_count', min: 3 }, input).unlocked, true);
});

test('points : meilleur album et cumul', () => {
  const input: BadgeInput = { ...base, scores: [{ album_id: 'a', points: 950 }, { album_id: 'b', points: 300 }] };
  assert.equal(evaluateRule({ type: 'top_score', min_points: 900 }, input).unlocked, true);
  assert.equal(evaluateRule({ type: 'points_total', min: 1000 }, input).unlocked, true);
  assert.equal(evaluateRule({ type: 'points_total', min: 2000 }, input).current, 1250);
});

test('parseRule : refuse une règle inconnue ou incomplète', () => {
  assert.deepEqual(parseRule({ type: 'predictions_count', min: 5 }), { type: 'predictions_count', min: 5 });
  assert.equal(parseRule({ type: 'inconnue' }), null);
  assert.equal(parseRule({ type: 'close_calls', count: 1 }), null);
  assert.deepEqual(parseRule({ type: 'skipped_week' }), { type: 'skipped_week' });
});
