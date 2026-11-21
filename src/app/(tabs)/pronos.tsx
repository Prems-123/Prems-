import { View } from 'react-native';
import { AlbumRow } from '../../components/album';
import { Screen } from '../../components/Screen';
import { Card, Loading, Notice, Num, Row, SectionTitle, T } from '../../components/ui';
import { listAlbums, myPredictions, scoresFor, type AlbumWithResult } from '../../lib/api';
import { useUserId } from '../../lib/auth';
import { fmtInt } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import { albumStatus, isOpen } from '../../lib/status';
import { useTheme } from '../../theme/tokens';

export default function MesPronos() {
  const { c } = useTheme();
  const uid = useUserId();
  const { data, error, loading, reload } = useLoad(async () => {
    const [albums, preds, scores] = await Promise.all([listAlbums(), myPredictions(uid), scoresFor([uid])]);
    return { albums, preds: new Map(preds.map((p) => [p.album_id, p])), scores: new Map(scores.map((s) => [s.album_id, s])) };
  }, [uid]);

  const now = Date.now();
  const todo: AlbumWithResult[] = [];
  const pending: AlbumWithResult[] = [];
  const scored: AlbumWithResult[] = [];
  for (const a of data?.albums ?? []) {
    const s = albumStatus(a, a.result, now);
    const has = data?.preds.has(a.id);
    if (isOpen(s) && !has) todo.push(a);
    else if (has && (isOpen(s) || s === 'locked' || s === 'waiting')) pending.push(a);
    else if (has && (s === 'published' || s === 'unpublished' || s === 'cancelled')) scored.push(a);
  }
  scored.reverse();
  const totalPts = [...(data?.scores.values() ?? [])].reduce((a, s) => a + s.points, 0);

  return (
    <Screen title="Mes pronos" onRefresh={reload} refreshing={loading && !!data}>
      {error ? <Notice kind="error">{error}</Notice> : null}
      {!data && loading ? <Loading /> : null}
      {data && (
        <>
          <Row gap={10}>
            <Card style={{ flex: 1 }} shadow={0} bg={todo.length ? c.mint : undefined}>
              <Num size={22} color={todo.length ? '#1B1A2E' : undefined}>{todo.length}</Num>
              <T v="small" color={todo.length ? '#1B1A2E' : undefined}>pronos à faire</T>
            </Card>
            <Card style={{ flex: 1 }} shadow={0}>
              <Num size={22}>{fmtInt(totalPts)}</Num>
              <T v="small">points au total</T>
            </Card>
          </Row>

          {todo.length > 0 && (
            <>
              <SectionTitle>À faire avant jeudi 23:59</SectionTitle>
              <View style={{ gap: 10 }}>{todo.map((a) => <AlbumRow key={a.id} album={a} />)}</View>
            </>
          )}
          {pending.length > 0 && (
            <>
              <SectionTitle>En cours</SectionTitle>
              <View style={{ gap: 10 }}>{pending.map((a) => <AlbumRow key={a.id} album={a} pred={data.preds.get(a.id)} />)}</View>
            </>
          )}
          {scored.length > 0 && (
            <>
              <SectionTitle>Historique</SectionTitle>
              <View style={{ gap: 10 }}>{scored.map((a) => <AlbumRow key={a.id} album={a} pred={data.preds.get(a.id)} score={data.scores.get(a.id)} />)}</View>
            </>
          )}
          {!todo.length && !pending.length && !scored.length && (
            <Notice>Aucun prono pour l'instant. Va dans Sorties pour commencer.</Notice>
          )}
        </>
      )}
    </Screen>
  );
}
