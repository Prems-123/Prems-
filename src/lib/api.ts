// Accès aux données. Toutes les règles (verrou, pronos cachés, modérateur) sont
// appliquées par la base ; ces fonctions ne font que lire et écrire.
import { supabase } from './supabase';
import { scorePrediction, type ChannelSplit, type LineScore, type Result } from './scoring';

export type Album = {
  id: string;
  artist: string;
  title: string;
  genre: string | null;
  release_date: string | null;
  locks_at: string | null;
  cancelled: boolean;
  cover_color: string;
  /** Pochette : « /covers/… » (servie par le site) ou adresse https. */
  cover_url: string | null;
  /** Album précédent de l'artiste, 1re semaine : total et détail (repère pour les joueurs). */
  previous_week1: number | null;
  previous_title: string | null;
  previous_physical: number | null;
  previous_download: number | null;
  previous_streaming: number | null;
};

export type ResultRow = {
  album_id: string;
  mode: 'detail' | 'total' | 'unpublished';
  physical: number | null;
  download: number | null;
  streaming: number | null;
  total: number | null;
  chart_week: string | null;
  source: string;
  published_at: string;
};

export type Prediction = ChannelSplit & { user_id: string; album_id: string; updated_at: string; created_at?: string };

export type Score = {
  user_id: string;
  album_id: string;
  points: number;
  max_points: number;
  mode: 'detail' | 'total';
  breakdown: LineScore[];
};

export type Profile = { id: string; pseudo: string; is_moderator: boolean; created_at: string; pseudo_set?: boolean; notify_league?: boolean; notify_results?: boolean };
export type League = { id: string; name: string; code: string; owner_id: string | null; created_at: string };
export type LeaderRow = { user_id: string; pseudo: string; points: number; albums_scored: number; rank: number };

export type AlbumWithResult = Album & { result: ResultRow | null };

function check<T>(r: { data: T; error: { message: string; hint?: string } | null }): T {
  if (r.error) throw new ApiError(r.error.message, r.error.hint);
  return r.data;
}

export class ApiError extends Error {
  constructor(message: string, public hint?: string) {
    super(message);
  }
  get friendly(): string {
    if (this.message.includes('PRONOS_VERROUILLES')) return 'Trop tard, les pronos de cet album sont verrouillés.';
    if (this.message.includes('CODE_INCONNU')) return "Ce code n'existe pas. Vérifie avec la personne qui t'invite.";
    if (this.message.includes('duplicate key') && this.message.includes('pseudo')) return 'Ce pseudo est déjà pris.';
    return this.message;
  }
}

export const friendlyError = (e: unknown) => (e instanceof ApiError ? e.friendly : e instanceof Error ? e.message : String(e));

export function resultToScoring(r: ResultRow): Result | null {
  if (r.mode === 'detail') return { mode: 'detail', physical: r.physical!, download: r.download!, streaming: r.streaming! };
  if (r.mode === 'total') return { mode: 'total', total: r.total! };
  return null;
}

// ─── Albums ───────────────────────────────────────────────────────────────
export async function listAlbums(): Promise<AlbumWithResult[]> {
  const rows = check(await supabase.from('albums').select('*, result:results(*)').order('release_date', { ascending: true, nullsFirst: false }));
  return (rows as (Album & { result: ResultRow | ResultRow[] | null })[]).map((a) => ({
    ...a,
    result: Array.isArray(a.result) ? a.result[0] ?? null : a.result,
  }));
}

export async function getAlbum(id: string): Promise<AlbumWithResult> {
  const a = check(await supabase.from('albums').select('*, result:results(*)').eq('id', id).single()) as Album & { result: ResultRow | ResultRow[] | null };
  return { ...a, result: Array.isArray(a.result) ? a.result[0] ?? null : a.result };
}

// ─── Pronos ───────────────────────────────────────────────────────────────
export async function myPredictions(userId: string): Promise<Prediction[]> {
  return check(await supabase.from('predictions').select('*').eq('user_id', userId)) as Prediction[];
}

/** Pronos visibles sur un album : le mien, + ceux de mes coligueurs une fois l'album verrouillé (RLS). */
export async function albumPredictions(albumId: string): Promise<(Prediction & { pseudo: string })[]> {
  const rows = check(await supabase.from('predictions').select('*, profile:profiles(pseudo)').eq('album_id', albumId)) as (Prediction & { profile: { pseudo: string } })[];
  return rows.map((r) => ({ ...r, pseudo: r.profile?.pseudo ?? '?' }));
}

