// Statut d'un album pour l'affichage. La vérité (pronos acceptés ou non) est
// côté serveur ; ici on ne fait que refléter locks_at et les résultats.

export type AlbumStatus =
  | 'announced'   // annoncé, date inconnue : pas de prono
  | 'open'        // pronos ouverts
  | 'closing'     // ferme dans moins de 24 h
  | 'locked'      // verrouillé, semaine de sortie en cours
  | 'waiting'     // semaine terminée, chiffres attendus
  | 'published'   // chiffres publiés, points calculés
  | 'unpublished' // aucun chiffre public : pas de points
  | 'cancelled';

export const STATUS_LABEL: Record<AlbumStatus, string> = {
  announced: 'Annoncé',
  open: 'Ouvert',
  closing: 'Ferme bientôt',
  locked: 'Verrouillé',
  waiting: 'En attente',
  published: 'Publié',
  unpublished: 'Non publié',
  cancelled: 'Annulé',
};

const DAY = 86_400_000;

export function albumStatus(
  album: { locks_at: string | null; cancelled: boolean },
  result: { mode: string } | null | undefined,
  now: number,
): AlbumStatus {
  if (album.cancelled) return 'cancelled';
  if (result) return result.mode === 'unpublished' ? 'unpublished' : 'published';
  if (!album.locks_at) return 'announced';
  const lock = new Date(album.locks_at).getTime();
  if (now < lock) return lock - now < DAY ? 'closing' : 'open';
  // La semaine de suivi SNEP va du vendredi au jeudi : chiffres attendus le vendredi suivant.
  return now < lock + 7 * DAY ? 'locked' : 'waiting';
}

export const isOpen = (s: AlbumStatus) => s === 'open' || s === 'closing';

/** Dernière seconde acceptée pour l'affichage : jeudi 23:59. */
export function lastMinute(locksAt: string): Date {
  return new Date(new Date(locksAt).getTime() - 60_000);
}
