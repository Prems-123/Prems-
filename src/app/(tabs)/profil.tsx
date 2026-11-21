import { router } from 'expo-router';
import { Alert, View } from 'react-native';
import { AlbumRow } from '../../components/album';
import { Screen, useToast } from '../../components/Screen';
import { Avatar, Button, Card, Loading, Notice, Num, Row, SectionTitle, T } from '../../components/ui';
import { deleteMyAccount, friendlyError, listAlbums, myPredictions, resultToScoring, scoresFor } from '../../lib/api';
import { useAuth, useUserId } from '../../lib/auth';
import { fmtInt, fmtPct } from '../../lib/format';
import { useLoad } from '../../lib/hooks';
import { accuracyPct, sumSplit } from '../../lib/scoring';
import { supabase } from '../../lib/supabase';
import { useTheme } from '../../theme/tokens';

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

export default function Profil() {
  const { c } = useTheme();
  const uid = useUserId();
  const { profile } = useAuth();
  const toast = useToast();
  const { data, error, loading, reload } = useLoad(async () => {
    const [albums, preds, scores] = await Promise.all([listAlbums(), myPredictions(uid), scoresFor([uid])]);
    return { albums, preds, scores };
  }, [uid]);

  const stats = (() => {
    if (!data) return null;
    const accs: number[] = [];
    let bestGap: number | null = null;
    for (const p of data.preds) {
      const a = data.albums.find((x) => x.id === p.album_id);
      const r = a?.result ? resultToScoring(a.result) : null;
      if (!r) continue;
      const acc = accuracyPct(p, r);
      if (acc == null) continue;
      accs.push(acc);
      const real = r.mode === 'total' ? r.total : sumSplit(r);
      const gap = Math.abs(sumSplit(p) - real) / real;
      bestGap = bestGap == null ? gap : Math.min(bestGap, gap);
    }
    return {
      points: data.scores.reduce((x, s) => x + s.points, 0),
      scored: data.scores.length,
      accuracy: accs.length ? accs.reduce((x, v) => x + v, 0) / accs.length : null,
      bestGap,
    };
  })();

  const confirmDelete = () => Alert.alert(
    'Supprimer ton compte ?',
    'Ton profil, tes pronos, tes points et tes ligues seront effacés définitivement. Impossible de revenir en arrière.',
    [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Supprimer', style: 'destructive', onPress: async () => { try { await deleteMyAccount(); } catch (e) { toast(friendlyError(e), 'err'); } } },
    ],
  );

  const since = profile ? new Date(profile.created_at) : null;
  const scoredAlbums = data ? data.albums.filter((a) => data.scores.some((s) => s.album_id === a.id)).reverse() : [];

  return (
    <Screen title="Profil" onRefresh={reload} refreshing={loading && !!data}>
      {error ? <Notice kind="error">{error}</Notice> : null}
      <Card shadow={4} padding={16}>
        <View style={{ gap: 14 }}>
          <Row gap={12}>
            <Avatar pseudo={profile?.pseudo ?? '?'} me size={60} />
            <View style={{ flex: 1 }}>
              <T v="h2">{profile?.pseudo ?? '…'}</T>
              <T v="small">{since ? `Joue depuis ${MONTHS[since.getMonth()]} ${since.getFullYear()}` : ''}{profile?.is_moderator ? ' · modérateur' : ''}</T>
            </View>
          </Row>
          {!stats ? <Loading /> : (
            <Row gap={8}>
              <Card shadow={0} bg={c.bg} padding={10} style={{ flex: 1 }}>
                <Num size={22}>{fmtInt(stats.points)}</Num>
                <T v="small" style={{ fontSize: 11 }}>points · {stats.scored} album{stats.scored > 1 ? 's' : ''}</T>
              </Card>
              <Card shadow={0} bg={c.bg} padding={10} style={{ flex: 1 }}>
                <Num size={22}>{stats.accuracy == null ? '—' : fmtPct(stats.accuracy / 100, { digits: 0 })}</Num>
                <T v="small" style={{ fontSize: 11 }}>précision moy.</T>
              </Card>
              <Card shadow={0} bg={c.bg} padding={10} style={{ flex: 1 }}>
                <Num size={22}>{stats.bestGap == null ? '—' : fmtPct(stats.bestGap)}</Num>
                <T v="small" style={{ fontSize: 11 }}>meilleur écart</T>
              </Card>
            </Row>
          )}
          <T v="small">Précision = 100 % moins l'écart entre ton total et le total réel.</T>
        </View>
      </Card>

      {profile?.is_moderator && (
        <Button kind="sun" label="Espace modérateur" onPress={() => router.push('/moderation')} />
      )}

      {scoredAlbums.length > 0 && data && (
        <>
          <SectionTitle>Historique des points</SectionTitle>
          <View style={{ gap: 10 }}>
            {scoredAlbums.map((a) => (
              <AlbumRow key={a.id} album={a} pred={data.preds.find((p) => p.album_id === a.id)} score={data.scores.find((s) => s.album_id === a.id)} />
            ))}
          </View>
        </>
      )}

      <SectionTitle>Compte</SectionTitle>
      <Button kind="secondary" label="Se déconnecter" onPress={() => supabase.auth.signOut()} />
      <Button kind="tertiary" label="Supprimer mon compte" onPress={confirmDelete} />
      <T v="small" style={{ textAlign: 'center' }}>
        Face B · jeu gratuit entre amis, sans mise. Chiffres : SNEP. Artistes et pochettes de démo fictifs.
      </T>
    </Screen>
  );
}
