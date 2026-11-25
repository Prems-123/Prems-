// « Continuer avec Google » : affiché seulement si le fournisseur est activé dans Supabase.
import { useEffect, useState } from 'react';
import { Platform, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { googleEnabled, supabase } from '../lib/supabase';
import { Button, Row, T } from './ui';
import { useTheme } from '../theme/tokens';

function Logo() {
  return (
    <Svg width={18} height={18} viewBox="0 0 48 48">
      <Path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <Path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <Path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <Path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </Svg>
  );
}

export function GoogleButton({ onError }: { onError: (msg: string) => void }) {
  const { c } = useTheme();
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    let alive = true;
    googleEnabled().then((v) => { if (alive) setEnabled(v); });
    // Retour arrière depuis la page Google : le navigateur restaure la page telle quelle.
    const reset = () => setBusy(false);
    window.addEventListener('pageshow', reset);
    return () => { alive = false; window.removeEventListener('pageshow', reset); };
  }, []);

  if (!enabled) return null;
  const go = async () => {
    setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } });
    if (error) {
      setBusy(false);
      onError("La connexion Google n'a pas abouti. Réessaie.");
    }
  };
  return (
    <View style={{ gap: 14 }}>
      <Button kind="secondary" label="Continuer avec Google" icon={<Logo />} onPress={go} loading={busy} />
      <Row gap={10}>
        <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
        <T v="small">ou par e-mail</T>
        <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
      </Row>
    </View>
  );
}
