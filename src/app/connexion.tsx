import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { GoogleButton } from '../components/GoogleButton';
import { Screen } from '../components/Screen';
import { Button, Card, Field, Notice, T } from '../components/ui';
import { PSEUDO_HELP, PSEUDO_RE } from '../lib/pseudo';
import { useAuth } from '../lib/auth';
import { initialAuthError, RECOVERY_PATH } from '../lib/startup';
import { supabase } from '../lib/supabase';
import { useTheme } from '../theme/tokens';

export default function Connexion() {
  const { c } = useTheme();
  const { endRecovery } = useAuth();
  const [mode, setMode] = useState<'in' | 'up' | 'reset'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pseudo, setPseudo] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(initialAuthError);
  const [info, setInfo] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    setInfo(null);
    if (mode === 'up' && !PSEUDO_RE.test(pseudo)) {
      setError(PSEUDO_HELP);
      return;
    }
    setBusy(true);
    if (mode === 'reset') {
      const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: Platform.OS === 'web' ? `${window.location.origin}${RECOVERY_PATH}` : undefined,
      });
      setBusy(false);
      if (err) {
        setError(err.message.toLowerCase().includes('rate limit')
          ? "Trop de demandes d'un coup. Réessaie dans quelques minutes."
          : "L'e-mail n'a pas pu être envoyé. Réessaie dans quelques minutes.");
        return;
      }
      setInfo("Si un compte existe avec cette adresse, tu vas recevoir un e-mail avec un lien pour choisir un nouveau mot de passe. Pense à regarder dans les indésirables. Ouvre le lien sur cet appareil, dans ce navigateur.");
      return;
    }
    const { data, error: err } =
      mode === 'in'
        ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
        : await supabase.auth.signUp({ email: email.trim(), password, options: { data: { pseudo }, emailRedirectTo: Platform.OS === 'web' ? window.location.origin : undefined } });
    setBusy(false);
    if (err) {
      setError(err.message.includes('Invalid login') ? 'E-mail ou mot de passe incorrect.' : err.message);
      return;
    }
    if (mode === 'in') endRecovery();
    if (mode === 'up' && !data.session) setInfo('Compte créé. Confirme ton adresse via le lien reçu par e-mail, puis connecte-toi.');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen narrow>
        <View style={{ gap: 10, marginTop: 24 }}>
          <T v="caption">Pronos entre potes</T>
          <T v="display" style={{ fontSize: 48, lineHeight: 54, letterSpacing: -1.2 }}>Face B</T>
          <T>Devine les ventes de la 1re semaine des albums. Le SNEP tranche le vendredi. Pas de débat.</T>
        </View>
        <Card padding={18}>
          <View style={{ gap: 14 }}>
            <T v="h2">{mode === 'in' ? 'Connexion' : mode === 'up' ? 'Créer un compte' : 'Mot de passe oublié'}</T>
            {mode === 'reset' ? (
              <T v="small">Indique l'e-mail de ton compte : on t'envoie un lien pour choisir un nouveau mot de passe.</T>
            ) : (
              <GoogleButton onError={setError} />
            )}
            {mode === 'up' && (
              <Field label="Pseudo" value={pseudo} onChangeText={setPseudo} autoCapitalize="none" autoCorrect={false} placeholder="mehdi_k" hint="Visible par les membres de tes ligues." />
            )}
            <Field label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
            {mode !== 'reset' && (
              <Field label="Mot de passe" value={password} onChangeText={setPassword} secureTextEntry onSubmitEditing={submit} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} textContentType={mode === 'in' ? 'password' : 'newPassword'} hint={mode === 'up' ? '8 caractères minimum.' : undefined} />
            )}
            {error ? <Notice kind="error">{error}</Notice> : null}
            {info ? <Notice kind="success">{info}</Notice> : null}
            <Button
              label={mode === 'in' ? 'Se connecter' : mode === 'up' ? 'Créer mon compte' : 'Envoyer le lien'}
              onPress={submit} loading={busy}
              disabled={!email || (mode !== 'reset' && password.length < (mode === 'up' ? 8 : 1)) || (mode === 'reset' && !!info)}
            />
            {mode === 'in' && (
              <Button kind="tertiary" label="Mot de passe oublié ?" onPress={() => { setMode('reset'); setError(null); setInfo(null); }} />
            )}
            <Button kind="tertiary" label={mode === 'in' ? "Pas encore de compte ? Inscris-toi" : mode === 'up' ? "J'ai déjà un compte" : 'Retour à la connexion'} onPress={() => { setMode(mode === 'in' ? 'up' : 'in'); setError(null); setInfo(null); }} />
          </View>
        </Card>
        {mode === 'up' && (
          <T v="small">
            On n'utilise que ton e-mail et ton pseudo (et, avec Google, le nom et la photo transmis par ton compte sont conservés sans être affichés), uniquement pour faire tourner le jeu. Tu peux supprimer ton compte à tout moment depuis ton profil. Jeu gratuit, aucune mise.
          </T>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}
