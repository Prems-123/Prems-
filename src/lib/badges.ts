/**
 * Prems — badges.
 *
 * Fonction pure, sans dépendance à la base ni à l'interface : à partir des pronos,
 * des résultats et des ligues d'un joueur, dit pour chaque badge s'il est débloqué,
 * où en est le joueur (progression) et, quand on le sait, depuis quand.
 *
 * Chaque badge porte une RÈGLE choisie dans RULES (liste fermée) : les modérateurs
 * créent des badges en choisissant une règle et ses réglages, sans code.
 * Écart d'un prono = (total pronostiqué − ventes réelles) / ventes réelles.
 */

// ─── Règles disponibles ───────────────────────────────────────────────────
export type Rule =
  | { type: 'predictions_count'; min: number }
  | { type: 'close_calls'; max_gap_pct: number; count: number }
  | { type: 'big_album'; min_sales: number; max_gap_pct: number }
  | { type: 'big_miss'; min_gap_pct: number }
  | { type: 'top_score'; min_points: number }
  | { type: 'points_total'; min: number }
  | { type: 'weekly_streak'; weeks: number }
  | { type: 'skipped_week' }
  | { type: 'leagues_count'; min: number }
  | { type: 'shared_leagues'; leagues: number }
  | { type: 'league_founder'; members: number };

export type RuleType = Rule['type'];

/** Réglage chiffré d'une règle, tel que le modérateur le saisit. */
export type RuleParam = { key: string; label: string; unit?: string; min: number; default: number };

/** Catalogue des règles : libellé pour le modérateur, réglages et phrase d'aide. */
export const RULES: Record<RuleType, { label: string; params: RuleParam[]; describe: (r: Record<string, number>) => string }> = {
  predictions_count: {
    label: 'Nombre de pronos',
    params: [{ key: 'min', label: 'Nombre de pronos', min: 1, default: 10 }],
    describe: (r) => `Faire ${r.min} pronos`,
  },
  close_calls: {
    label: 'Pronos précis',
    params: [
      { key: 'count', label: 'Nombre de pronos', min: 1, default: 1 },
      { key: 'max_gap_pct', label: 'Écart maximum', unit: '%', min: 0, default: 5 },
    ],
    describe: (r) => r.max_gap_pct === 0
      ? `${r.count} prono${r.count > 1 ? 's' : ''} exact${r.count > 1 ? 's' : ''} à l'unité près`
      : `${r.count} prono${r.count > 1 ? 's' : ''} à moins de ${r.max_gap_pct} % des ventes réelles`,
  },
  big_album: {
    label: 'Viser juste sur un gros album',
    params: [
      { key: 'min_sales', label: 'Ventes réelles minimum', min: 1, default: 50000 },
      { key: 'max_gap_pct', label: 'Écart maximum', unit: '%', min: 0, default: 10 },
    ],
    describe: (r) => `Viser à ${r.max_gap_pct} % près sur un album à ${r.min_sales.toLocaleString('fr-FR')} ventes ou plus`,
  },
  big_miss: {
    label: 'Gros raté',
    params: [{ key: 'min_gap_pct', label: 'Écart minimum', unit: '%', min: 1, default: 50 }],
    describe: (r) => `Se tromper de plus de ${r.min_gap_pct} % sur un album`,
  },
  top_score: {
    label: 'Gros score sur un album',
    params: [{ key: 'min_points', label: 'Points minimum sur un album', min: 1, default: 900 }],
    describe: (r) => `Marquer ${r.min_points} points ou plus sur un album`,
  },
  points_total: {
    label: 'Points cumulés',
    params: [{ key: 'min', label: 'Points cumulés', min: 1, default: 5000 }],
    describe: (r) => `Cumuler ${r.min.toLocaleString('fr-FR')} points`,
  },
  weekly_streak: {
    label: 'Série de semaines',
    params: [{ key: 'weeks', label: 'Semaines d\'affilée', min: 2, default: 4 }],
    describe: (r) => `Pronostiquer ${r.weeks} semaines de sorties d'affilée`,
  },
  skipped_week: {
    label: 'Semaine sans prono',
    params: [],
    describe: () => 'Ne faire aucun prono pendant une semaine de sorties',
  },
  leagues_count: {
    label: 'Nombre de ligues',
    params: [{ key: 'min', label: 'Nombre de ligues', min: 1, default: 3 }],
    describe: (r) => `Être dans ${r.min} ligues`,
  },
  shared_leagues: {
    label: 'Ligues avec la même personne',
    params: [{ key: 'leagues', label: 'Nombre de ligues en commun', min: 2, default: 3 }],
    describe: (r) => `Être dans ${r.leagues} ligues avec la même personne`,
  },
  league_founder: {
    label: 'Créer une grosse ligue',
    params: [{ key: 'members', label: 'Membres minimum', min: 2, default: 5 }],
    describe: (r) => `Créer une ligue qui atteint ${r.members} membres`,
  },
};

// ─── Données d'entrée ─────────────────────────────────────────────────────
export type BadgeInput = {
  now: number;
  /** Inscription du joueur (ISO). */
  joinedAt: string;
  albums: {
    id: string;
    release_date: string | null; // AAAA-MM-JJ
    locks_at: string | null;
    cancelled: boolean;
    /** Ventes réelles de 1re semaine, si publiées. */
    realTotal: number | null;
    publishedAt: string | null;
  }[];
  /** Pronos du joueur : total pronostiqué. */
  predictions: { album_id: string; total: number; created_at?: string | null }[];
  /** Points du joueur, album par album. */
  scores: { album_id: string; points: number }[];
  /** Ligues du joueur : propriétaire et liste des membres. */
  leagues: { id: string; owner_id: string | null; members: string[] }[];
  userId: string;
};

