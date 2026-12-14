// Carte résultat d'un album publié.
// En haut, l'essentiel d'un coup d'œil : les points, ton prono face aux ventes
// réelles (deux barres comparables) et l'écart. Le détail (points par critère,
// chiffres canal par canal) est replié derrière « Voir le détail ».
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import type { AlbumWithResult, Prediction, Score } from '../lib/api';
import { fmtInt, fmtPct, fmtSigned } from '../lib/format';
import { CHANNELS, sumSplit, type Channel, type LineScore } from '../lib/scoring';
import { font, useTheme } from '../theme/tokens';
import { Icon } from './icons';
import { Card, Divider, Num, Row, T } from './ui';

// Anciennes lignes canal par canal (points calculés avant le barème 80/20), tant
// que l'album n'a pas été recalculé.
type LegacyLine = { key: Channel; guess: number; real: number; gap: number | null; points: number; maxPoints: number };
type AnyLine = LineScore | LegacyLine;

const CHANNEL_LABEL: Record<Channel, string> = { physical: 'Physique', download: 'Téléchargement', streaming: 'Streaming' };
const LINE_LABEL: Record<AnyLine['key'], string> = {
  total: 'Total des ventes',
  split: 'Répartition par canal',
  physical: 'Physique',
  download: 'Téléchargement',
  streaming: 'Streaming',
};
const LINE_HELP: Partial<Record<AnyLine['key'], string>> = {
  total: 'Ton total comparé aux ventes réelles',
  split: 'La part de chaque canal dans le total',
};

function verdict(gap: number | null): string {
  if (gap == null) return '';
  const a = Math.abs(gap);
  if (a < 0.02) return 'Pile-poil. Tu bosses au SNEP ?';
  if (a < 0.1) return 'Très proche. Joli flair.';
  if (a < 0.3) return gap > 0 ? 'Un peu optimiste.' : 'Un peu frileux.';
  return gap > 0 ? 'Tu rêvais un peu grand.' : "Tu l'as largement sous-estimé.";
}

/** Barre horizontale proportionnelle (0–1). */
function Bar({ ratio, color, height = 10 }: { ratio: number; color: string; height?: number }) {
  const { c } = useTheme();
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: c.sand, overflow: 'hidden' }}>
      <View style={{ height: '100%', width: `${Math.max(0, Math.min(1, ratio)) * 100}%`, borderRadius: height / 2, backgroundColor: color }} />
    </View>
  );
}

/** Une ligne « libellé · chiffre » au-dessus de sa barre. */
function Compare({ label, value, ratio, color }: { label: string; value: number; ratio: number; color: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
        <T v="small" color={color} style={{ fontFamily: font.semi }}>{label}</T>
        <Num size={28}>{fmtInt(value)}</Num>
      </Row>
      <Bar ratio={ratio} color={color} />
    </View>
  );
}

