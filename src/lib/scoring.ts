/**
 * Prems — calcul des points.
 *
 * Fonction pure, sans dépendance : elle ne connaît ni la base ni l'interface.
 * Tous les réglages sont dans SCORING_CONFIG, à ajuster ici puis à vérifier
 * avec `npm test` et `npm run score:table`.
 *
 * Chaque album rapporte au plus 1 000 points.
 *
 *  - "detail" (les 3 canaux sont publiés) :
 *      • 80 % sur le TOTAL : écart en pourcentage, symétrique (−10 % et +10 %
 *        coûtent pareil) ;
 *      • 20 % sur la RÉPARTITION : les parts de chaque canal dans le total
 *        (ex. 38 % physique, 4 % téléchargement, 58 % streaming), quel que soit
 *        le volume. Le volume est déjà jugé par le total.
 *  - "total" (seul le total est publié) : 100 % sur le total.
 *
 *   proximité du total       = exp(−k_total × |prono − réel| / (réel + lissage))
 *   proximité de répartition = exp(−k_split × d), d = ½ Σ |part prono − part réelle| ∈ [0, 1]
 *
 * La courbe exponentielle ne tombe jamais à 0 : même un prono très loin garde
 * quelques points, et chaque point d'écart en moins rapporte.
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
  /** Part des points sur la répartition en mode "detail" (le reste va au total). */
  splitWeight: number;
  /** Raideur de la courbe du total : plus k est grand, plus un écart coûte cher. */
  kTotal: number;
  /** Raideur de la courbe de répartition. */
  kSplit: number;
  /** Lissage du total (en unités) : évite la division par zéro sur les tout petits chiffres. */
  smoothing: number;
};

export const SCORING_CONFIG: ScoringConfig = {
  maxPoints: 1000,
  splitWeight: 0.2,
  kTotal: 3,
  kSplit: 4,
  smoothing: 100,
};

/** Ligne « total » : prono et réel en ventes. */
export type TotalLine = {
  key: 'total';
  guess: number;
  real: number;
  /** Écart relatif signé (0,1 = +10 %), null si le réel vaut 0. */
  gap: number | null;
  points: number;
  maxPoints: number;
};

/** Ligne « répartition » : parts de chaque canal (0–1), prono et réel. */
export type SplitLine = {
  key: 'split';
  guess: ChannelSplit;
  real: ChannelSplit;
  /** Part du total mal placée (0 = répartition identique, 1 = rien en commun). */
  distance: number;
  points: number;
  maxPoints: number;
};

export type LineScore = TotalLine | SplitLine;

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

/** Proximité du total entre 0 et 1 (1 = pile). Symétrique : même écart en ventes = même proximité. */
export function totalCloseness(guess: number, real: number, cfg: ScoringConfig = SCORING_CONFIG): number {
  assertCount(guess, 'prono');
  assertCount(real, 'chiffre réel');
  const denom = real + cfg.smoothing;
  if (denom === 0) return guess === 0 ? 1 : 0;
  return Math.exp((-cfg.kTotal * Math.abs(guess - real)) / denom);
}

/** Parts de chaque canal dans le total (0–1). Total nul → parts nulles. */
export function shares(s: ChannelSplit): ChannelSplit {
  const t = sumSplit(s);
  return t === 0
    ? { physical: 0, download: 0, streaming: 0 }
    : { physical: s.physical / t, download: s.download / t, streaming: s.streaming / t };
}

/** Part du total mal placée entre deux répartitions (0–1). */
export function splitDistance(guess: ChannelSplit, real: ChannelSplit): number {
  for (const ch of CHANNELS) {
    assertCount(guess[ch], 'prono');
    assertCount(real[ch], 'chiffre réel');
  }
  if (sumSplit(guess) === 0 || sumSplit(real) === 0) return sumSplit(guess) === sumSplit(real) ? 0 : 1;
  const g = shares(guess);
  const r = shares(real);
  return CHANNELS.reduce((a, ch) => a + Math.abs(g[ch] - r[ch]), 0) / 2;
}

function totalLine(guess: number, real: number, maxPoints: number, cfg: ScoringConfig): TotalLine {
  return {
    key: 'total',
    guess,
    real,
    gap: real === 0 ? null : (guess - real) / real,
    points: Math.round(maxPoints * totalCloseness(guess, real, cfg)),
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
    const real: ChannelSplit = { physical: result.physical, download: result.download, streaming: result.streaming };
    const splitMax = Math.round(cfg.maxPoints * cfg.splitWeight);
    const totalMax = cfg.maxPoints - splitMax;
    if (!prediction) {
      return {
        mode: 'detail',
        points: 0,
        maxPoints: cfg.maxPoints,
        lines: [
          { key: 'total', guess: 0, real: sumSplit(real), gap: null, points: 0, maxPoints: totalMax },
          { key: 'split', guess: shares({ physical: 0, download: 0, streaming: 0 }), real: shares(real), distance: 1, points: 0, maxPoints: splitMax },
        ],
      };
    }
    const t = totalLine(sumSplit(prediction), sumSplit(real), totalMax, cfg);
    const d = splitDistance(prediction, real);
    const s: SplitLine = {
      key: 'split',
      guess: shares(prediction),
      real: shares(real),
      distance: d,
      points: Math.round(splitMax * Math.exp(-cfg.kSplit * d)),
      maxPoints: splitMax,
    };
    return { mode: 'detail', points: t.points + s.points, maxPoints: cfg.maxPoints, lines: [t, s] };
  }
  const l = prediction
    ? totalLine(sumSplit(prediction), result.total, cfg.maxPoints, cfg)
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
