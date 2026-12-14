// Badges du joueur connecté : charge ses données, évalue chaque badge actif,
// et retient (dans ce navigateur) ceux qu'il a déjà vus, pour signaler les nouveaux.
import { listAlbums, listBadges, myLeagueMembers, myPredictions, scoresFor, type Badge } from './api';
import { useAuth, useUserId } from './auth';
import { evaluateRule, parseRule, type BadgeStatus } from './badges';
import { useLoad } from './hooks';
import { sumSplit } from './scoring';

export type PlayerBadge = Badge & { status: BadgeStatus; ruleText: string | null };

const seenKey = (uid: string) => `prems.badges.vus.${uid}`;

export function readSeen(uid: string): Set<string> {
  try { return new Set(JSON.parse(globalThis.localStorage?.getItem(seenKey(uid)) ?? '[]') as string[]); } catch { return new Set(); }
}
export function writeSeen(uid: string, ids: string[]) {
  try { globalThis.localStorage?.setItem(seenKey(uid), JSON.stringify(ids)); } catch { /* stockage indisponible : tant pis */ }
}

export function useBadges() {
  const uid = useUserId();
  const { profile } = useAuth();
  return useLoad(async () => {
    const [badges, albums, preds, scores, leagues] = await Promise.all([
      listBadges(), listAlbums(), myPredictions(uid), scoresFor([uid]), myLeagueMembers(uid),
    ]);
    const input = {
      now: Date.now(),
      joinedAt: profile?.created_at ?? new Date().toISOString(),
      userId: uid,
      albums: albums.map((a) => ({
        id: a.id, release_date: a.release_date, locks_at: a.locks_at, cancelled: a.cancelled,
        realTotal: a.result && a.result.mode !== 'unpublished' ? a.result.total : null,
        publishedAt: a.result?.published_at ?? null,
      })),
      predictions: preds.map((p) => ({ album_id: p.album_id, total: sumSplit(p), created_at: p.created_at ?? null })),
      scores: scores.map((s) => ({ album_id: s.album_id, points: s.points })),
      leagues,
    };
    return badges.filter((b) => b.active).map((b): PlayerBadge => {
      const rule = parseRule(b.rule);
      return {
        ...b,
        ruleText: rule ? null : 'Règle invalide',
        status: rule ? evaluateRule(rule, input) : { unlocked: false, current: 0, target: 1, since: null },
      };
    });
  }, [uid, profile?.created_at]);
}
