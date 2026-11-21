import { View } from 'react-native';
import { AlbumOpenCard, AlbumRow } from '../../components/album';
import { Icon } from '../../components/icons';
import { Screen } from '../../components/Screen';
import { Card, Loading, Notice, SectionTitle, T } from '../../components/ui';
import { listAlbums, myPredictions, scoresFor } from '../../lib/api';
import { useUserId } from '../../lib/auth';
import { isoWeek } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import { albumStatus, isOpen } from '../../lib/status';
import { useTheme } from '../../theme/tokens';

export default function Sorties() {
  const { c } = useTheme();
  const uid = useUserId();
  const { data, error, loading, reload } = useLoad(async () => {
    const [albums, preds, scores] = await Promise.all([listAlbums(), myPredictions(uid), scoresFor([uid])]);
    return { albums, preds: new Map(preds.map((p) => [p.album_id, p])), scores: new Map(scores.map((s) => [s.album_id, s])) };
  }, [uid]);

  const now = Date.now();
  const groups = { open: [] as NonNullable<typeof data>['albums'], locked: [] as NonNullable<typeof data>['albums'], done: [] as NonNullable<typeof data>['albums'], later: [] as NonNullable<typeof data>['albums'] };
  for (const a of data?.albums ?? []) {
    const s = albumStatus(a, a.result, now);
    if (isOpen(s)) groups.open.push(a);
    else if (s === 'locked' || s === 'waiting') groups.locked.push(a);
    else if (s === 'published' || s === 'unpublished') groups.done.push(a);
    else groups.later.push(a);
  }
  groups.done.reverse(); // plus récents d'abord

  return (
    <Screen kicker={`Semaine ${isoWeek(new Date())}`} title="Sorties" onRefresh={reload} refreshing={loading && !!data}>
      {error ? <Notice kind="error">{error}</Notice> : null}
      {!data && loading ? <Loading /> : null}

      {data && (
        <>
          <SectionTitle>À pronostiquer · ferme jeudi 23:59</SectionTitle>
          {groups.open.length ? (
            <View style={{ gap: 14 }}>
              {groups.open.map((a) => <AlbumOpenCard key={a.id} album={a} pred={data.preds.get(a.id)} />)}
            </View>
          ) : (
            <Card padding={24}>
              <View style={{ alignItems: 'center', gap: 12 }}>
                <View style={{ width: 96, height: 96, borderRadius: 48, borderWidth: 2, borderStyle: 'dashed', borderColor: c.text3, backgroundColor: c.sand, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="sorties" size={40} color={c.text3} stroke={1.8} />
                </View>
                <T v="h2">Semaine calme</T>
                <T style={{ textAlign: 'center' }}>Aucune sortie suivie n'est ouverte aux pronos pour l'instant.</T>
              </View>
            </Card>
          )}

          {groups.locked.length > 0 && (
            <>
              <SectionTitle>Verrouillés · chiffres à venir</SectionTitle>
              <View style={{ gap: 10 }}>
                {groups.locked.map((a) => <AlbumRow key={a.id} album={a} pred={data.preds.get(a.id)} />)}
              </View>
            </>
          )}

          {groups.done.length > 0 && (
            <>
              <SectionTitle>Résultats · source SNEP</SectionTitle>
              <View style={{ gap: 10 }}>
                {groups.done.map((a) => <AlbumRow key={a.id} album={a} pred={data.preds.get(a.id)} score={data.scores.get(a.id)} />)}
              </View>
            </>
          )}

          {groups.later.length > 0 && (
            <>
              <SectionTitle>Annoncés sans date · annulés</SectionTitle>
              <View style={{ gap: 10 }}>
                {groups.later.map((a) => <AlbumRow key={a.id} album={a} />)}
              </View>
            </>
          )}
        </>
      )}
    </Screen>
  );
}
