// Carte résultat : prono vs chiffre SNEP, écart, points (total + répartition
// par canal, ou total seul quand seul le total est publié).
import { View } from 'react-native';
import type { AlbumWithResult, Prediction, Score } from '../lib/api';
import { fmtInt, fmtPct, fmtSigned } from '../lib/format';
import { CHANNELS, sumSplit, type ChannelSplit, type LineScore } from '../lib/scoring';
import { useTheme } from '../theme/tokens';
import { Card, Divider, Num, Row, T } from './ui';

// Anciennes lignes canal par canal (points calculés avant le barème 80/20), tant
// que l'album n'a pas été recalculé.
type LegacyLine = { key: 'physical' | 'download' | 'streaming'; guess: number; real: number; gap: number | null; points: number; maxPoints: number };
type AnyLine = LineScore | LegacyLine;

const LABEL: Record<AnyLine['key'], string> = {
  physical: 'Physique',
  download: 'Téléchargement',
  streaming: 'Streaming (éq. ventes)',
  total: 'Total',
  split: 'Répartition par canal',
};
const SHORT: Record<keyof ChannelSplit, string> = { physical: 'phys.', download: 'télé.', streaming: 'stream.' };
const fmtShares = (s: ChannelSplit) => CHANNELS.map((ch) => `${SHORT[ch]} ${Math.round(s[ch] * 100)} %`).join(' · ');

function verdict(gap: number | null): string {
  if (gap == null) return '';
  const a = Math.abs(gap);
  if (a < 0.02) return 'Pile-poil. Tu bosses au SNEP ?';
  if (a < 0.1) return 'Très proche. Joli flair.';
  if (a < 0.3) return gap > 0 ? 'Un peu optimiste.' : 'Un peu frileux.';
  return gap > 0 ? 'Tu rêvais un peu grand.' : "Tu l'as largement sous-estimé.";
}

export function ResultCard({ album, pred, score }: { album: AlbumWithResult; pred?: Prediction; score?: Score }) {
  const { c } = useTheme();
  const r = album.result!;
  const realTotal = r.total ?? 0;
  const myTotal = pred ? sumSplit(pred) : null;
  const totalGap = myTotal != null && realTotal > 0 ? (myTotal - realTotal) / realTotal : null;
  const lines = (score?.breakdown ?? []) as AnyLine[];

  return (
    <Card padding={0}>
      <Row gap={0} style={{ alignItems: 'stretch' }}>
        <View style={{ flex: 1, padding: 16, gap: 2 }}>
          <T v="caption">Ton prono</T>
          <Num size={30}>{myTotal != null ? fmtInt(myTotal) : '—'}</Num>
        </View>
        <View style={{ width: 1, backgroundColor: c.line }} />
        <View style={{ flex: 1, padding: 16, gap: 2 }}>
          <T v="caption">Chiffre SNEP</T>
          <Num size={30}>{fmtInt(realTotal)}</Num>
        </View>
      </Row>
      <Divider />

      <Row style={{ padding: 16, justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flex: 1, gap: 2 }}>
          <T v="caption">Écart sur le total</T>
          {myTotal != null ? (
            <>
              <Num size={16}>{fmtSigned(myTotal - realTotal)}{totalGap != null ? ` · ${fmtPct(totalGap, { signed: true })}` : ''}</Num>
              <T v="small" color={c.text2}>{verdict(totalGap)}</T>
            </>
          ) : (
            <T v="small" color={c.text2}>Pas de prono sur cet album.</T>
          )}
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          {/* Vert seulement pour des points gagnés : 0 reste neutre. */}
          <Num size={40} color={(score?.points ?? 0) > 0 ? c.success : c.text3}>+{score?.points ?? 0}</Num>
          <T v="caption">points</T>
        </View>
      </Row>

      <View style={{ borderTopWidth: 1, borderColor: c.line, marginHorizontal: 16, paddingVertical: 12, gap: 8 }}>
        {r.mode === 'total' ? (
          <T v="small" color={c.text2}>Noté sur le total · détail non publié</T>
        ) : null}
        {lines.map((l) => (
          <Row key={l.key} style={{ justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <T v="small" color={c.text}>{LABEL[l.key]}</T>
              {l.key === 'split' ? (
                <>
                  <T v="small" style={{ fontSize: 11 }}>Toi : {fmtShares(l.guess)}</T>
                  <T v="small" style={{ fontSize: 11 }}>SNEP : {fmtShares(l.real)}</T>
                </>
              ) : (
                <T v="small" style={{ fontSize: 11 }}>
                  {fmtInt(l.guess)} vs {fmtInt(l.real)}{l.gap != null ? ` · ${fmtPct(l.gap, { signed: true })}` : ''}
                </T>
              )}
            </View>
            <Num size={14}>+{l.points} <T v="small" style={{ fontSize: 11 }}>/ {l.maxPoints}</T></Num>
          </Row>
        ))}
        {!lines.length && r.mode === 'detail' && pred ? (
          <T v="small">Points en cours de calcul.</T>
        ) : null}
        <T v="small" style={{ fontSize: 11, marginTop: 4 }}>
          {fmtInt(realTotal)} ventes, équivalents streaming inclus · {r.source}{r.chart_week ? `, ${r.chart_week}` : ''}
        </T>
      </View>
    </Card>
  );
}
