import { Pressable, View } from 'react-native';
import type { LeaderRow } from '../lib/api';
import { fmtInt } from '../lib/format';
import { font, useTheme } from '../theme/tokens';
import { Avatar, Num, Row, T } from './ui';

/** Ligne de classement : rang en sérif, toi sur fond sable, égalité (« 5= »), sélection pour comparer. */
export function LeaderLine({ row, me, tied, selected, onPress }: {
  row: LeaderRow; me: boolean; tied: boolean; selected?: boolean; onPress?: () => void;
}) {
  const { c } = useTheme();
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'checkbox' : undefined} accessibilityState={{ checked: selected }}>
      <Row gap={12} style={{
        paddingHorizontal: 12, paddingVertical: 12, borderRadius: 12,
        backgroundColor: me ? c.sand : c.surface, borderWidth: 1, borderColor: selected ? c.text : 'transparent',
      }}>
        <T style={{ width: 34, textAlign: 'center', fontFamily: font.bold, fontSize: tied ? 15 : 17, color: row.rank <= 3 && row.points > 0 ? c.text : c.text3 }}>
          {row.rank}{tied ? '=' : ''}
        </T>
        <Avatar pseudo={row.pseudo} me={me} size={32} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <T v="label" numberOfLines={1}>{row.pseudo}</T>
          {/* Albums dont les chiffres SNEP sont publiés (un prono en attente de résultat ne compte pas encore). */}
          <T v="small" style={{ fontSize: 11 }}>{row.albums_scored === 0 ? 'Aucun résultat pour l\'instant' : `Points sur ${row.albums_scored} album${row.albums_scored > 1 ? 's' : ''}`}</T>
        </View>
        <Num size={15}>{fmtInt(row.points)}</Num>
      </Row>
    </Pressable>
  );
}

export function Leaderboard({ rows, meId, selected, onToggle }: {
  rows: LeaderRow[]; meId: string; selected?: Set<string>; onToggle?: (id: string) => void;
}) {
  const counts = new Map<number, number>();
  rows.forEach((r) => counts.set(r.rank, (counts.get(r.rank) ?? 0) + 1));
  return (
    <View style={{ gap: 8 }}>
      {rows.map((r) => (
        <LeaderLine
          key={r.user_id}
          row={r}
          me={r.user_id === meId}
          tied={(counts.get(r.rank) ?? 0) > 1}
          selected={selected?.has(r.user_id)}
          onPress={onToggle && r.user_id !== meId ? () => onToggle(r.user_id) : undefined}
        />
      ))}
    </View>
  );
}
