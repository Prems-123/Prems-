// Pochette, étiquette d'état, compte à rebours, cartes album.
import { router } from 'expo-router';
import { Image, Pressable, View } from 'react-native';
import type { AlbumWithResult, Prediction, Score } from '../lib/api';
import { countdown, fmtDay, fmtInt, fromSqlDate } from '../lib/format';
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

/** Ligne compacte (les états), utilisée dans toutes les listes. */
export function AlbumRow({ album, pred, score }: { album: AlbumWithResult; pred?: Prediction; score?: Score }) {
  const { c } = useTheme();
  const now = useNow(30_000);
  const status = albumStatus(album, album.result, now);
  const dashed = status === 'announced';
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
