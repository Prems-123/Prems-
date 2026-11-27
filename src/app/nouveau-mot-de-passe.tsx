// Arrivée depuis le lien « mot de passe oublié » reçu par e-mail.
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Screen, useToast } from '../components/Screen';
import { Button, Card, Field, Notice, T } from '../components/ui';
import { useAuth } from '../lib/auth';
import { authMessage, LINK_EXPIRED } from '../lib/authErrors';
import { cleanRecoveryUrl, initialAuthError, RECOVERY_PATH, recoveryToken } from '../lib/startup';
import { requestPasswordReset, supabase } from '../lib/supabase';

export default function NouveauMotDePasse() {
  const { session, recoveryVerified, endRecovery } = useAuth();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rejected, setRejected] = useState(false);
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  // Une session ouverte ne suffit pas : sans lien valide, on changerait le mot de
  // passe d'un autre compte resté connecté dans ce navigateur.
  const usable = recoveryVerified || (!!recoveryToken && !rejected);
  const mismatch = confirm.length > 0 && confirm !== password;
  const valid = password.length >= 8 && password === confirm;

  // Différé : au démarrage, le routeur réécrit lui-même l'adresse d'origine.
  useEffect(() => {
    const t = setTimeout(cleanRecoveryUrl, 300);
    return () => clearTimeout(t);
  }, []);

  const save = async () => {
    if (busy || !valid) return;
    setBusy(true);
    setError(null);
    try {
      // Le lien n'est consommé qu'ici : un aperçu automatique de l'e-mail ne l'use pas.
      if (!recoveryVerified) {
        const { error: err } = await supabase.auth.verifyOtp({ token_hash: recoveryToken!, type: 'recovery' });
        if (err) {
          if (err.status === 429 || err.name === 'AuthRetryableFetchError') setError(authMessage(err));
          else setRejected(true);
          return;
        }
      }
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) { setError(authMessage(err)); return; }
      // Déconnecte les autres appareils, sans bloquer si l'appel échoue.
      await supabase.auth.signOut({ scope: 'others' }).catch(() => {});
      endRecovery();
      toast('Mot de passe changé. Bon jeu !');
      router.replace('/');
    } catch {
      setError('Une erreur est survenue. Réessaie.');
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    // Le lien a ouvert une session : annuler ne doit pas laisser connecté.
    if (recoveryVerified) await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    endRecovery();
  };

  const resend = async () => {
    if (busy || !email.trim()) return;
    setBusy(true);
    setError(null);
    const { error: err } = await requestPasswordReset(email, RECOVERY_PATH);
    setBusy(false);
    if (err) setError(authMessage(err));
    else setSent(true);
  };

  if (!usable) {
    return (
      <Screen narrow>
        <View style={{ gap: 8, marginTop: 24 }}>
          <T v="h1">Lien inutilisable</T>
          <T>{rejected ? LINK_EXPIRED : initialAuthError ?? LINK_EXPIRED}</T>
        </View>
        <Card padding={18}>
          <View style={{ gap: 14 }}>
            <Field label="E-mail" value={email} onChangeText={(v) => { setEmail(v); setSent(false); }} onSubmitEditing={resend}
              autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
            {error ? <Notice kind="error">{error}</Notice> : null}
            {sent ? <Notice kind="success">Si un compte existe avec cette adresse, un nouveau lien vient de partir. Pense à regarder dans les indésirables.</Notice> : null}
            <Button label="Recevoir un nouveau lien" onPress={resend} loading={busy} disabled={!email.trim() || sent} />
            <Button kind="tertiary" label={session ? 'Retour au jeu' : 'Retour à la connexion'} onPress={endRecovery} />
          </View>
        </Card>
      </Screen>
    );
  }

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
          <Button label="Enregistrer" onPress={save} loading={busy} disabled={!valid} />
          <Button kind="tertiary" label="Annuler" onPress={cancel} disabled={busy} />
        </View>
      </Card>
    </Screen>
  );
}
