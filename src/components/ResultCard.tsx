// Carte résultat : prono vs chiffre SNEP, canal par canal (ou sur le total
// quand seul le total est publié), écart, points.
import { View } from 'react-native';
import type { AlbumWithResult, Prediction, Score } from '../lib/api';
import { fmtInt, fmtPct, fmtSigned } from '../lib/format';
import { sumSplit, type LineScore } from '../lib/scoring';
import { font, useTheme } from '../theme/tokens';
import { Card, Num, Row, T } from './ui';

const LABEL: Record<LineScore['key'], string> = {
  physical: 'Physique',
  download: 'Téléchargement',
  streaming: 'Streaming (éq. ventes)',
  total: 'Total',
};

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
  const lines = score?.breakdown ?? [];

  return (
    <Card padding={0}>
      <Row gap={0} style={{ borderBottomWidth: 2, borderColor: c.stroke }}>
        <View style={{ flex: 1, padding: 14, borderRightWidth: 2, borderColor: c.stroke, gap: 4 }}>
          <T v="caption">Ton prono</T>
          <Num size={26}>{myTotal != null ? fmtInt(myTotal) : '—'}</Num>
        </View>
        <View style={{ flex: 1, padding: 14, gap: 4, backgroundColor: c.bg }}>
          <T v="caption">Chiffre SNEP</T>
          <Num size={26}>{fmtInt(realTotal)}</Num>
        </View>
      </Row>

      <Row style={{ padding: 14, justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flex: 1, gap: 2 }}>
          <T v="caption">Écart sur le total</T>
          {myTotal != null ? (
            <>
              <Num size={18}>{fmtSigned(myTotal - realTotal)}{totalGap != null ? ` · ${fmtPct(totalGap, { signed: true })}` : ''}</Num>
              <T v="small" color={c.text2}>{verdict(totalGap)}</T>
            </>
          ) : (
            <T v="small" color={c.text2}>Pas de prono sur cet album.</T>
          )}
        </View>
        <View style={{ backgroundColor: c.mint, borderWidth: 2, borderColor: '#1B1A2E', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6, transform: [{ rotate: '3deg' }] }}>
          <Num size={26} color="#1B1A2E">+{score?.points ?? 0}</Num>
        </View>
      </Row>

      <View style={{ borderTopWidth: 1, borderStyle: 'dashed', borderColor: c.text3, marginHorizontal: 14, paddingVertical: 10, gap: 6 }}>
        {r.mode === 'total' ? (
          <T v="small" color={c.text2} style={{ fontFamily: font.bodyBold }}>Noté sur le total · détail non publié</T>
        ) : null}
        {lines.map((l) => (
          <Row key={l.key} style={{ justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <T v="small" color={c.text2}>{LABEL[l.key]}</T>
              <T v="small" style={{ fontSize: 11 }}>
                {fmtInt(l.guess)} vs {fmtInt(l.real)}{l.gap != null ? ` · ${fmtPct(l.gap, { signed: true })}` : ''}
              </T>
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