export async function savePrediction(userId: string, albumId: string, v: ChannelSplit): Promise<void> {
  check(await supabase.from('predictions').upsert({ user_id: userId, album_id: albumId, ...v }, { onConflict: 'user_id,album_id' }));
}

// ─── Points ───────────────────────────────────────────────────────────────
export async function scoresFor(userIds: string[]): Promise<Score[]> {
  if (!userIds.length) return [];
  return check(await supabase.from('scores').select('*').in('user_id', userIds)) as Score[];
}

export async function albumScores(albumId: string): Promise<Score[]> {
  return check(await supabase.from('scores').select('*').eq('album_id', albumId)) as Score[];
}

// ─── Ligues ───────────────────────────────────────────────────────────────
export async function myLeagues(userId: string): Promise<(League & { member_count: number })[]> {
  const ids = (check(await supabase.from('league_members').select('league_id').eq('user_id', userId)) as { league_id: string }[]).map((r) => r.league_id);
  if (!ids.length) return [];
  const leagues = check(await supabase.from('leagues').select('*, league_members(count)').in('id', ids).order('created_at')) as (League & { league_members: { count: number }[] })[];
  return leagues.map((l) => ({ ...l, member_count: l.league_members?.[0]?.count ?? 0 }));
}

export async function getLeague(id: string): Promise<League> {
  return check(await supabase.from('leagues').select('*').eq('id', id).single()) as League;
}

export async function leaderboard(leagueId: string): Promise<LeaderRow[]> {
  const rows = check(await supabase.rpc('league_leaderboard', { p_league: leagueId })) as LeaderRow[];
  return rows.map((r) => ({ ...r, points: Number(r.points), albums_scored: Number(r.albums_scored), rank: Number(r.rank) }));
}

export async function createLeague(name: string): Promise<League> {
  return check(await supabase.rpc('create_league', { p_name: name })) as League;
}

export async function joinLeague(code: string): Promise<string> {
  return check(await supabase.rpc('join_league', { p_code: code })) as string;
}

export async function leaveLeague(leagueId: string, userId: string): Promise<void> {
  check(await supabase.from('league_members').delete().eq('league_id', leagueId).eq('user_id', userId));
}

/**
 * Préférences e-mail du joueur.
 * - notify_league : un membre de mes ligues a fait son prono sur un album que je n'ai pas encore pronostiqué.
 * - notify_results : les chiffres d'un album que j'ai pronostiqué sont publiés.
 */
export type NotifyKey = 'notify_league' | 'notify_results';
export async function setNotify(id: string, key: NotifyKey, on: boolean): Promise<void> {
  check(await supabase.from('profiles').update({ [key]: on }).eq('id', id));
}

export async function profiles(ids: string[]): Promise<Profile[]> {
  return check(await supabase.from('profiles').select('*').in('id', ids)) as Profile[];
}

// ─── Compte ───────────────────────────────────────────────────────────────
export async function getProfile(id: string): Promise<Profile | null> {
  return check(await supabase.from('profiles').select('*').eq('id', id).maybeSingle()) as Profile | null;
}

export async function choosePseudo(id: string, pseudo: string): Promise<void> {
  check(await supabase.from('profiles').update({ pseudo, pseudo_set: true }).eq('id', id));
}

export async function deleteMyAccount(): Promise<void> {
  check(await supabase.rpc('delete_my_account'));
  await supabase.auth.signOut();
}

// ─── Modération ───────────────────────────────────────────────────────────
export type AlbumInput = {
  artist: string;
  title: string;
  genre: string | null;
  release_date: string | null;
  cancelled: boolean;
  cover_color: string;
  cover_url: string | null;
  /** Album précédent de l'artiste, 1re semaine : total et détail (repère pour les joueurs). */
  previous_week1: number | null;
  previous_title: string | null;
  previous_physical: number | null;
  previous_download: number | null;
  previous_streaming: number | null;
};

export async function upsertAlbum(input: AlbumInput, id?: string): Promise<string> {
  if (id) {
    check(await supabase.from('albums').update(input).eq('id', id));
    return id;
  }
  const row = check(await supabase.from('albums').insert(input).select('id').single()) as { id: string };
  return row.id;
}

export async function deleteAlbum(id: string): Promise<void> {
  check(await supabase.from('albums').delete().eq('id', id));
}

export type ResultInput =
  | { mode: 'detail'; physical: number; download: number; streaming: number }
  | { mode: 'total'; total: number }
  | { mode: 'unpublished' };

