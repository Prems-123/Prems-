// Liste des badges (modérateur) : créer, modifier, voir les désactivés.
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Screen } from '../../components/Screen';
import { Button, Card, Loading, Notice, Row, T, Tag } from '../../components/ui';
import { listBadges } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { parseRule, RULES } from '../../lib/badges';
import { useLoad } from '../../lib/hooks';
import { useTheme } from '../../theme/tokens';

export default function ModerationBadges() {
  const { profile } = useAuth();
  const { c } = useTheme();
  const { data, error, loading, reload } = useLoad(() => listBadges(), []);
  const parents = [{ label: 'Modération', href: '/moderation' as const }];

  if (!profile?.is_moderator) return <Screen narrow back parents={parents} title="Badges"><Notice kind="error">Réservé aux modérateurs.</Notice></Screen>;

  return (
    <Screen narrow back parents={parents} kicker="Modération" title="Badges" onRefresh={reload} refreshing={loading && !!data}>
      <Notice>
        Chaque badge suit une règle choisie dans une liste (nombre de pronos, précision, ligues…). Les joueurs le
        débloquent automatiquement dès que la règle est remplie, y compris pour leurs pronos passés.
      </Notice>
      <Button label="Créer un badge" onPress={() => router.push('/moderation/badge')} />
      {error ? <Notice kind="error">{error}</Notice> : null}
      {!data && loading ? <Loading /> : null}
      <View style={{ gap: 8 }}>
        {(data ?? []).map((b) => {
          const rule = parseRule(b.rule);
          return (
            <Pressable key={b.id} onPress={() => router.push(`/moderation/badge?id=${b.id}`)} accessibilityRole="button">
              {({ pressed }) => (
                <Card padding={12} style={{ opacity: pressed ? 0.8 : b.active ? 1 : 0.55 }}>
                  <Row gap={12}>
                    <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: b.shame ? c.errorBg : c.successBg, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ fontSize: 22 }}>{b.emoji}</Text>
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <T v="h3" numberOfLines={1}>{b.name}</T>
                      <T v="small" numberOfLines={2}>
                        {rule ? RULES[rule.type].describe(rule as unknown as Record<string, number>) : 'Règle invalide'}
                      </T>
                    </View>
                    {!b.active ? <Tag label="Désactivé" /> : b.shame ? <Tag label="Honte" color={c.error} /> : null}
                  </Row>
                </Card>
              )}
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}
