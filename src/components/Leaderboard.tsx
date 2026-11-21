import { Pressable, View } from 'react-native';
import type { LeaderRow } from '../lib/api';
import { fmtInt } from '../lib/format';
import { font, useTheme } from '../theme/tokens';
import { Avatar, Num, Row, T } from './ui';

const PODIUM = ['#F2C230', '#C9CCD6', '#D98E4F'];

/** Ligne de classement : podium, standard, toi (ombre violette), égalité (« 5= »). */
export function LeaderLine({ row, me, tied, selected, onPress }: {
  row: LeaderRow; me: boolean; tied: boolean; selected?: boolean; onPress?: () => void;
}) {
  const { c, isDark } = useTheme();
  const podium = row.rank <= 3 && row.points > 0 ? PODIUM[row.rank - 1] : null;
  const bg = podium ?? (selected ? c.lavender : c.surface);
  const fg = podium || selected ? '#1B1A2E' : c.text;
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'checkbox' : undefined} accessibilityState={{ checked: selected }}>
      <View style={{ paddingRight: me ? 3 : 0, paddingBottom: me ? 3 : 0 }}>
        {me && <View style={{ position: 'absolute', left: 3, top: 3, right: 0, bottom: 0, borderRadius: 14, backgroundColor: c.primary }} />}
        <Row gap={10} style={{
          paddingHorizontal: 12, paddingVertical: 9, borderRadius: 14, borderWidth: 2,
          borderColor: podium && isDark ? '#07061A' : c.stroke, backgroundColor: bg,
        }}>
          <T style={{ width: 30, textAlign: 'center', fontFamily: font.display, fontSize: tied ? 13 : 16, color: podium ? '#1B1A2E' : tied ? c.text3 : fg }}>
            {row.rank}{tied ? '=' : ''}
          </T>
          <Avatar pseudo={row.pseudo} me={me} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <T v="label" color={fg} numberOfLines={1}>{row.pseudo}</T>
            <T v="small" style={{ fontSize: 11, color: podium || selected ? '#3B3A52' : c.text3 }}>{row.albums_scored} album{row.albums_scored > 1 ? 's' : ''} noté{row.albums_scored > 1 ? 's' : ''}</T>
          </View>
          <Num size={15} color={fg}>{fmtInt(row.points)}</Num>
        </Row>
      </View>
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
