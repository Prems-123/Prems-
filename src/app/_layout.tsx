import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { useFonts } from 'expo-font';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Sidebar, SubPageProvider } from '../components/nav';
import { ToastProvider } from '../components/Screen';
import { Notice, T } from '../components/ui';
import { AuthProvider, useAuth } from '../lib/auth';
import { useLayout } from '../lib/layout';
import { clearInvite, peekInvite } from '../lib/startup';
import { isConfigured } from '../lib/supabase';
import { useTheme } from '../theme/tokens';

SplashScreen.preventAutoHideAsync();

function Navigator() {
  const { ready, session, profile, recovery } = useAuth();
  const { wide } = useLayout();
  const { c, isDark } = useTheme();
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
  });
  const loaded = (fontsLoaded || !!fontError) && ready;

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);

  const signedIn = !!session;
  // Toujours l'écran dédié : il gère aussi le lien expiré ou ouvert sur un autre appareil.
  const resetting = recovery;
  const needsPseudo = signedIn && !resetting && profile?.pseudo_set === false;
  const canPlay = signedIn && !resetting && !needsPseudo;

  // Invitation ouverte avant connexion : on la reprend une fois le joueur prêt.
  useEffect(() => {
    if (!loaded || !canPlay) return;
    const code = peekInvite();
    if (!code) return;
    clearInvite();
    const t = setTimeout(() => router.replace(`/rejoindre/${encodeURIComponent(code)}`), 0);
    return () => clearTimeout(t);
  }, [loaded, canPlay]);

  if (!loaded) return null;

  if (!isConfigured) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, padding: 24, justifyContent: 'center', gap: 16 }}>
        <T v="display">Prems</T>
        <Notice kind="warning">
          Supabase n'est pas configuré. Copie .env.example en .env.local, renseigne l'URL et la clé publishable
          de ton projet, puis relance « npx expo start --clear ».
        </Notice>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: c.bg }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {canPlay && wide ? <Sidebar /> : null}
      <View style={{ flex: 1, minWidth: 0 }}>
      <Stack screenOptions={{ headerShown: false, title: 'Prems', contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Protected guard={canPlay}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="album/[id]" />
          <Stack.Screen name="ligue/[id]" />
          <Stack.Screen name="comparer" />
          <Stack.Screen name="regles" />
          <Stack.Screen name="rejoindre/[invitation]" />
          <Stack.Screen name="moderation/index" />
          <Stack.Screen name="moderation/album" />
          <Stack.Screen name="moderation/badges" />
          <Stack.Screen name="moderation/badge" />
          <Stack.Screen name="moderation/resultats/[id]" />
        </Stack.Protected>
        <Stack.Protected guard={resetting}>
          <Stack.Screen name="nouveau-mot-de-passe" />
        </Stack.Protected>
        <Stack.Protected guard={needsPseudo}>
          <Stack.Screen name="pseudo" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn && !resetting}>
          <Stack.Screen name="connexion" />
        </Stack.Protected>
      </Stack>
      </View>
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ToastProvider>
          <SubPageProvider>
            <Navigator />
          </SubPageProvider>
        </ToastProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
