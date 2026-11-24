// Ce que contient l'URL au chargement du site, lu AVANT que Supabase ou le
// routeur ne la modifient : invitation en attente et erreur de connexion Google.
import { Platform } from 'react-native';

const KEY = 'faceb.invitation';
const isWeb = Platform.OS === 'web' && typeof window !== 'undefined';

function store(value: string | null) {
  try {
    if (value) window.localStorage.setItem(KEY, value);
    else window.localStorage.removeItem(KEY);
  } catch {
    // stockage bloqué : l'invitation devra être rouverte après connexion
  }
}

let oauthError: string | null = null;
if (isWeb) {
  const m = window.location.pathname.match(/^\/rejoindre\/([^/]+)\/?$/);
  if (m) {
    try { store(decodeURIComponent(m[1])); } catch { /* code illisible : ignoré */ }
  }
  const params = new URLSearchParams(`${window.location.search.slice(1)}&${window.location.hash.slice(1)}`);
  if (params.get('error')) {
    oauthError = params.get('error') === 'access_denied' ? 'Connexion Google annulée.' : "La connexion Google n'a pas abouti. Réessaie.";
  }
}

/** Erreur renvoyée par Google/Supabase dans l'URL de retour. */
export const initialAuthError = oauthError;

/** Code d'invitation ouvert avant connexion (conservé pendant l'aller-retour Google). */
export function peekInvite(): string | null {
  if (!isWeb) return null;
  try { return window.localStorage.getItem(KEY); } catch { return null; }
}
export function clearInvite() {
  if (isWeb) store(null);
}
