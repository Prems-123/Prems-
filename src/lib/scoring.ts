/**
 * Face B — calcul des points.
 *
 * Fonction pure, sans dépendance : elle ne connaît ni la base ni l'interface.
 * Tous les réglages sont dans SCORING_CONFIG, à ajuster ici puis à vérifier
 * avec `npm test` et `npm run score:table`.
 *
 * Principe (façon GeoGuessr) : plus le prono est proche du chiffre réel, plus
 * il rapporte. On compare par RAPPORT (symétrique : ×2 et ÷2 coûtent pareil),
 * avec un petit lissage c pour les canaux à petits chiffres :
 *
 *   proximité = ((min(p, r) + c) / (max(p, r) + c)) ^ k      ∈ [0, 1]
 *
 * Deux modes, même maximum de points :
 *  - "detail" : le SNEP (ou le modérateur) a les 3 canaux → un score par canal,
 *    pondéré, puis additionné ;
 *  - "total"  : seul le total est publié → on compare la somme des 3 canaux
 *    du joueur au total publié, sans tenir compte de sa répartition.
 */

export type Channel = 'physical' | 'download' | 'streaming';

export const CHANNELS: readonly Channel[] = ['physical', 'download', 'streaming'];

/** Les 3 chiffres d'un prono ou d'un résultat, en unités (streaming = équivalents ventes). */
export type ChannelSplit = Record<Channel, number>;

export type Result =
  | { mode: 'detail'; physical: number; download: number; streaming: number }
  | { mode: 'total'; total: number };

export type ScoringConfig = {
  /** Points maximum pour un album, quel que soit le mode. */
  maxPoints: number;
  /** Raideur de la courbe : plus k est grand, plus un écart coûte cher. */
  k: number;
  /** Part de chaque canal dans maxPoints en mode "detail" (somme = 1). */
  weights: Record<Channel, number>;
  /** Lissage par canal (en unités) : évite la division par zéro et adoucit les petits chiffres. */
  smoothing: Record<Channel | 'total', number>;
};

export const SCORING_CONFIG: ScoringConfig = {
  maxPoints: 1000,
  k: 3,
  weights: { physical: 0.35, download: 0.2, streaming: 0.45 },
  smoothing: { physical: 50, download: 10, streaming: 100, total: 100 },
};

export type LineScore = {
  key: Channel | 'total';
  guess: number;
  real: number;
  /** Écart relatif signé (0,1 = +10 %), null si le réel vaut 0. */
  gap: number | null;
  points: number;
  maxPoints: number;
};

export type ScoreBreakdown = {
  mode: Result['mode'];
  points: number;
  maxPoints: number;
  lines: LineScore[];
};

export function sumSplit(s: ChannelSplit): number {
  return s.physical + s.download + s.streaming;
}

function assertCount(n: number, label: string): void {
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`${label} doit être un entier positif ou nul (reçu : ${n})`);
  }
}

/** Proximité entre 0 et 1 (1 = pile). */
export function closeness(guess: number, real: number, smoothing: number, k: number): number {
  assertCount(guess, 'prono');
  assertCount(real, 'chiffre réel');
  const lo = Math.min(guess, real) + smoothing;
  const hi = Math.max(guess, real) + smoothing;
  if (hi === 0) return 1; // 0 contre 0 sans lissage
  return Math.pow(lo / hi, k);
}

function line(
  key: LineScore['key'],
  guess: number,
  real: number,
  maxPoints: number,
  cfg: ScoringConfig,
): LineScore {
  const c = closeness(guess, real, cfg.smoothing[key], cfg.k);
  return {
    key,
    guess,
    real,
    gap: real === 0 ? null : (guess - real) / real,
    points: Math.round(maxPoints * c),
    maxPoints,
  };
}

/**
 * Points d'un prono pour un album.
 * - prediction null (pas de prono) → 0 point.
 */
export function scorePrediction(
  prediction: ChannelSplit | null,
  result: Result,
  cfg: ScoringConfig = SCORING_CONFIG,
): ScoreBreakdown {
  if (result.mode === 'detail') {
    const lines = CHANNELS.map((ch) =>
      prediction
        ? line(ch, prediction[ch], result[ch], Math.round(cfg.maxPoints * cfg.weights[ch]), cfg)
        : { key: ch, guess: 0, real: result[ch], gap: null, points: 0, maxPoints: Math.round(cfg.maxPoints * cfg.weights[ch]) },
    );
    return {
      mode: 'detail',
      points: lines.reduce((a, l) => a + l.points, 0),
      maxPoints: lines.reduce((a, l) => a + l.maxPoints, 0),
      lines,
    };
  }
  const l = prediction
    ? line('total', sumSplit(prediction), result.total, cfg.maxPoints, cfg)
    : { key: 'total' as const, guess: 0, real: result.total, gap: null, points: 0, maxPoints: cfg.maxPoints };
  return { mode: 'total', points: l.points, maxPoints: cfg.maxPoints, lines: [l] };
}

/** Précision d'un prono (0–100 %), pour le profil : 100 − écart relatif absolu sur le total, plancher 0. */
export function accuracyPct(prediction: ChannelSplit, result: Result): number | null {
  const real = result.mode === 'total' ? result.total : sumSplit(result);
  if (real === 0) return null;
  const gap = Math.abs(sumSplit(prediction) - real) / real;
  return Math.max(0, 100 * (1 - gap));
}
