// Pochette provisoire, sticker d'état, compte à rebours, cartes album.
import { router } from 'expo-router';
import { useId } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Defs, Pattern, Rect } from 'react-native-svg';
import type { AlbumWithResult, Prediction, Score } from '../lib/api';
import { countdown, fmtDay, fmtInt, fromSqlDate } from '../lib/format';
import { useNow } from '../lib/hooks';
import { sumSplit } from '../lib/scoring';
import { albumStatus, isOpen, STATUS_LABEL, type AlbumStatus } from '../lib/status';
import { font, radius, useTheme } from '../theme/tokens';
import { Icon } from './icons';
import { Card, Num, Row, Sticker, T } from './ui';

/** Lighten a #RRGGBB colour (for the stripe pattern). */
function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s: number) => Math.min(255, Math.max(0, ((n >> s) & 255) + amt));
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
}

/** Visuel provisoire à rayures : jamais de vraie pochette dans la V1. */
export function Cover({ color, size, label }: { color: string; size: number | '100%'; label?: string }) {
  const { isDark } = useTheme();
  const stripe = Math.max(6, (typeof size === 'number' ? size : 300) / 10);
  // Identifiant unique : sur le web, les motifs SVG partagent le même document.
  const id = `p${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <View style={{ width: size, aspectRatio: 1, borderRadius: radius.cover, borderWidth: 2, borderColor: isDark ? '#4A4878' : '#1B1A2E', overflow: 'hidden' }}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={id} patternUnits="userSpaceOnUse" width={stripe * 2} height={stripe * 2} patternTransform="rotate(45)">
            <Rect width={stripe} height={stripe * 2} fill={color} />
            <Rect x={stripe} width={stripe} height={stripe * 2} fill={shade(color, 14)} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
      {label ? <T v="small" color="#FFFFFFCC" style={{ position: 'absolute', left: 8, bottom: 6, fontSize: 9, fontFamily: font.bodyBold }}>{label}</T> : null}
    </View>
  );
}

export function StatusSticker({ status, tilt = true }: { status: AlbumStatus; tilt?: boolean }) {
  const label = STATUS_LABEL[status];
  switch (status) {
    case 'announced': return <Sticker label={label} bg="#F4F1E8" fg="#3B3A52" dashed />;
    case 'open': return <Sticker label={label} bg="#B8F2D0" rotate={tilt ? -3 : 0} />;
    case 'closing': return <Sticker label={label} bg="#FF6B4A" rotate={tilt ? -3 : 0} />;
    case 'locked': return <Sticker label={label} bg="#1B1A2E" fg="#FFFDF7" icon={<Icon name="verrou" size={11} color="#FFFDF7" stroke={3} />} />;
    case 'waiting': return <Sticker label={label} bg="#FFD84D" rotate={tilt ? 2 : 0} />;
    case 'published': return <Sticker label={label} bg="#5B3DF5" fg="#FFFFFF" rotate={tilt ? -2 : 0} />;
    case 'unpublished': return <Sticker label={label} bg="#E6E2D6" fg="#3B3A52" />;
    case 'cancelled': return <Sticker label={label} bg="#FDE3DC" fg="#B83A1F" />;
  }
}

export function CountdownText({ target, seconds = true, size = 13 }: { target: string; seconds?: boolean; size?: number }) {
  const now = useNow();
  const { c } = useTheme();
  const cd = countdown(new Date(target), now);
  return (
    <Row gap={6}>
      <Icon name="delai" size={size + 3} color={c.text} stroke={2.4} />
      <Num size={size}>
        {cd.d} j {cd.h} h {cd.m} min{seconds ? <T v="small" style={{ fontSize: size, fontFamily: font.bodyHeavy }}> {cd.s} s</T> : null}
      </Num>
    </Row>
  );
}

function subtitle(a: AlbumWithResult, status: AlbumStatus, pred?: Prediction, score?: Score): string {
  if (status === 'announced') return `${a.artist} · date à venir`;
  if (status === 'cancelled') return `${a.artist} · sortie annulée`;
  if (status === 'published' && a.result?.total != null) {
    return `${a.artist} · ${fmtInt(a.result.total)} réel${score ? ` · +${score.points} pts` : ''}`;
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
        <Card shadow={isOpen(status) && !pressed ? 2 : 0} dashed={dashed} bg={dashed ? c.sand : undefined} padding={10}>
          <Row gap={12}>
            <Cover color={album.cover_color} size={56} />
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <T v="h3" numberOfLines={1}>{album.title}</T>
              <T v="small" color={c.text2} numberOfLines={2}>{subtitle(album, status, pred, score)}</T>
              {album.release_date ? <T v="small" style={{ fontSize: 11 }}>{fmtDay(fromSqlDate(album.release_date))}{album.genre ? ` · ${album.genre}` : ''}</T> : null}
            </View>
            <StatusSticker status={status} />
          </Row>
        </Card>
      )}
    </Pressable>
  );
}

/** Grande carte « liste · ouvert » avec compte à rebours live. */
export function AlbumOpenCard({ album, pred }: { album: AlbumWithResult; pred?: Prediction }) {
  const { c } = useTheme();
  const now = useNow(30_000);
  const status = albumStatus(album, album.result, now);
  return (
    <Pressable onPress={() => router.push(`/album/${album.id}`)} accessibilityRole="button" style={{ paddingTop: 10 }}>
      <Card shadow={4}>
        <Row gap={14} style={{ alignItems: 'stretch' }}>
          <Cover color={album.cover_color} size={96} label="POCHETTE" />
          <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
            <T v="h2" numberOfLines={2} style={{ fontSize: 17 }}>{album.title}</T>
            <T v="label" color={c.text2} style={{ fontSize: 13 }}>{album.artist}</T>
            <T v="small" style={{ fontSize: 11 }}>{album.release_date ? fmtDay(fromSqlDate(album.release_date)) : ''}{album.genre ? ` · ${album.genre}` : ''}</T>
            <View style={{ marginTop: 'auto' }}>
              {album.locks_at ? <CountdownText target={album.locks_at} /> : null}
              <T v="small" style={{ marginTop: 2 }}>{pred ? `Ton prono : ${fmtInt(sumSplit(pred))}` : 'À toi de jouer !'}</T>
            </View>
          </View>
        </Row>
      </Card>
      <View style={{ position: 'absolute', top: 0, right: 18 }}>
        <StatusSticker status={status} />
      </View>
    </Pressable>
  );
}
