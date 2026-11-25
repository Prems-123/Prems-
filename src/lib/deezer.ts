// Import d'albums depuis Deezer, via la fonction Supabase « deezer »
// (Deezer n'autorise pas les appels directs depuis un navigateur).
import { supabase } from './supabase';

export type DeezerHit = {
  id: number; title: string; artist: string; cover: string; record_type: string; nb_tracks: number | null;
};

export type DeezerAlbum = {
  id: number; title: string; artist: string; cover_xl: string;
  release_date: string | null; genre: string | null; record_type: string; nb_tracks: number | null;
};

async function call<T>(body: object): Promise<T> {
  const { data, error } = await supabase.functions.invoke('deezer', { body });
  if (error) {
    // Message renvoyé par la fonction, si disponible.
    const ctx = (error as { context?: Response }).context;
    const detail = ctx && typeof ctx.json === 'function' ? await ctx.json().catch(() => null) : null;
    throw new Error(detail?.error ?? "Deezer est injoignable. La fonction « deezer » est-elle déployée sur Supabase ?");
  }
  return data as T;
}

export const searchDeezer = (q: string) => call<DeezerHit[]>({ action: 'search', q });
export const getDeezerAlbum = (id: number) => call<DeezerAlbum>({ action: 'album', id });

/** « Rap/Hip Hop » → « Rap » : on garde le libellé court utilisé dans l'app. */
export function shortGenre(g: string | null): string | null {
  if (!g) return null;
  if (/rap|hip.?hop/i.test(g)) return 'Rap';
  if (/r&b|rnb|soul/i.test(g)) return 'R&B';
  return g.split('/')[0].trim();
}
