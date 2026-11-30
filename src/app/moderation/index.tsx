import { router } from 'expo-router';
import { View } from 'react-native';
import { Cover, StatusTag } from '../../components/album';
import { Screen } from '../../components/Screen';
import { Button, Card, Grid, Loading, Notice, Row, T } from '../../components/ui';
import { listAlbums } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { fmtDay, fromSqlDate } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import { albumStatus } from '../../lib/status';

export default function Moderation() {
  const { profile } = useAuth();
  const { data, error, loading, reload } = useLoad(() => listAlbums(), []);

  if (!profile?.is_moderator) {
    return <Screen back title="Modération"><Notice kind="error">Réservé aux modérateurs.</Notice></Screen>;
  }
  const now = Date.now();
  const albums = [...(data ?? [])].reverse();

  return (
    <Screen back navTitle="Modération" kicker="Espace modérateur" title="Albums" onRefresh={reload} refreshing={loading && !!data}>
      <Notice>
        Ajoute un album dès son annonce : les pronos s'ouvrent tout de suite si la date est connue, et ferment
        automatiquement la veille de la sortie à 23:59 (heure de Paris).
      </Notice>
      <Button label="Ajouter un album" onPress={() => router.push('/moderation/album')} />
      {error ? <Notice kind="error">{error}</Notice> : null}
      {!data && loading ? <Loading /> : null}
      <Grid gap={12}>
        {albums.map((a) => {
          const s = albumStatus(a, a.result, now);
          const canPublish = a.locks_at && new Date(a.locks_at).getTime() <= now && !a.cancelled;
          return (
            <Card key={a.id} padding={12}>
              <View style={{ gap: 12 }}>
                <Row gap={12}>
                  <Cover color={a.cover_color} url={a.cover_url} size={44} />
                  <View style={{ flex: 1 }}>
                    <T v="h3" numberOfLines={1}>{a.title}</T>
                    <T v="small" numberOfLines={1}>{a.artist} · {a.release_date ? fmtDay(fromSqlDate(a.release_date)) : 'date à venir'}</T>
                  </View>
                  <StatusTag status={s} />
                </Row>
                <Row gap={8}>
                  <Button small kind="secondary" label="Modifier" onPress={() => router.push(`/moderation/album?id=${a.id}`)} style={{ flex: 1 }} />
                  <Button small kind={a.result ? 'secondary' : 'primary'} label={a.result ? 'Corriger les chiffres' : 'Saisir les chiffres'} disabled={!canPublish}
                    onPress={() => router.push(`/moderation/resultats/${a.id}`)} style={{ flex: 1.4 }} />
                </Row>
              </View>
            </Card>
          );
        })}
      </Grid>
    </Screen>
  );
}