export type BadgeStatus = {
  unlocked: boolean;
  /** Progression : où en est le joueur, et l'objectif. */
  current: number;
  target: number;
  /** Date de déblocage quand on peut la connaître (ISO). */
  since: string | null;
};

// ─── Outils ───────────────────────────────────────────────────────────────
/** Lundi (AAAA-MM-JJ) de la semaine d'une date AAAA-MM-JJ. */
export function mondayOf(isoDay: string): string {
  const d = new Date(`${isoDay}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

const nthDate = (dates: (string | null | undefined)[], n: number): string | null => {
  const ok = dates.filter((d): d is string => !!d).sort();
  return ok.length >= n ? ok[n - 1] : null;
};

/** Pronos notables : écart et ventes réelles, pour les albums publiés. */
function graded(input: BadgeInput) {
  const albums = new Map(input.albums.map((a) => [a.id, a]));
  return input.predictions.flatMap((p) => {
    const a = albums.get(p.album_id);
    if (!a || a.realTotal == null || a.realTotal <= 0) return [];
    return [{ gap: (p.total - a.realTotal) / a.realTotal, exact: p.total === a.realTotal, real: a.realTotal, at: a.publishedAt }];
  });
}

/** Semaines de sorties passées (au moins un album verrouillé, non annulé), triées. */
function pastReleaseWeeks(input: BadgeInput): Map<string, string[]> {
  const weeks = new Map<string, string[]>();
  for (const a of input.albums) {
    if (a.cancelled || !a.release_date || !a.locks_at || new Date(a.locks_at).getTime() > input.now) continue;
    const w = mondayOf(a.release_date);
    weeks.set(w, [...(weeks.get(w) ?? []), a.id]);
  }
  return new Map([...weeks.entries()].sort(([x], [y]) => x.localeCompare(y)));
}

const status = (current: number, target: number, since: string | null = null): BadgeStatus =>
  ({ unlocked: current >= target, current: Math.min(current, target), target, since: current >= target ? since : null });

// ─── Évaluation ───────────────────────────────────────────────────────────
export function evaluateRule(rule: Rule, input: BadgeInput): BadgeStatus {
  switch (rule.type) {
    case 'predictions_count':
      return status(input.predictions.length, rule.min, nthDate(input.predictions.map((p) => p.created_at), rule.min));

    case 'close_calls': {
      const hits = graded(input).filter((g) => (rule.max_gap_pct === 0 ? g.exact : Math.abs(g.gap) <= rule.max_gap_pct / 100));
      return status(hits.length, rule.count, nthDate(hits.map((h) => h.at), rule.count));
    }

    case 'big_album': {
      const hits = graded(input).filter((g) => g.real >= rule.min_sales && Math.abs(g.gap) <= rule.max_gap_pct / 100);
      return status(hits.length, 1, nthDate(hits.map((h) => h.at), 1));
    }

    case 'big_miss': {
      const hits = graded(input).filter((g) => Math.abs(g.gap) > rule.min_gap_pct / 100);
      return status(hits.length, 1, nthDate(hits.map((h) => h.at), 1));
    }

    case 'top_score': {
      const best = Math.max(0, ...input.scores.map((s) => s.points));
      return status(best >= rule.min_points ? 1 : 0, 1);
    }

    case 'points_total':
      return status(input.scores.reduce((t, s) => t + s.points, 0), rule.min);

    case 'weekly_streak': {
      const played = new Set(input.predictions.map((p) => p.album_id));
      let best = 0;
      let run = 0;
      for (const ids of pastReleaseWeeks(input).values()) {
        run = ids.some((id) => played.has(id)) ? run + 1 : 0;
        best = Math.max(best, run);
      }
      return status(best, rule.weeks);
    }

    case 'skipped_week': {
      // Semaines de sorties entièrement passées depuis l'inscription, sans aucun prono.
      const played = new Set(input.predictions.map((p) => p.album_id));
      const joinedWeek = mondayOf(input.joinedAt.slice(0, 10));
      const thisWeek = mondayOf(new Date(input.now).toISOString().slice(0, 10));
      const skipped = [...pastReleaseWeeks(input).entries()]
        .filter(([w, ids]) => w > joinedWeek && w < thisWeek && !ids.some((id) => played.has(id)));
      return status(skipped.length ? 1 : 0, 1, skipped[0]?.[0] ?? null);
    }

    case 'leagues_count':
      return status(input.leagues.length, rule.min);

    case 'shared_leagues': {
      const together = new Map<string, number>();
      for (const l of input.leagues) for (const m of l.members) if (m !== input.userId) together.set(m, (together.get(m) ?? 0) + 1);
      return status(Math.max(0, ...together.values()), rule.leagues);
    }

    case 'league_founder': {
      const mine = input.leagues.filter((l) => l.owner_id === input.userId);
      return status(Math.max(0, ...mine.map((l) => l.members.length)), rule.members);
    }
  }
}

/** Règle lisible depuis la base (jsonb) : null si inconnue ou mal formée. */
export function parseRule(raw: unknown): Rule | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const def = RULES[r.type as RuleType];
  if (!def) return null;
  for (const p of def.params) if (typeof r[p.key] !== 'number' || !Number.isFinite(r[p.key])) return null;
  return r as unknown as Rule;
}
