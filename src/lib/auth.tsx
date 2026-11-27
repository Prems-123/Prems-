import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { getProfile, type Profile } from './api';
import { openedFromRecoveryLink } from './startup';
import { clearRecovery, isConfigured, onRecovery, supabase } from './supabase';

type AuthState = {
  ready: boolean;
  session: Session | null;
  profile: Profile | null;
  refreshProfile: () => Promise<void>;
  /** Arrivé par un lien « mot de passe oublié » : il doit choisir un nouveau mot de passe. */
  recovery: boolean;
  /** Supabase a validé le lien : une session de réinitialisation est ouverte. */
  recoveryVerified: boolean;
  endRecovery: () => void;
};

const Ctx = createContext<AuthState>({ ready: false, session: null, profile: null, refreshProfile: async () => {}, recovery: false, recoveryVerified: false, endRecovery: () => {} });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(!isConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [recovery, setRecovery] = useState(openedFromRecoveryLink);
  const [recoveryVerified, setRecoveryVerified] = useState(false);

  const load = useCallback(async (s: Session | null) => {
    setSession(s);
    setProfile(s ? await getProfile(s.user.id).catch(() => null) : null);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!isConfigured) return;
    supabase.auth.getSession().then(({ data }) => load(data.session));
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'SIGNED_OUT') { clearRecovery(); setRecovery(false); setRecoveryVerified(false); }
      // Pas d'appel Supabase directement dans ce callback (risque de blocage) : on diffère.
      setTimeout(() => load(s), 0);
    });
    return () => data.subscription.unsubscribe();
  }, [load]);

  useEffect(() => onRecovery(() => {
    setRecovery(true);
    setRecoveryVerified(true);
  }), []);

  const refreshProfile = useCallback(async () => {
    if (session) setProfile(await getProfile(session.user.id));
  }, [session]);

  const endRecovery = useCallback(() => {
    clearRecovery();
    setRecovery(false);
    setRecoveryVerified(false);
  }, []);

  return <Ctx.Provider value={{ ready, session, profile, refreshProfile, recovery, recoveryVerified, endRecovery }}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);

/** Raccourci : identifiant du joueur connecté (les écrans protégés supposent qu'il existe). */
export function useUserId(): string {
  const { session } = useAuth();
  return session?.user.id ?? '';
}
