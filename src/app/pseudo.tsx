// Choix du pseudo : première connexion Google, ou pseudo déjà pris à l'inscription.
import { useState } from 'react';
import { View } from 'react-native';
import { Screen } from '../components/Screen';
import { Button, Card, Field, T } from '../components/ui';
import { choosePseudo, friendlyError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { PSEUDO_HELP, PSEUDO_RE } from '../lib/pseudo';
import { supabase } from '../lib/supabase';

export default function Pseudo() {
  const { session, refreshProfile } = useAuth();
  const [pseudo, setPseudo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!session) return;
    if (!PSEUDO_RE.test(pseudo)) { setError(PSEUDO_HELP); return; }
    setBusy(true);
    setError(null);
    try {
      await choosePseudo(session.user.id, pseudo);
      await refreshProfile();
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen narrow>
      <View style={{ gap: 8, marginTop: 24 }}>
        <T v="h1">Choisis ton pseudo</T>
        <T>C'est le nom que verront les membres de tes ligues.</T>
      </View>
      <Card padding={18}>
        <View style={{ gap: 14 }}>
          <Field label="Pseudo" value={pseudo} onChangeText={setPseudo} onSubmitEditing={save} autoCapitalize="none" autoCorrect={false} maxLength={20} placeholder="mehdi_k" error={error} hint={PSEUDO_HELP} autoFocus />
          <Button label="C'est parti" onPress={save} loading={busy} disabled={!pseudo} />
          <Button kind="tertiary" label="Se déconnecter" onPress={() => supabase.auth.signOut()} />
        </View>
      </Card>
    </Screen>
  );
}
