import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { GoogleButton } from '../components/GoogleButton';
import { Screen } from '../components/Screen';
import { Button, Card, Field, Notice, T } from '../components/ui';
import { PSEUDO_HELP, PSEUDO_RE } from '../lib/pseudo';
import { initialAuthError } from '../lib/startup';
import { supabase } from '../lib/supabase';
import { useTheme } from '../theme/tokens';

export default function Connexion() {
  const { c } = useTheme();
  const [mode, setMode] = useState<'in' | 'up'>('in');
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
    const { data, error: err } =
      mode === 'in'
        ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
        : await supabase.auth.signUp({ email: email.trim(), password, options: { data: { pseudo }, emailRedirectTo: Platform.OS === 'web' ? window.location.origin : undefined } });
    setBusy(false);
    if (err) {
      setError(err.message.includes('Invalid login') ? 'E-mail ou mot de passe incorrect.' : err.message);
      return;
    }
    if (mode === 'up' && !data.session) setInfo('Compte créé. Confirme ton adresse via le lien reçu par e-mail, puis connecte-toi.');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen narrow>
        <View style={{ gap: 10, marginTop: 24 }}>
          <View style={{ alignSelf: 'flex-start', backgroundColor: c.sun, borderWidth: 2, borderColor: '#1B1A2E', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4, transform: [{ rotate: '-3deg' }] }}>
            <T v="label" color="#1B1A2E" style={{ fontSize: 12 }}>Pronos entre potes</T>
          </View>
          <T v="display" style={{ fontSize: 64, lineHeight: 64 }}>Face B</T>
          <T>Devine les ventes de la 1re semaine des albums. Le SNEP tranche le vendredi. Pas de débat.</T>
        </View>
        <Card shadow={4} padding={18}>
          <View style={{ gap: 14 }}>
            <T v="h2">{mode === 'in' ? 'Connexion' : 'Créer un compte'}</T>
            <GoogleButton onError={setError} />
            {mode === 'up' && (
              <Field label="Pseudo" value={pseudo} onChangeText={setPseudo} autoCapitalize="none" autoCorrect={false} placeholder="mehdi_k" hint="Visible par les membres de tes ligues." />
            )}
            <Field label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" textContentType="emailAddress" />
            <Field label="Mot de passe" value={password} onChangeText={setPassword} secureTextEntry onSubmitEditing={submit} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} textContentType={mode === 'in' ? 'password' : 'newPassword'} hint={mode === 'up' ? '8 caractères minimum.' : undefined} />
            {error ? <Notice kind="error">{error}</Notice> : null}
            {info ? <Notice kind="success">{info}</Notice> : null}
            <Button label={mode === 'in' ? 'Se connecter' : 'Créer mon compte'} onPress={submit} loading={busy} disabled={!email || password.length < (mode === 'up' ? 8 : 1)} />
            <Button kind="tertiary" label={mode === 'in' ? "Pas encore de compte ? Inscris-toi" : "J'ai déjà un compte"} onPress={() => { setMode(mode === 'in' ? 'up' : 'in'); setError(null); }} />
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
