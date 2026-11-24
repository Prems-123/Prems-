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
