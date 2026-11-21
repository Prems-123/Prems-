import { Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold } from '@expo-google-fonts/manrope';
import { Unbounded_500Medium, Unbounded_700Bold, Unbounded_900Black } from '@expo-google-fonts/unbounded';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ToastProvider } from '../components/Screen';
import { Notice, T } from '../components/ui';
import { AuthProvider, useAuth } from '../lib/auth';
import { isConfigured } from '../lib/supabase';
import { useTheme } from '../theme/tokens';

SplashScreen.preventAutoHideAsync();

function Navigator() {
  const { ready, session } = useAuth();
  const { c, isDark } = useTheme();
  const [fontsLoaded, fontError] = useFonts({
    Unbounded_500Medium, Unbounded_700Bold, Unbounded_900Black,
    Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold,
  });
  const loaded = (fontsLoaded || !!fontError) && ready;

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync();
  }, [loaded]);
  if (!loaded) return null;

  if (!isConfigured) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, padding: 24, justifyContent: 'center', gap: 16 }}>
        <T v="display">Face B</T>
        <Notice kind="warning">
          Supabase n'est pas configuré. Copie .env.example en .env.local, renseigne l'URL et la clé publishable
          de ton projet, puis relance « npx expo start --clear ».
        </Notice>
      </View>
    );
  }

  const signedIn = !!session;
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="album/[id]" />
          <Stack.Screen name="ligue/[id]" />
          <Stack.Screen name="comparer" />
          <Stack.Screen name="rejoindre/[code]" />
          <Stack.Screen name="moderation/index" />
          <Stack.Screen name="moderation/album" />
          <Stack.Screen name="moderation/resultats/[id]" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="connexion" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ToastProvider>
          <Navigator />
        </ToastProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