export function ResultCard({ album, pred, score }: { album: AlbumWithResult; pred?: Prediction; score?: Score }) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  const r = album.result!;
  const real = r.total ?? 0;
  const mine = pred ? sumSplit(pred) : null;
  const gap = mine != null && real > 0 ? (mine - real) / real : null;
  const lines = (score?.breakdown ?? []) as AnyLine[];
  const points = score?.points ?? 0;
  const maxPoints = score?.max_points ?? 1000;
  const scale = Math.max(real, mine ?? 0, 1);
  const detailed = r.mode === 'detail' && r.physical != null && r.download != null && r.streaming != null;
  const realSplit = detailed ? { physical: r.physical!, download: r.download!, streaming: r.streaming! } : null;

  return (
    <Card padding={0}>
      {/* Points */}
      <View style={{ padding: 18, gap: 10 }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <View style={{ flex: 1, gap: 2 }}>
            <T v="small" color={c.text3}>Tes points sur cet album</T>
            <Row gap={6} style={{ alignItems: 'baseline' }}>
              <Num size={44} color={points > 0 ? c.success : c.text3}>{fmtInt(points)}</Num>
              <T v="small" color={c.text3}>/ {fmtInt(maxPoints)}</T>
            </Row>
          </View>
          {mine != null ? <T v="label" style={{ textAlign: 'right', maxWidth: '50%' }}>{verdict(gap)}</T> : null}
        </Row>
        <Bar ratio={points / maxPoints} color={points > 0 ? c.success : c.line} height={6} />
      </View>
      <Divider />

      {/* Prono contre ventes réelles */}
      <View style={{ padding: 18, gap: 16 }}>
        {mine != null ? (
          <Compare label="Ton prono" value={mine} ratio={mine / scale} color={c.primary} />
        ) : (
          <T v="small">Tu n'as pas pronostiqué cet album.</T>
        )}
        <Compare label="Ventes réelles" value={real} ratio={real / scale} color={c.text} />
        {mine != null ? (
          <Row style={{ backgroundColor: c.sand, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, justifyContent: 'space-between' }}>
            <T v="small" color={c.text2}>Écart</T>
            <T v="label" style={{ fontVariant: ['tabular-nums'] }}>
              {fmtSigned(mine - real)} ventes{gap != null ? `  ·  ${fmtPct(gap, { signed: true, digits: 0 })}` : ''}
            </T>
          </Row>
        ) : null}
      </View>

      {/* Détail replié */}
      <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" accessibilityState={{ expanded: open }}
        style={{ borderTopWidth: 1, borderColor: c.line, paddingHorizontal: 18, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <T v="label" color={c.primary}>{open ? 'Masquer le détail' : 'Voir le détail'}</T>
        <View style={{ transform: [{ rotate: open ? '-90deg' : '90deg' }] }}>
          <Icon name="suivant" size={18} color={c.primary} stroke={2} />
        </View>
      </Pressable>

      {open ? (
        <View style={{ paddingHorizontal: 18, paddingBottom: 18, gap: 20 }}>
          {/* Points par critère */}
          {lines.length ? (
            <View style={{ gap: 12 }}>
              <T v="h3">Comment tes points sont calculés</T>
              {lines.map((l) => (
                <View key={l.key} style={{ gap: 6 }}>
                  <Row style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <View style={{ flex: 1 }}>
                      <T v="label">{LINE_LABEL[l.key]}</T>
                      {LINE_HELP[l.key] ? <T v="small">{LINE_HELP[l.key]}</T> : null}
                    </View>
                    <T v="label" style={{ fontVariant: ['tabular-nums'] }}>
                      {fmtInt(l.points)} <T v="small" color={c.text3}>/ {fmtInt(l.maxPoints)}</T>
                    </T>
                  </Row>
                  <Bar ratio={l.maxPoints ? l.points / l.maxPoints : 0} color={c.success} height={6} />
                </View>
              ))}
            </View>
          ) : mine != null ? (
            <T v="small">Points en cours de calcul.</T>
          ) : null}

          {/* Canal par canal */}
          {realSplit && pred ? (
            <View style={{ gap: 8 }}>
              <T v="h3">Canal par canal</T>
              <Row style={{ paddingBottom: 4 }}>
                <T v="small" style={{ flex: 1.3 }}> </T>
                <T v="small" color={c.primary} style={{ flex: 1, textAlign: 'right', fontFamily: font.semi }}>Ton prono</T>
                <T v="small" style={{ flex: 1, textAlign: 'right', fontFamily: font.semi, color: c.text }}>Réel</T>
              </Row>
              {CHANNELS.map((ch) => (
                <View key={ch} style={{ borderTopWidth: 1, borderColor: c.line, paddingTop: 8 }}>
                  <Row style={{ alignItems: 'flex-start' }}>
                    <T v="label" style={{ flex: 1.3 }}>{CHANNEL_LABEL[ch]}</T>
                    <View style={{ flex: 1, alignItems: 'flex-end' }}>
                      <Num size={15}>{fmtInt(pred[ch])}</Num>
                      <T v="small" style={{ fontSize: 11 }}>{mine ? fmtPct(pred[ch] / mine, { digits: 0 }) : '—'} du total</T>
                    </View>
                    <View style={{ flex: 1, alignItems: 'flex-end' }}>
                      <Num size={15}>{fmtInt(realSplit[ch])}</Num>
                      <T v="small" style={{ fontSize: 11 }}>{real ? fmtPct(realSplit[ch] / real, { digits: 0 }) : '—'} du total</T>
                    </View>
                  </Row>
                </View>
              ))}
            </View>
          ) : r.mode === 'total' ? (
            <T v="small">Seul le total des ventes a été publié : tu es noté uniquement sur le total.</T>
          ) : null}

          <T v="small" style={{ fontSize: 11 }}>
            Ventes de 1re semaine, streaming converti en ventes inclus · source {r.source}{r.chart_week ? `, ${r.chart_week}` : ''}
          </T>
        </View>
      ) : null}
    </Card>
  );
}
