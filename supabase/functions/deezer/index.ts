// Relais vers l'API publique Deezer, réservé aux modérateurs.
// Deezer ne renvoie pas d'en-tête CORS : le navigateur ne peut pas l'appeler
// directement, d'où cette fonction. Elle ne relaie que deux lectures :
//   { action: 'search', q }  → albums correspondant à la recherche
//   { action: 'album', id }  → fiche d'un album (date, pochette, genre)

const DEEZER = 'https://api.deezer.com';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

/** Vérifie, avec le jeton de l'appelant, que c'est bien un modérateur. */
async function isModerator(req: Request): Promise<boolean> {
  const auth = req.headers.get('authorization');
  const apikey = req.headers.get('apikey');
  if (!auth || !apikey) return false;
  const r = await fetch(`${Deno.env.get('SUPABASE_URL')}/rest/v1/rpc/is_moderator`, {
    method: 'POST',
    headers: { authorization: auth, apikey, 'content-type': 'application/json' },
    body: '{}',
  });
  return r.ok && (await r.json()) === true;
}

async function deezer(path: string) {
  const r = await fetch(`${DEEZER}${path}`, { headers: { 'Accept-Language': 'fr' } });
  if (!r.ok) throw new Error(`Deezer ${r.status}`);
  const data = await r.json();
  if (data?.error) throw new Error(data.error.message ?? 'Erreur Deezer');
  return data;
}

type DzArtist = { name: string };
type DzAlbum = {
  id: number; title: string; artist: DzArtist; cover_medium: string; cover_xl: string;
  record_type: string; nb_tracks?: number; release_date?: string; genres?: { data: { name: string }[] };
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'POST attendu' }, 405);
  if (!(await isModerator(req))) return json({ error: 'Réservé aux modérateurs.' }, 403);

  let body: { action?: string; q?: unknown; id?: unknown };
  try { body = await req.json(); } catch { return json({ error: 'Corps JSON invalide' }, 400); }

  try {
    if (body.action === 'search' && typeof body.q === 'string' && body.q.trim().length >= 2) {
      const q = encodeURIComponent(body.q.trim().slice(0, 100));
      const data = await deezer(`/search/album?q=${q}&limit=15`);
      return json((data.data as DzAlbum[]).map((a) => ({
        id: a.id, title: a.title, artist: a.artist.name, cover: a.cover_medium,
        record_type: a.record_type, nb_tracks: a.nb_tracks ?? null,
      })));
    }
    if (body.action === 'album' && Number.isSafeInteger(body.id) && (body.id as number) > 0) {
      const a = (await deezer(`/album/${body.id}`)) as DzAlbum;
      return json({
        id: a.id, title: a.title, artist: a.artist.name, cover_xl: a.cover_xl,
        release_date: a.release_date ?? null, genre: a.genres?.data[0]?.name ?? null,
        record_type: a.record_type, nb_tracks: a.nb_tracks ?? null,
      });
    }
    return json({ error: 'Requête non reconnue' }, 400);
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : String(e) }, 502);
  }
});
