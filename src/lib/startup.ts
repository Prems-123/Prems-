// Ce que contient l'URL au chargement du site, lu AVANT que Supabase ou le
// routeur ne la modifient : invitation en attente, retour d'un lien « mot de
// passe oublié » et erreur de connexion (Google ou lien e-mail).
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

/** Chemin du lien envoyé par e-mail pour choisir un nouveau mot de passe. */
export const RECOVERY_PATH = '/nouveau-mot-de-passe';

let oauthError: string | null = null;
let recovery = false;
let token: string | null = null;
if (isWeb) {
  recovery = window.location.pathname.replace(/\/+$/, '') === RECOVERY_PATH;
  const m = window.location.pathname.match(/^\/rejoindre\/([^/]+)\/?$/);
  if (m) {
    try { store(decodeURIComponent(m[1])); } catch { /* code illisible : ignoré */ }
  }
  const params = new URLSearchParams(`${window.location.search.slice(1)}&${window.location.hash.slice(1)}`);
  // Lien du modèle d'e-mail Supabase avec token_hash : marche aussi sur un autre appareil.
  if (params.get('type') === 'recovery') token = params.get('token_hash');
  if (token) recovery = true;
  if (params.get('error_code') === 'otp_expired') {
    oauthError = 'Ce lien a expiré ou a déjà servi. Redemande un lien avec « Mot de passe oublié ? ».';
  } else if (params.get('error')) {
    oauthError = recovery
      ? 'Ce lien a expiré ou a déjà servi. Redemande un lien avec « Mot de passe oublié ? ».'
      : params.get('error') === 'access_denied' ? 'Connexion Google annulée.' : "La connexion Google n'a pas abouti. Réessaie.";
  }
}

/** Le site a été ouvert depuis un lien « mot de passe oublié ». */
export const openedFromRecoveryLink = recovery;

/** Jeton du lien « mot de passe oublié », vérifié seulement à l'enregistrement. */
export const recoveryToken = token;

/** Retire le jeton de la barre d'adresse et de l'historique. */
export function cleanRecoveryUrl() {
  if (isWeb && window.location.search) window.history.replaceState(window.history.state, '', RECOVERY_PATH);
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
