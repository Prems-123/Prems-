import { router } from 'expo-router';
import { useState } from 'react';
import { Switch, View } from 'react-native';
import { AlbumRow } from '../../components/album';
import { Screen, useToast } from '../../components/Screen';
import { Avatar, Button, Card, Grid, Loading, Notice, Num, Row, SectionTitle, T } from '../../components/ui';
import { deleteMyAccount, friendlyError, listAlbums, myPredictions, resultToScoring, scoresFor, setNotify, type NotifyKey } from '../../lib/api';
import { useAuth, useUserId } from '../../lib/auth';
import { fmtInt, fmtPct } from '../../lib/format';
import { confirm } from '../../lib/dialogs';
import { useLoad } from '../../lib/hooks';
import { accuracyPct, sumSplit } from '../../lib/scoring';
import { supabase } from '../../lib/supabase';
import { useTheme } from '../../theme/tokens';

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

export default function Profil() {
  const { c } = useTheme();
  const uid = useUserId();
  const { profile, refreshProfile } = useAuth();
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

  const confirmDelete = () => confirm(
    'Supprimer ton compte ?',
    'Ton profil, tes pronos, tes points et tes ligues seront effacés définitivement. Impossible de revenir en arrière.',
    'Supprimer',
    async () => { try { await deleteMyAccount(); } catch (e) { toast(friendlyError(e), 'err'); } },
    true,
  );

  const since = profile ? new Date(profile.created_at) : null;
  const scoredAlbums = data ? data.albums.filter((a) => data.scores.some((s) => s.album_id === a.id)).reverse() : [];

  return (
    <Screen title="Profil" onRefresh={reload} refreshing={loading && !!data}>
      {error ? <Notice kind="error">{error}</Notice> : null}
      <Card padding={16}>
        <View style={{ gap: 16 }}>
          <Row gap={12}>
            <Avatar pseudo={profile?.pseudo ?? '?'} me size={56} />
            <View style={{ flex: 1 }}>
              <T v="h2" style={{ fontSize: 30, lineHeight: 34 }}>{profile?.pseudo ?? '…'}</T>
              <T v="small">{since ? `Joue depuis ${MONTHS[since.getMonth()]} ${since.getFullYear()}` : ''}{profile?.is_moderator ? ' · modérateur' : ''}</T>
            </View>
          </Row>
          {!stats ? <Loading /> : (
            <Row gap={0} style={{ borderTopWidth: 1, borderColor: c.line, paddingTop: 12, alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}>
                <Num size={30}>{fmtInt(stats.points)}</Num>
                <T v="small" style={{ fontSize: 11 }}>points · {stats.scored} album{stats.scored > 1 ? 's' : ''}</T>
              </View>
              <View style={{ flex: 1 }}>
                <Num size={30}>{stats.accuracy == null ? '—' : fmtPct(stats.accuracy / 100, { digits: 0 })}</Num>
                <T v="small" style={{ fontSize: 11 }}>précision moy.</T>
              </View>
              <View style={{ flex: 1 }}>
                <Num size={30}>{stats.bestGap == null ? '—' : fmtPct(stats.bestGap)}</Num>
                <T v="small" style={{ fontSize: 11 }}>meilleur écart</T>
              </View>
            </Row>
          )}
          <T v="small">Précision = 100 % moins l'écart entre ton total et le total réel.</T>
        </View>
      </Card>

      {profile?.is_moderator && (
        <Button kind="secondary" label="Espace modérateur" onPress={() => router.push('/moderation')} />
      )}

      {scoredAlbums.length > 0 && data && (
        <>
          <SectionTitle>Historique des points</SectionTitle>
          <Grid gap={12}>
            {scoredAlbums.map((a) => (
              <AlbumRow key={a.id} album={a} pred={data.preds.find((p) => p.album_id === a.id)} score={data.scores.find((s) => s.album_id === a.id)} />
            ))}
          </Grid>
        </>
      )}

      <SectionTitle>Notifications</SectionTitle>
      <Card padding={16}>
        <View style={{ gap: 16 }}>
          <NotifySwitch
            field="notify_results"
            label="E-mails de résultats"
            help="Préviens-moi quand les chiffres d'un album que j'ai pronostiqué sont publiés, avec mes points."
          />
          <View style={{ borderTopWidth: 1, borderColor: c.line }} />
          <NotifySwitch
            field="notify_league"
            label="E-mails de mes ligues"
            help="Préviens-moi quand un membre de mes ligues fait son prono sur un album que je n'ai pas encore pronostiqué."
          />
        </View>
      </Card>

      <SectionTitle>Compte</SectionTitle>
      <Button kind="secondary" label="Se déconnecter" onPress={() => supabase.auth.signOut()} />
      <Button kind="tertiary" label="Supprimer mon compte" onPress={confirmDelete} />
      <T v="small" style={{ textAlign: 'center' }}>
        Prems · jeu gratuit entre amis, sans mise. Chiffres : SNEP.
      </T>
    </Screen>
  );
}

/** Interrupteur d'une préférence e-mail : valeur du profil, ou celle que le joueur vient de choisir. */
function NotifySwitch({ field, label, help }: { field: NotifyKey; label: string; help: string }) {
  const { c } = useTheme();
  const { profile, refreshProfile } = useAuth();
  const toast = useToast();
  const [override, setOverride] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);
  const value = override ?? profile?.[field] ?? true;
  return (
    <Row gap={12}>
      <View style={{ flex: 1, gap: 4 }}>
        <T v="label">{label}</T>
        <T v="small">{help}</T>
      </View>
      <Switch
        value={value}
        disabled={saving || !profile}
        onValueChange={async (v) => {
          setOverride(v);
          setSaving(true);
          try { await setNotify(profile!.id, field, v); await refreshProfile(); }
          catch (e) { setOverride(!v); toast(friendlyError(e), 'err'); }
          finally { setSaving(false); }
        }}
        trackColor={{ true: c.primary }}
      />
    </Row>
  );
}
