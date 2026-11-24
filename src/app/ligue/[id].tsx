import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Icon } from '../../components/icons';
import { Leaderboard } from '../../components/Leaderboard';
import { Screen, useToast } from '../../components/Screen';
import { Button, Card, Loading, Notice, Row, SectionTitle, T } from '../../components/ui';
import { friendlyError, getLeague, leaderboard, leaveLeague } from '../../lib/api';
import { useUserId } from '../../lib/auth';
import { confirm, shareText } from '../../lib/dialogs';
import { useLoad } from '../../lib/hooks';
import { font } from '../../theme/tokens';

export default function LigueScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const uid = useUserId();
  const toast = useToast();
  const { data, error, loading, reload } = useLoad(async () => {
    const [league, rows] = await Promise.all([getLeague(id), leaderboard(id)]);
    return { league, rows };
  }, [id]);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  if (!data) return <Screen back title="Ligue">{error ? <Notice kind="error">{error}</Notice> : <Loading />}</Screen>;
  const { league, rows } = data;
  const me = rows.find((r) => r.user_id === uid);
  const link = Linking.createURL(`rejoindre/${league.code}`);

  const toggle = (u: string) => setSelected((s) => {
    const n = new Set(s);
    if (n.has(u)) n.delete(u); else n.add(u);
    return n;
  });

  const leave = () => confirm('Quitter la ligue ?', `Tu ne verras plus le classement de « ${league.name} ». Tes points restent à toi.`, 'Quitter', async () => {
    try { await leaveLeague(league.id, uid); router.replace('/ligues'); } catch (e) { toast(friendlyError(e), 'err'); }
  }, true);

  return (
    <Screen back kicker={`${rows.length} membre${rows.length > 1 ? 's' : ''}${me ? ` · tu es ${me.rank}${me.rank === 1 ? "er" : "e"}` : ''}`} title={league.name} onRefresh={reload} refreshing={loading}>
      <SectionTitle right={<T v="small">touche des joueurs pour comparer</T>}>Classement général</SectionTitle>
      <Leaderboard rows={rows} meId={uid} selected={selected} onToggle={toggle} />
      {selected.size > 0 && (
        <Button
          label={`Comparer avec ${selected.size} joueur${selected.size > 1 ? 's' : ''}`}
          onPress={() => router.push(`/comparer?ids=${[uid, ...selected].join(',')}`)}
        />
      )}

      <Card shadow={4} bg="#FFD84D" padding={18} style={{ marginTop: 8 }}>
        <View style={{ gap: 12 }}>
          <T v="h2" color="#1B1A2E">Ramène tes potes, qu'on voie qui a vraiment l'oreille.</T>
          <Row gap={8}>
            <View style={{ flex: 1, height: 48, borderWidth: 2, borderStyle: 'dashed', borderColor: '#1B1A2E', borderRadius: 12, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}>
              <T style={{ fontFamily: font.bodyHeavy, fontSize: 18, letterSpacing: 2, color: '#1B1A2E' }}>{league.code}</T>
            </View>
            <Button small kind="secondary" label="Copier" onPress={async () => { await Clipboard.setStringAsync(league.code); toast('Code copié.'); }} />
          </Row>
          <Button
            kind="dark"
            label="Partager le lien"
            icon={<Icon name="partager" size={18} color="#FFFDF7" stroke={2.4} />}
            onPress={async () => {
              const r = await shareText(`Rejoins ma ligue « ${league.name} » sur Face B : ${link}`);
              if (r === 'copied') toast("Lien d'invitation copié.");
            }}
          />
        </View>
      </Card>

      <Button kind="danger" label="Quitter la ligue" onPress={leave} style={{ marginTop: 8 }} />
    </Screen>
  );
}
