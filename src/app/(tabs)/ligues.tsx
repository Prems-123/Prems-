import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Icon } from '../../components/icons';
import { Screen, useToast } from '../../components/Screen';
import { Button, Card, Field, Grid, Loading, Notice, Row, SectionTitle, T } from '../../components/ui';
import { createLeague, friendlyError, joinLeague, myLeagues } from '../../lib/api';
import { useUserId } from '../../lib/auth';
import { useLoad } from '../../lib/hooks';
import { useTheme } from '../../theme/tokens';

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

  const reset = useCallback(() => {
    setMode('none');
    setName('');
    setCode('');
    setFormError(null);
  }, []);
  // En quittant l'onglet, on revient à l'accueil des ligues.
  useFocusEffect(useCallback(() => reset, [reset]));

  if (mode !== 'none') {
    return (
      <Screen narrow onBack={reset} backLabel="Ligues" title={mode === 'create' ? 'Nouvelle ligue' : 'Rejoindre une ligue'}>
        <Card>
          {mode === 'create' ? (
            <View style={{ gap: 12 }}>
              <Field label="Nom de la ligue" value={name} onChangeText={setName} placeholder="Ma ligue" maxLength={40} autoFocus />
              {formError ? <Notice kind="error">{formError}</Notice> : null}
              <Button label="Créer la ligue" onPress={create} loading={busy} disabled={name.trim().length < 2} />
            </View>
          ) : (
            <View style={{ gap: 12 }}>
              <Field label="Code d'invitation" value={code} onChangeText={(t) => setCode(t.toUpperCase())} placeholder="FACEB-7Q2K" autoCapitalize="characters" autoCorrect={false} autoFocus error={formError} />
              <Button label="Rejoindre" onPress={join} loading={busy} disabled={code.trim().length < 6} />
            </View>
          )}
        </Card>
      </Screen>
    );
  }

  return (
    <Screen title="Ligues" onRefresh={reload} refreshing={loading && !!data}>
      {error ? <Notice kind="error">{error}</Notice> : null}
      {!data && loading ? <Loading /> : null}

      {data && data.length === 0 && (
        <Card outline padding={32}>
          <View style={{ alignItems: 'center', gap: 12 }}>
            <Icon name="ligues" size={32} color={c.text3} stroke={1.2} />
            <T v="h2">Pas encore de ligue</T>
            <T style={{ textAlign: 'center' }}>Pronostiquer seul, c'est bien. Jouer contre tes amis, c'est mieux.</T>
            <Button label="Créer une ligue" onPress={() => setMode('create')} />
            <Button kind="tertiary" label="J'ai un code" onPress={() => setMode('join')} />
          </View>
        </Card>
      )}

      {data && data.length > 0 && (
        <>
          <Grid gap={16}>
            {data.map((l) => (
              <Pressable key={l.id} onPress={() => router.push(`/ligue/${l.id}`)} accessibilityRole="button">
                {({ pressed }) => (
                  <Card padding={16} style={{ opacity: pressed ? 0.8 : 1 }}>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <View style={{ flex: 1 }}>
                        <T v="h2">{l.name}</T>
                        <T v="small" style={{ marginTop: 2 }}>{l.member_count} membre{l.member_count > 1 ? 's' : ''} · code {l.code}</T>
                      </View>
                      <Icon name="suivant" size={18} color={c.text3} />
                    </Row>
                  </Card>
                )}
              </Pressable>
            ))}
          </Grid>
          <SectionTitle>Plus de ligues</SectionTitle>
          <Row gap={12}>
            <Button style={{ flex: 1 }} kind="secondary" label="Créer" onPress={() => setMode('create')} />
            <Button style={{ flex: 1 }} kind="secondary" label="Rejoindre" onPress={() => setMode('join')} />
          </Row>
        </>
      )}
    </Screen>
  );
}
