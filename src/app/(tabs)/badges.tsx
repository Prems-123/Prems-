// Badges : trophées débloqués selon les pronos. Grille façon jeu vidéo :
// débloqués en couleur (avec la date quand on la connaît), les autres grisés avec
// la progression. Les nouveaux depuis la dernière visite portent « Nouveau ».
import { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { Screen } from '../../components/Screen';
import { Loading, Notice, Row, T } from '../../components/ui';
import { useUserId } from '../../lib/auth';
import { fmtDay, fmtInt } from '../../lib/format';
import { useLayout } from '../../lib/layout';
import { readSeen, useBadges, writeSeen, type PlayerBadge } from '../../lib/useBadges';
import { font, useTheme } from '../../theme/tokens';

function BadgeCard({ b, isNew, width }: { b: PlayerBadge; isNew: boolean; width: `${number}%` }) {
  const { c } = useTheme();
  const { unlocked, current, target, since } = b.status;
  const tint = b.shame ? c.error : c.success;
  const tintBg = b.shame ? c.errorBg : c.successBg;
  return (
    <View style={{
      width, backgroundColor: c.surface, borderRadius: 16, padding: 14, gap: 10, alignItems: 'center',
      borderWidth: isNew ? 2 : 0, borderColor: tint,
    }}>
      {isNew ? (
        <View style={{ position: 'absolute', top: 8, right: 8, backgroundColor: tint, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
          <T v="small" color="#FFFFFF" style={{ fontSize: 10, fontFamily: font.semi }}>Nouveau</T>
        </View>
      ) : null}
      <View style={{
        width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center',
        backgroundColor: unlocked ? tintBg : c.sand,
      }}>
        <Text style={{ fontSize: 36, opacity: unlocked ? 1 : 0.3 }} accessibilityElementsHidden>{b.emoji}</Text>
      </View>
      <View style={{ alignItems: 'center', gap: 2 }}>
        <T v="h3" style={{ textAlign: 'center', fontSize: 15, lineHeight: 19, color: unlocked ? c.text : c.text2 }}>{b.name}</T>
        <T v="small" style={{ textAlign: 'center', fontSize: 12 }}>{b.description}</T>
      </View>
      <View style={{ marginTop: 'auto', alignSelf: 'stretch', gap: 4 }}>
        {unlocked ? (
          <T v="small" color={tint} style={{ textAlign: 'center', fontFamily: font.semi, fontSize: 12 }}>
            {b.shame ? 'Badge de la honte' : 'Débloqué'}{since ? ` · ${fmtDay(new Date(since))}` : ''}
          </T>
        ) : target > 1 ? (
          <>
            <View style={{ height: 4, borderRadius: 2, backgroundColor: c.sand, overflow: 'hidden' }}>
              <View style={{ height: '100%', width: `${(current / target) * 100}%`, backgroundColor: c.text3 }} />
            </View>
            <T v="small" style={{ textAlign: 'center', fontSize: 11 }}>{fmtInt(current)} / {fmtInt(target)}</T>
          </>
        ) : (
          <T v="small" style={{ textAlign: 'center', fontSize: 11 }}>À débloquer</T>
        )}
      </View>
    </View>
  );
}

/** Grille : 2 colonnes sur téléphone, 3 ou 4 sur grand écran. */
function BadgeGrid({ items, seen }: { items: PlayerBadge[]; seen: Set<string> }) {
  const { columns, wide } = useLayout();
  const n = wide ? 4 : columns === 2 ? 3 : 2;
  const width = `${(100 - (n - 1) * 3) / n}%` as const; // 3 % d'espace entre colonnes
  const rows: PlayerBadge[][] = [];
  for (let i = 0; i < items.length; i += n) rows.push(items.slice(i, i + n));
  return (
    <View style={{ gap: 12 }}>
      {rows.map((r, i) => (
        <Row key={i} gap={0} style={{ alignItems: 'stretch', justifyContent: 'space-between' }}>
          {r.map((b) => <BadgeCard key={b.id} b={b} width={width} isNew={b.status.unlocked && !seen.has(b.id)} />)}
          {Array.from({ length: n - r.length }, (_, k) => <View key={`v${k}`} style={{ width }} />)}
        </Row>
      ))}
    </View>
  );
}

export default function Badges() {
  const { c } = useTheme();
  const uid = useUserId();
  const { data, error, loading, reload } = useBadges();
  // Badges déjà vus au moment d'ouvrir l'écran : les autres débloqués sont « Nouveau ».
  const [seen, setSeen] = useState<Set<string>>(() => readSeen(uid));
  useEffect(() => {
    if (!data) return;
    const unlocked = data.filter((b) => b.status.unlocked).map((b) => b.id);
    const before = readSeen(uid);
    writeSeen(uid, unlocked);
    setSeen(before);
  }, [data, uid]);

  const { unlocked, locked } = useMemo(() => ({
    unlocked: (data ?? []).filter((b) => b.status.unlocked),
    locked: (data ?? []).filter((b) => !b.status.unlocked),
  }), [data]);
  const total = data?.length ?? 0;

  return (
    <Screen title="Badges" onRefresh={reload} refreshing={loading && !!data}>
      {error ? <Notice kind="error">{error}</Notice> : null}
      {!data && loading ? <Loading /> : null}
      {data && (
        <>
          <View style={{ backgroundColor: c.surface, borderRadius: 16, padding: 16, gap: 10 }}>
            <Row style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
              <T v="label">Ta collection</T>
              <T v="label" style={{ fontVariant: ['tabular-nums'] }}>{unlocked.length} / {total}</T>
            </Row>
            <View style={{ height: 8, borderRadius: 4, backgroundColor: c.sand, overflow: 'hidden' }}>
              <View style={{ height: '100%', width: `${total ? (unlocked.length / total) * 100 : 0}%`, backgroundColor: c.success }} />
            </View>
            <T v="small">Débloque des badges en pronostiquant. Certains sont… moins glorieux que d'autres.</T>
          </View>

          {unlocked.length > 0 && (
            <View style={{ gap: 12 }}>
              <T v="h2" style={{ paddingHorizontal: 4 }}>Débloqués</T>
              <BadgeGrid items={unlocked} seen={seen} />
            </View>
          )}
          {locked.length > 0 && (
            <View style={{ gap: 12 }}>
              <T v="h2" style={{ paddingHorizontal: 4 }}>À débloquer</T>
              <BadgeGrid items={locked} seen={seen} />
            </View>
          )}
          {total === 0 && <Notice>Aucun badge pour l'instant.</Notice>}
        </>
      )}
    </Screen>
  );
}
