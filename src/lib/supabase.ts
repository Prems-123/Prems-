import './startup'; // lit l'URL avant que Supabase ne la nettoie
import 'expo-sqlite/localStorage/install';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

// Tolère l'adresse « Data API » copiée telle quelle (…supabase.co/rest/v1/) :
// la bibliothèque ajoute elle-même les chemins.
const url = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').trim().replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
const key = (process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '').trim();

/** Faux si .env.local n'est pas rempli : l'app affiche alors un écran d'aide. */
export const isConfigured = Boolean(url && key);

export const supabase = createClient(url || 'http://localhost', key || 'missing', {
  auth: {
    storage: localStorage,
    autoRefreshToken: true,
    persistSession: true,
    // Retour de Google : le site échange le ?code= de l'URL contre une session.
    detectSessionInUrl: Platform.OS === 'web',
    flowType: 'pkce',
  },
});

// Écouté dès la création du client : l'événement peut partir avant le premier rendu React.
let recoverySeen = false;
let recoveryListener: (() => void) | null = null;
supabase.auth.onAuthStateChange((event) => {
  if (event !== 'PASSWORD_RECOVERY') return;
  recoverySeen = true;
  recoveryListener?.();
});
/** Prévient quand Supabase a validé un lien « mot de passe oublié », même avant l'abonnement. */
export function onRecovery(fn: () => void) {
  recoveryListener = fn;
  if (recoverySeen) fn();
  return () => { recoveryListener = null; };
}
export function clearRecovery() {
  recoverySeen = false;
}

/** Envoie l'e-mail « mot de passe oublié ». */
export function requestPasswordReset(email: string, redirectPath: string) {
  return supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: Platform.OS === 'web' ? `${window.location.origin}${redirectPath}` : undefined,
  });
}

/** Google est-il activé dans Supabase (Authentication → Providers) ? */
export async function googleEnabled(): Promise<boolean> {
  if (!isConfigured) return false;
  try {
    const r = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } });
    return r.ok && Boolean((await r.json()).external?.google);
  } catch {
    return false;
  }
}

// Dans un navigateur, supabase-js suit déjà la visibilité de l'onglet.
if (Platform.OS !== 'web') AppState.addEventListener('change', (state) => {
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});