/**
 * Enregistre les chiffres et (re)calcule les points de tous les pronos de l'album
 * avec la fonction de score testée. Relançable sans doublon.
 */
export async function publishResult(albumId: string, input: ResultInput, chartWeek: string | null): Promise<number> {
  const row =
    input.mode === 'detail'
      ? { ...input, total: input.physical + input.download + input.streaming }
      : input.mode === 'total'
        ? { mode: 'total', total: input.total, physical: null, download: null, streaming: null }
        : { mode: 'unpublished', total: null, physical: null, download: null, streaming: null };
  check(await supabase.from('results').upsert({ album_id: albumId, chart_week: chartWeek, published_at: new Date().toISOString(), ...row }));
  if (input.mode === 'unpublished') {
    check(await supabase.from('scores').delete().eq('album_id', albumId));
    return 0;
  }
  return recomputeScores(albumId, input.mode === 'detail' ? input : { mode: 'total', total: input.total });
}

/** Recalcule les points de tous les pronos d'un album (efface puis réinsère). */
async function recomputeScores(albumId: string, result: Result): Promise<number> {
  check(await supabase.from('scores').delete().eq('album_id', albumId));
  const preds = check(await supabase.from('predictions').select('*').eq('album_id', albumId)) as Prediction[];
  if (!preds.length) return 0;
  const scores = preds.map((p) => {
    const s = scorePrediction({ physical: p.physical, download: p.download, streaming: p.streaming }, result);
    return { user_id: p.user_id, album_id: albumId, points: s.points, max_points: s.maxPoints, mode: s.mode, breakdown: s.lines };
  });
  check(await supabase.from('scores').insert(scores));
  return scores.length;
}

/**
 * Recalcule les points de tous les albums déjà notés avec le barème actuel
 * (après un changement de barème). Les chiffres saisis ne bougent pas et
 * aucun e-mail de résultat n'est renvoyé. Renvoie le nombre d'albums recalculés.
 */
export async function recomputeAllScores(): Promise<number> {
  let n = 0;
  for (const a of await listAlbums()) {
    const r = a.result ? resultToScoring(a.result) : null;
    if (!r || a.cancelled) continue;
    await recomputeScores(a.id, r);
    n++;
  }
  return n;
}

export async function clearResult(albumId: string): Promise<void> {
  check(await supabase.from('scores').delete().eq('album_id', albumId));
  check(await supabase.from('results').delete().eq('album_id', albumId));
}

// ─── Badges ───────────────────────────────────────────────────────────────
export type Badge = {
  id: string;
  name: string;
  description: string;
  emoji: string;
  /** Règle telle que stockée (voir src/lib/badges.ts, parseRule). */
  rule: unknown;
  shame: boolean;
  active: boolean;
  position: number;
};
export type BadgeInputRow = Omit<Badge, 'id'>;

/** Badges visibles (les modérateurs voient aussi les désactivés). */
export async function listBadges(): Promise<Badge[]> {
  return check(await supabase.from('badges').select('id, name, description, emoji, rule, shame, active, position').order('position').order('created_at')) as Badge[];
}

export async function getBadge(id: string): Promise<Badge> {
  return check(await supabase.from('badges').select('id, name, description, emoji, rule, shame, active, position').eq('id', id).single()) as Badge;
}

export async function upsertBadge(input: BadgeInputRow, id?: string): Promise<void> {
  if (id) check(await supabase.from('badges').update({ ...input, updated_at: new Date().toISOString() }).eq('id', id));
  else check(await supabase.from('badges').insert(input));
}

export async function deleteBadge(id: string): Promise<void> {
  check(await supabase.from('badges').delete().eq('id', id));
}

/** Mes ligues avec leur créateur et la liste de leurs membres (pour les badges). */
export async function myLeagueMembers(userId: string): Promise<{ id: string; owner_id: string | null; members: string[] }[]> {
  const ids = (check(await supabase.from('league_members').select('league_id').eq('user_id', userId)) as { league_id: string }[]).map((r) => r.league_id);
  if (!ids.length) return [];
  const [leagues, members] = await Promise.all([
    supabase.from('leagues').select('id, owner_id').in('id', ids),
    supabase.from('league_members').select('league_id, user_id').in('league_id', ids),
  ]);
  const rows = check(members) as { league_id: string; user_id: string }[];
  return (check(leagues) as { id: string; owner_id: string | null }[]).map((l) => ({
    ...l, members: rows.filter((m) => m.league_id === l.id).map((m) => m.user_id),
  }));
}
