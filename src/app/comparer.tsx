// Comparaison de mes points avec un ou plusieurs joueurs : au total et album par album.
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { Screen } from '../components/Screen';
import { Avatar, Card, Loading, Notice, Num, Row, SectionTitle, T } from '../components/ui';
import { getLeague, listAlbums, profiles, scoresFor } from '../lib/api';
import { useUserId } from '../lib/auth';
import { fmtInt } from '../lib/format';
import { useLoad } from '../lib/hooks';
import { useTheme } from '../theme/tokens';

export default function Comparer() {
  const { ids: raw, ligue } = useLocalSearchParams<{ ids: string; ligue?: string }>();
  const ids = (raw ?? '').split(',').filter(Boolean);
  const uid = useUserId();
  const { c } = useTheme();
  const { data, error } = useLoad(async () => {
    const [people, scores, albums, league] = await Promise.all([profiles(ids), scoresFor(ids), listAlbums(), ligue ? getLeague(ligue).catch(() => null) : null]);
    return { people, scores, albums, league };
  }, [raw, ligue]);
  // Le face-à-face se range sous la ligue d'où il est lancé.
  const parents = ligue ? [{ label: data?.league?.name ?? 'Ligue', href: `/ligue/${ligue}` }] : [];

  if (!data) return <Screen back parents={parents} title="Comparer">{error ? <Notice kind="error">{error}</Notice> : <Loading />}</Screen>;

  // Ordre : moi d'abord, puis l'ordre demandé.
  const people = ids.map((id) => data.people.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => !!p);
  const pts = (u: string, a?: string) => data.scores.filter((s) => s.user_id === u && (!a || s.album_id === a)).reduce((x, s) => x + s.points, 0);
  const totals = people.map((p) => pts(p.id));
  const best = Math.max(...totals);
  const albumIds = new Set(data.scores.map((s) => s.album_id));
  const albums = data.albums.filter((a) => albumIds.has(a.id)).reverse();
  const COL = 76;

  return (
    <Screen back parents={parents} kicker="Comparaison" title="Face à face">
      <Row gap={12} style={{ flexWrap: 'wrap' }}>
        {people.map((p, i) => (
          <Card key={p.id} bg={totals[i] === best ? c.sand : undefined} style={{ flexGrow: 1, flexBasis: '45%' }}>
            <Row gap={12}>
              <Avatar pseudo={p.pseudo} me={p.id === uid} />
              <View style={{ flex: 1 }}>
                <T v="label" numberOfLines={1}>{p.pseudo}</T>
                <Num size={30}>{fmtInt(totals[i])}</Num>
                <T v="small" style={{ fontSize: 11 }}>{totals[i] === best ? 'en tête' : `${fmtInt(totals[i] - best)} pts`}</T>
              </View>
            </Row>
          </Card>
        ))}
      </Row>

      <SectionTitle>Album par album</SectionTitle>
      {albums.length === 0 ? (
        <Notice>Aucun résultat publié pour l'instant.</Notice>
      ) : (
        <Card padding={0}>
          <ScrollView horizontal contentContainerStyle={{ flexGrow: 1 }}>
            <View style={{ flexGrow: 1 }}>
              <Row gap={0} style={{ borderBottomWidth: 1, borderColor: c.line }}>
                <View style={{ minWidth: 150, flexGrow: 1, padding: 12 }}><T v="caption">Album</T></View>
                {people.map((p) => (
                  <View key={p.id} style={{ width: COL, padding: 12, alignItems: 'flex-end' }}>
                    <T v="caption" numberOfLines={1} color={p.id === uid ? c.text : undefined}>{p.id === uid ? 'Toi' : p.pseudo}</T>
                  </View>
                ))}
              </Row>
              {albums.map((a, i) => {
                const row = people.map((p) => {
                  const s = data.scores.find((x) => x.user_id === p.id && x.album_id === a.id);
                  return s ? s.points : null;
                });
                const top = Math.max(...row.map((v) => v ?? -1));
                return (
                  <Pressable key={a.id} onPress={() => router.push(`/album/${a.id}`)}>
                    <Row gap={0} style={{ borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
                      <View style={{ minWidth: 150, flexGrow: 1, padding: 12 }}>
                        <T v="label" numberOfLines={1} style={{ fontSize: 13 }}>{a.title}</T>
                        <T v="small" numberOfLines={1} style={{ fontSize: 11 }}>{a.artist}</T>
                      </View>
                      {row.map((v, j) => (
                        <View key={people[j].id} style={{ width: COL, padding: 12, alignItems: 'flex-end' }}>
                          <Num size={14} color={v === top && v !== null ? c.success : v === null ? c.text3 : undefined}>
                            {v === null ? '—' : fmtInt(v)}
                          </Num>
                        </View>
                      ))}
                    </Row>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </Card>
      )}
      <T v="small">— = pas de prono sur cet album. En vert : le meilleur score de la ligne.</T>
    </Screen>
  );
}
