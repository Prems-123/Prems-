import { useState } from 'react';
import { View } from 'react-native';
import { AlbumOpenCard, AlbumRow } from '../../components/album';
import { Icon } from '../../components/icons';
import { Screen } from '../../components/Screen';
import { Card, Grid, Loading, Notice, Row, SectionTitle, T, TextLink } from '../../components/ui';
import { listAlbums, myPredictions, scoresFor } from '../../lib/api';
import { useUserId } from '../../lib/auth';
import { fmtWeekRange, isoWeek } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import { albumStatus, isOpen } from '../../lib/status';
import { useTheme } from '../../theme/tokens';

const RESULTS_PREVIEW = 3;

export default function Sorties() {
  const { c } = useTheme();
  const [allResults, setAllResults] = useState(false);
  const uid = useUserId();
  const { data, error, loading, reload } = useLoad(async () => {
    const [albums, preds, scores] = await Promise.all([listAlbums(), myPredictions(uid), scoresFor([uid])]);
    return { albums, preds: new Map(preds.map((p) => [p.album_id, p])), scores: new Map(scores.map((s) => [s.album_id, s])) };
  }, [uid]);

  const now = Date.now();
  const groups = { open: [] as NonNullable<typeof data>['albums'], locked: [] as NonNullable<typeof data>['albums'], done: [] as NonNullable<typeof data>['albums'] };
  for (const a of data?.albums ?? []) {
    const s = albumStatus(a, a.result, now);
    if (isOpen(s)) groups.open.push(a);
    else if (s === 'locked' || s === 'waiting') groups.locked.push(a);
    else if (s === 'published' || s === 'unpublished') groups.done.push(a);
    // Annoncés sans date et sorties annulées : pas affichés ici.
  }
  groups.done.reverse(); // plus récents d'abord

  return (
    <Screen kicker={`Semaine ${isoWeek(new Date())} · ${fmtWeekRange(new Date())}`} title="Sorties" onRefresh={reload} refreshing={loading && !!data}>
      {error ? <Notice kind="error">{error}</Notice> : null}
      {!data && loading ? <Loading /> : null}

      {data && (
        <>
          <SectionTitle right="Ferme jeudi 23:59">À pronostiquer</SectionTitle>
          {groups.open.length ? (
            <Grid gap={12}>
              {groups.open.map((a) => <AlbumOpenCard key={a.id} album={a} pred={data.preds.get(a.id)} />)}
            </Grid>
          ) : (
            <Card outline padding={28}>
              <View style={{ alignItems: 'center', gap: 10 }}>
                <Icon name="sorties" size={32} color={c.text3} stroke={1.2} />
                <T v="h2">Semaine calme</T>
                <T style={{ textAlign: 'center' }}>Aucune sortie suivie n'est ouverte aux pronos pour l'instant.</T>
              </View>
            </Card>
          )}

          {groups.locked.length > 0 && (
            <>
              <SectionTitle right="Chiffres à venir">Verrouillés</SectionTitle>
              <Grid gap={10}>
                {groups.locked.map((a) => <AlbumRow key={a.id} album={a} pred={data.preds.get(a.id)} />)}
              </Grid>
            </>
          )}

          {groups.done.length > 0 && (
            // Section secondaire : titre discret, 3 derniers résultats, le reste sur demande.
            <View style={{ gap: 10, marginTop: 18 }}>
              <Row style={{ justifyContent: 'space-between', alignItems: 'baseline', paddingHorizontal: 4 }}>
                <T v="caption">Derniers résultats</T>
                {groups.done.length > RESULTS_PREVIEW ? (
                  <TextLink label={allResults ? 'Voir moins' : `Tout voir (${groups.done.length})`} onPress={() => setAllResults((v) => !v)} />
                ) : (
                  <T v="small">Source SNEP</T>
                )}
              </Row>
              <Grid gap={10}>
                {(allResults ? groups.done : groups.done.slice(0, RESULTS_PREVIEW)).map((a) => (
                  <AlbumRow key={a.id} album={a} pred={data.preds.get(a.id)} score={data.scores.get(a.id)} />
                ))}
              </Grid>
            </View>
          )}
        </>
      )}
    </Screen>
  );
}
