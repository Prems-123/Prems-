import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Icon } from '../../components/icons';
import { Screen, useToast } from '../../components/Screen';
import { Button, Card, Field, Loading, Notice, Row, SectionTitle, T } from '../../components/ui';
import { createLeague, friendlyError, joinLeague, myLeagues } from '../../lib/api';
import { useUserId } from '../../lib/auth';
import { useLoad } from '../../lib/hooks';
import { font, useTheme } from '../../theme/tokens';

const LEAGUE_COLORS = ['#FF6B4A', '#FFD84D', '#B8F2D0', '#E6E0FF', '#FFE3DB'];

export default function Ligues() {
  const { c } = useTheme();
  const uid = useUserId();
  const toast = useToast();
  const { data, error, loading, reload } = useLoad(() => myLeagues(uid), [uid]);
  const [mode, setMode] = useState<'none' | 'create' | 'join'>('none');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const create = async () => {
    setBusy(true);
    setFormError(null);
    try {
      const l = await createLeague(name.trim());
      toast(`Ligue créée. Code : ${l.code}`);
      setMode('none');
      setName('');
      router.push(`/ligue/${l.id}`);
    } catch (e) {
      setFormError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  const join = async () => {
    setBusy(true);
    setFormError(null);
    try {
      const id = await joinLeague(code);
      toast('Bienvenue dans la ligue !');
      setMode('none');
      setCode('');
      router.push(`/ligue/${id}`);
    } catch (e) {
      setFormError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  const forms = (
    <>
      {mode === 'create' && (
        <Card shadow={4}>
          <View style={{ gap: 12 }}>
            <Field label="Nom de la ligue" value={name} onChangeText={setName} placeholder="Les Daronnes du Rap" maxLength={40} autoFocus />
            {formError ? <Notice kind="error">{formError}</Notice> : null}
            <Button label="Créer la ligue" onPress={create} loading={busy} disabled={name.trim().length < 2} />
            <Button kind="tertiary" label="Annuler" onPress={() => setMode('none')} />
          </View>
        </Card>
      )}
      {mode === 'join' && (
        <Card shadow={4}>
          <View style={{ gap: 12 }}>
            <Field label="Code d'invitation" value={code} onChangeText={(t) => setCode(t.toUpperCase())} placeholder="FACEB-7Q2K" autoCapitalize="characters" autoCorrect={false} autoFocus error={formError} />
            <Button label="Rejoindre" onPress={join} loading={busy} disabled={code.trim().length < 6} />
            <Button kind="tertiary" label="Annuler" onPress={() => setMode('none')} />
          </View>
        </Card>
      )}
    </>
  );

  return (
    <Screen title="Ligues" onRefresh={reload} refreshing={loading && !!data}>
      {error ? <Notice kind="error">{error}</Notice> : null}
      {!data && loading ? <Loading /> : null}

      {data && data.length === 0 && mode === 'none' && (
        <Card padding={24}>
          <View style={{ alignItems: 'center', gap: 12 }}>
            <View style={{ width: 96, height: 96, borderRadius: 48, borderWidth: 2, borderStyle: 'dashed', borderColor: c.text3, backgroundColor: c.sand, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="ligues" size={40} color={c.text3} stroke={1.8} />
            </View>
            <T v="h2">Pas encore de ligue</T>
            <T style={{ textAlign: 'center' }}>Pronostiquer seul, c'est bien. Gagner contre tes potes, c'est mieux.</T>
            <Button label="Créer une ligue" onPress={() => setMode('create')} />
            <Button kind="tertiary" label="J'ai un code" onPress={() => setMode('join')} />
          </View>
        </Card>
      )}

      {forms}

      {data && data.length > 0 && (
        <>
          <View style={{ gap: 14 }}>
            {data.map((l, i) => (
              <Pressable key={l.id} onPress={() => router.push(`/ligue/${l.id}`)} accessibilityRole="button">
                <Card shadow={4} padding={16}>
                  <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <View style={{ flex: 1 }}>
                      <T v="h2">{l.name}</T>
                      <T v="small" style={{ marginTop: 4 }}>{l.member_count} membre{l.member_count > 1 ? 's' : ''} · code {l.code}</T>
                    </View>
                    <View style={{ width: 44, height: 44, borderRadius: 12, borderWidth: 2, borderColor: '#1B1A2E', backgroundColor: LEAGUE_COLORS[i % LEAGUE_COLORS.length], alignItems: 'center', justifyContent: 'center' }}>
                      <T style={{ fontFamily: font.display, fontSize: 15, color: '#1B1A2E' }}>
                        {l.name.split(/\s+/).filter((w) => w.length > 2).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || l.name.slice(0, 2).toUpperCase()}
                      </T>
                    </View>
                  </Row>
                </Card>
              </Pressable>
            ))}
          </View>
          {mode === 'none' && (
            <>
              <SectionTitle>Plus de ligues</SectionTitle>
              <Row gap={10}>
                <Button style={{ flex: 1 }} kind="secondary" label="Créer" onPress={() => setMode('create')} />
                <Button style={{ flex: 1 }} kind="secondary" label="Rejoindre" onPress={() => setMode('join')} />
              </Row>
            </>
          )}
        </>
      )}
    </Screen>
  );
}
