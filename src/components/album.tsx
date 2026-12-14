// Pochette, étiquette d'état, compte à rebours, cartes album.
import { router } from 'expo-router';
import { Image, Pressable, View } from 'react-native';
import type { AlbumWithResult, Prediction, Score } from '../lib/api';
import { countdown, fmtDay, fmtInt, fmtPct, fromSqlDate } from '../lib/format';
import { useNow } from '../lib/hooks';
import { sumSplit } from '../lib/scoring';
import { albumStatus, isOpen, STATUS_LABEL, type AlbumStatus } from '../lib/status';
import { font, radius, useTheme } from '../theme/tokens';
import { Icon } from './icons';
import { Card, Num, Row, T, Tag } from './ui';

/** Pochette : l'image si l'album en a une, sinon un aplat de sa couleur (aussi visible pendant le chargement). */
export function Cover({ color, url, size, shadow }: { color: string; url?: string | null; size: number | '100%'; shadow?: boolean }) {
  const { isDark } = useTheme();
  return (
    <View style={{
      width: size, aspectRatio: 1, borderRadius: radius.cover, backgroundColor: color, overflow: 'hidden',
      boxShadow: shadow ? '0px 18px 40px rgba(22,21,20,0.18)' : undefined,
    }}>
      {url ? <Image source={{ uri: url }} resizeMode="cover" style={{ width: '100%', height: '100%' }} accessibilityIgnoresInvertColors /> : null}
      {/* Liseré intérieur à peine visible : une pochette de la couleur du fond garde sa forme. */}
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, borderRadius: radius.cover, borderWidth: 1, borderColor: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.08)' }} />
    </View>
  );
}

export function StatusTag({ status }: { status: AlbumStatus }) {
  const { c } = useTheme();
  const label = STATUS_LABEL[status];
  switch (status) {
    case 'open': return <Tag label={label} dot={c.live} color={c.text2} />;
    case 'closing': return <Tag label={label} dot={c.error} color={c.error} />;
    case 'locked': return <Tag label={label} icon={<Icon name="verrou" size={11} color={c.text3} stroke={1.8} />} />;
    case 'published': return <Tag label={label} color={c.text} />;
    case 'cancelled': return <Tag label={label} color={c.error} />;
    default: return <Tag label={label} />;
  }
}

export function CountdownText({ target, seconds = true, size = 13, color }: { target: string; seconds?: boolean; size?: number; color?: string }) {
  const now = useNow();
  const { c } = useTheme();
  const cd = countdown(new Date(target), now);
  return (
    <Num size={size} color={color ?? c.text}>
      {cd.d} j {cd.h} h {cd.m} min{seconds ? ` ${cd.s} s` : ''}
    </Num>
  );
}

function subtitle(a: AlbumWithResult, status: AlbumStatus, pred?: Prediction, score?: Score): string {
  if (status === 'announced') return `${a.artist} · date à venir`;
  if (status === 'cancelled') return `${a.artist} · sortie annulée`;
  if (status === 'published' && a.result?.total != null) {
    return `${a.artist} · ${fmtInt(a.result.total)} réel`;
  }
  if (status === 'unpublished') return `${a.artist} · chiffres non publiés`;
  if (pred) return `${isOpen(status) ? 'Ton prono' : a.artist} · ${fmtInt(sumSplit(pred))}${isOpen(status) ? ' · modifiable' : ''}`;
  if (isOpen(status)) return `${a.artist} · pas encore de prono`;
  return `${a.artist} · ${status === 'waiting' ? 'chiffres attendus vendredi' : 'pronos fermés'}`;
}

/** Couleur de l'écart : vert si proche (< 10 %), orange (< 30 %), rouge au-delà. */
function gapTone(gap: number, c: ReturnType<typeof useTheme>['c']) {
  const a = Math.abs(gap);
  return a < 0.1 ? { fg: c.success, bg: c.successBg } : a < 0.3 ? { fg: c.warning, bg: c.warningBg } : { fg: c.error, bg: c.errorBg };
}

