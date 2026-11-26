// Arrivée depuis le lien « mot de passe oublié » reçu par e-mail : le joueur
// est connecté pour l'occasion et choisit un nouveau mot de passe.
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Screen, useToast } from '../components/Screen';
import { Button, Card, Field, Notice, T } from '../components/ui';
import { useAuth } from '../lib/auth';
import { supabase } from '../lib/supabase';

export default function NouveauMotDePasse() {
  const { endRecovery } = useAuth();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mismatch = confirm.length > 0 && confirm !== password;

  const save = async () => {
    if (password.length < 8 || password !== confirm) return;
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (err) {
      setError(err.message.includes('different from the old')
        ? "Choisis un mot de passe différent de l'ancien."
        : "Le mot de passe n'a pas pu être changé. Redemande un lien et réessaie.");
      return;
    }
    endRecovery();
    toast('Mot de passe changé. Bon jeu !');
    router.replace('/');
  };

  return (
    <Screen narrow>
      <View style={{ gap: 8, marginTop: 24 }}>
        <T v="h1">Nouveau mot de passe</T>
        <T>Choisis ton nouveau mot de passe. Tu l'utiliseras pour te connecter à partir de maintenant.</T>
      </View>
      <Card padding={18}>
        <View style={{ gap: 14 }}>
          <Field label="Nouveau mot de passe" value={password} onChangeText={setPassword} secureTextEntry
            autoComplete="new-password" textContentType="newPassword" hint="8 caractères minimum." autoFocus />
          <Field label="Confirme-le" value={confirm} onChangeText={setConfirm} secureTextEntry onSubmitEditing={save}
            autoComplete="new-password" textContentType="newPassword" error={mismatch ? 'Les deux mots de passe sont différents.' : null} />
          {error ? <Notice kind="error">{error}</Notice> : null}
          <Button label="Enregistrer" onPress={save} loading={busy} disabled={password.length < 8 || password !== confirm} />
          <Button kind="tertiary" label="Annuler et me déconnecter" onPress={() => supabase.auth.signOut()} />
        </View>
      </Card>
    </Screen>
  );
}