/** Résultat publié : points en évidence, ton prono face aux ventes réelles, écart coloré. */
export function ResultRow({ album, pred, score }: { album: AlbumWithResult; pred?: Prediction; score?: Score }) {
  const { c } = useTheme();
  const real = album.result?.total ?? 0;
  const mine = pred ? sumSplit(pred) : null;
  const gap = mine != null && real > 0 ? (mine - real) / real : null;
  const points = score?.points ?? 0;
  const max = score?.max_points ?? 1000;
  const tone = gap != null ? gapTone(gap, c) : null;
  return (
    <Pressable onPress={() => router.push(`/album/${album.id}`)} accessibilityRole="button">
      {({ pressed }) => (
        <Card padding={14} style={{ opacity: pressed ? 0.8 : 1 }}>
          <View style={{ gap: 12 }}>
            <Row gap={12}>
              <Cover color={album.cover_color} url={album.cover_url} size={52} />
              <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
                <T v="h3" numberOfLines={1}>{album.title}</T>
                <T v="small" color={c.text2} numberOfLines={1}>{album.artist}</T>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                {mine != null ? (
                  <>
                    <Num size={22} color={points > 0 ? c.success : c.text3}>{fmtInt(points)}</Num>
                    <T v="small" style={{ fontSize: 11 }}>pts / {fmtInt(max)}</T>
                  </>
                ) : (
                  <T v="small">Pas de prono</T>
                )}
              </View>
            </Row>
            {mine != null ? (
              <View style={{ height: 4, borderRadius: 2, backgroundColor: c.sand, overflow: 'hidden' }}>
                <View style={{ height: '100%', width: `${Math.min(1, points / max) * 100}%`, backgroundColor: c.success }} />
              </View>
            ) : null}
            <Row style={{ justifyContent: 'space-between', gap: 8 }}>
              <Row gap={14} style={{ flexShrink: 1, flexWrap: 'wrap' }}>
                {mine != null ? (
                  <View>
                    <T v="small" style={{ fontSize: 11 }}>Ton prono</T>
                    <Num size={14} color={c.primary}>{fmtInt(mine)}</Num>
                  </View>
                ) : null}
                <View>
                  <T v="small" style={{ fontSize: 11 }}>Ventes réelles</T>
                  <Num size={14}>{fmtInt(real)}</Num>
                </View>
              </Row>
              {gap != null && tone ? (
                <View style={{ backgroundColor: tone.bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
                  <T v="small" color={tone.fg} style={{ fontFamily: font.semi, fontVariant: ['tabular-nums'] }}>
                    {Math.abs(gap) < 0.0005 ? 'Pile !' : fmtPct(gap, { signed: true, digits: Math.abs(gap) < 0.01 ? 1 : 0 })}
                  </T>
                </View>
              ) : null}
            </Row>
          </View>
        </Card>
      )}
    </Pressable>
  );
}

/** Ligne compacte (les états), utilisée dans toutes les listes. Un résultat publié s'affiche en ResultRow. */
export function AlbumRow({ album, pred, score }: { album: AlbumWithResult; pred?: Prediction; score?: Score }) {
  const { c } = useTheme();
  const now = useNow(30_000);
  const status = albumStatus(album, album.result, now);
  const dashed = status === 'announced';
  if (status === 'published' && album.result?.total != null) return <ResultRow album={album} pred={pred} score={score} />;
  return (
    <Pressable onPress={() => router.push(`/album/${album.id}`)} accessibilityRole="button">
      {({ pressed }) => (
        <Card dashed={dashed} padding={12} style={{ opacity: pressed ? 0.8 : 1 }}>
          <Row gap={12}>
            <Cover color={album.cover_color} url={album.cover_url} size={52} />
            <View style={{ flex: 1, minWidth: 0, gap: 1 }}>
              <T v="h3" numberOfLines={1}>{album.title}</T>
              <T v="small" color={c.text2} numberOfLines={2}>{subtitle(album, status, pred, score)}</T>
              {album.release_date ? <T v="small" style={{ fontSize: 11 }}>{fmtDay(fromSqlDate(album.release_date))}{album.genre ? ` · ${album.genre}` : ''}</T> : null}
            </View>
            {status === 'published' && score ? (
              <Num size={15} color={c.success}>+{score.points} pts</Num>
            ) : (
              <StatusTag status={status} />
            )}
          </Row>
        </Card>
      )}
    </Pressable>
  );
}

/** Grande carte « à pronostiquer » avec compte à rebours live. */
export function AlbumOpenCard({ album, pred }: { album: AlbumWithResult; pred?: Prediction }) {
  const { c } = useTheme();
  const now = useNow(30_000);
  const status = albumStatus(album, album.result, now);
  return (
    <Pressable onPress={() => router.push(`/album/${album.id}`)} accessibilityRole="button">
      {({ pressed }) => (
        <Card style={{ opacity: pressed ? 0.85 : 1 }}>
          <Row gap={16} style={{ alignItems: 'stretch' }}>
            <Cover color={album.cover_color} url={album.cover_url} size={96} />
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <T v="h3" numberOfLines={2} style={{ fontSize: 17, lineHeight: 22 }}>{album.title}</T>
              <T v="body" color={c.text3} numberOfLines={1}>{album.artist}</T>
              <T v="small" style={{ fontSize: 13 }}>{album.release_date ? fmtDay(fromSqlDate(album.release_date)) : ''}{album.genre ? ` · ${album.genre}` : ''}</T>
              <Row style={{ marginTop: 'auto', paddingTop: 8, justifyContent: 'space-between', flexWrap: 'wrap' }}>
                {album.locks_at ? <CountdownText target={album.locks_at} seconds={false} size={13} color={c.text2} /> : <StatusTag status={status} />}
                {pred ? (
                  <T v="small" color={c.text}>Ton prono · {fmtInt(sumSplit(pred))}</T>
                ) : (
                  <T v="small" color={c.accent} style={{ fontFamily: font.semi }}>Pronostiquer ›</T>
                )}
              </Row>
            </View>
          </Row>
        </Card>
      )}
    </Pressable>
  );
}
