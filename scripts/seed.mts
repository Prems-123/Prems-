/**
 * Données de démo Face B : `npm run seed`
 *
 * Variables lues dans .env.local :
 *   EXPO_PUBLIC_SUPABASE_URL   – URL du projet
 *   SUPABASE_SECRET_KEY        – clé secrète (service role). JAMAIS dans l'app.
 *   DEMO_PASSWORD (option)     – mot de passe commun des joueurs de démo (sinon aléatoire)
 *
 * Artistes, albums et joueurs inventés. Les dates sont calculées à partir
 * d'aujourd'hui, donc la démo reste valable quel que soit le jour où on la lance.
 * Relançable : les albums de démo sont supprimés puis recréés.
 */
import { createClient } from '@supabase/supabase-js';
import { scorePrediction, type ChannelSplit, type Result } from '../src/lib/scoring.ts';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
// Sans DEMO_PASSWORD, mot de passe aléatoire : les joueurs fictifs existent mais on ne peut pas se connecter avec.
const password = process.env.DEMO_PASSWORD || crypto.randomUUID();
if (!url || !secret) {
  console.error('Il manque EXPO_PUBLIC_SUPABASE_URL ou SUPABASE_SECRET_KEY dans .env.local');
  process.exit(1);
}
const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function must(r: { data: any; error: unknown }, what: string): any {
  if (r.error) {
    console.error(`Échec : ${what}`, r.error);
    process.exit(1);
  }
  return r.data;
}

// ─── Dates (heure de Paris) ───────────────────────────────────────────────
const todayParis = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Paris' }));
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const nextFriday = addDays(todayParis, ((5 - todayParis.getDay() + 7) % 7) || 7); // strictement après aujourd'hui
const friday = (weeks: number) => iso(addDays(nextFriday, 7 * weeks));

// ─── Générateur pseudo-aléatoire reproductible ────────────────────────────
let seed = 48;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const around = (v: number, spread: number) => Math.max(0, Math.round(v * (1 + (rand() * 2 - 1) * spread)));

// ─── Joueurs ──────────────────────────────────────────────────────────────
const PLAYERS = ['lea.mrt', 'sam_beats', 'tata.jo', 'mehdi_k', 'ines.b', 'kenzo.vx'];
const SKILL: Record<string, number> = { 'lea.mrt': 0.12, sam_beats: 0.25, 'tata.jo': 0.3, mehdi_k: 0.2, 'ines.b': 0.35, 'kenzo.vx': 0.5 };

const existing = must(await db.auth.admin.listUsers({ perPage: 1000 }), 'liste des comptes').users;
const ids: Record<string, string> = {};
for (const pseudo of PLAYERS) {
  const email = `${pseudo.replace(/[^a-z0-9]/g, '')}@demo.faceb.test`;
  const found = existing.find((u: { id: string; email?: string }) => u.email === email);
  if (found) {
    ids[pseudo] = found.id;
    continue;
  }
  const created = must(
    await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { pseudo } }),
    `création de ${pseudo}`,
  );
  ids[pseudo] = created.user!.id;
}
console.log(`✓ ${PLAYERS.length} joueurs de démo (e-mails en @demo.faceb.test, ${process.env.DEMO_PASSWORD ? 'mot de passe = DEMO_PASSWORD' : 'mot de passe aléatoire'})`);

// ─── Ligue ────────────────────────────────────────────────────────────────
must(await db.from('leagues').delete().eq('code', 'FACEB-DEMO'), 'nettoyage ligue');
const league = must(
  await db.from('leagues').insert({ name: 'Les Daronnes du Rap', code: 'FACEB-DEMO', owner_id: ids['lea.mrt'] }).select().single(),
  'création ligue',
) as { id: string };
must(
  await db.from('league_members').insert(PLAYERS.map((p) => ({ league_id: league.id, user_id: ids[p] }))),
  'membres',
);
console.log('✓ Ligue « Les Daronnes du Rap », code FACEB-DEMO');

// ─── Albums ───────────────────────────────────────────────────────────────
type DemoAlbum = {
  artist: string; title: string; genre: string; color: string;
  week: number | null; cancelled?: boolean; previous?: number;
  real?: ChannelSplit; mode?: Result['mode'] | 'unpublished'; whoPlays?: string[];
};
const ALBUMS: DemoAlbum[] = [
  // Résultats publiés
  { artist: 'Rimo', title: 'Tour de garde', genre: 'Rap', color: '#2F7A5A', week: -3, real: { physical: 5840, download: 212, streaming: 17950 }, mode: 'detail' },
  { artist: 'Mathilde Ory', title: 'Les heures claires', genre: 'Variété', color: '#C9B48A', week: -2, real: { physical: 7120, download: 388, streaming: 5330 }, mode: 'detail' },
  { artist: 'Dems Kaly', title: 'Asphalte', genre: 'Rap', color: '#3F6FA8', week: -2, real: { physical: 2100, download: 95, streaming: 11870 }, mode: 'total' },
  { artist: 'Lino Sarr', title: 'Sous-sol', genre: 'Rap', color: '#6B4FA0', week: -2, real: { physical: 600, download: 40, streaming: 2100 }, mode: 'unpublished' },
  // Sorti, verrouillé, chiffres attendus
  { artist: 'Sacha Vel', title: 'Minuit pile', genre: 'Rap', color: '#B8457A', week: -1, previous: 14300 },
  // Ouverts
  { artist: 'Nora Kessi', title: 'Béton doux', genre: 'Rap', color: '#C96F2B', week: 0, previous: 31200, whoPlays: ['lea.mrt', 'sam_beats', 'tata.jo'] },
  { artist: 'Yzé', title: 'Chambre 12', genre: 'Pop urbaine', color: '#D4506B', week: 0, previous: 42000, whoPlays: ['lea.mrt', 'kenzo.vx'] },
  { artist: 'Kapo Lino', title: 'Zone 4', genre: 'Rap', color: '#4A8F7B', week: 1, whoPlays: ['sam_beats'] },
  // Annoncé sans date, annulé
  { artist: 'Les Hirondelles', title: 'Grand large', genre: 'Variété', color: '#5C7FB8', week: null },
  { artist: 'Lou Brava', title: 'Hors-série', genre: 'Rap', color: '#8C6A3F', week: 2, cancelled: true },
];

must(await db.from('albums').delete().in('title', ALBUMS.map((a) => a.title)).is('created_by', null), 'nettoyage albums');

for (const a of ALBUMS) {
  const past = a.week !== null && a.week < 0;
  // Pour un album passé, on le crée d'abord dans le futur (pronos ouverts), on pose
  // les pronos, puis on recule la date : le verrou serveur n'a aucune exception.
  const album = must(
    await db.from('albums').insert({
      artist: a.artist, title: a.title, genre: a.genre, cover_color: a.color, previous_week1: a.previous ?? null,
      release_date: a.week === null ? null : friday(past ? 10 : a.week), cancelled: false, created_by: null,
    }).select().single(),
    `album ${a.title}`,
  ) as { id: string };

  const players = past ? PLAYERS : a.whoPlays ?? [];
  const baseline: ChannelSplit = a.real ?? { physical: 3000, download: 150, streaming: 12000 };
  const preds: Record<string, ChannelSplit> = {};
  for (const p of players) {
    if (past && rand() < 0.1) continue; // quelques oublis
    const s = SKILL[p];
    preds[p] = { physical: around(baseline.physical, s), download: around(baseline.download, s * 1.5), streaming: around(baseline.streaming, s) };
  }
  if (Object.keys(preds).length) {
    must(await db.from('predictions').insert(Object.entries(preds).map(([p, v]) => ({ user_id: ids[p], album_id: album.id, ...v }))), `pronos ${a.title}`);
  }
  if (a.week !== null && (past || a.cancelled)) {
    must(await db.from('albums').update({ release_date: friday(a.week), cancelled: !!a.cancelled }).eq('id', album.id), `date ${a.title}`);
  }

  if (a.real && a.mode) {
    const total = a.real.physical + a.real.download + a.real.streaming;
    const row =
      a.mode === 'detail' ? { mode: 'detail', ...a.real, total }
      : a.mode === 'total' ? { mode: 'total', total }
      : { mode: 'unpublished' };
    must(await db.from('results').insert({ album_id: album.id, chart_week: null, entered_by: null, ...row }), `résultat ${a.title}`);
    if (a.mode !== 'unpublished') {
      const result: Result = a.mode === 'detail' ? { mode: 'detail', ...a.real } : { mode: 'total', total };
      const scores = Object.entries(preds).map(([p, v]) => {
        const s = scorePrediction(v, result);
        return { user_id: ids[p], album_id: album.id, points: s.points, max_points: s.maxPoints, mode: s.mode, breakdown: s.lines };
      });
      must(await db.from('scores').insert(scores), `points ${a.title}`);
    }
  }
}
console.log(`✓ ${ALBUMS.length} albums (publiés, en attente, ouverts, annoncé, annulé)`);

// Modérateurs : voir scripts/moderators.mts (npm run moderators), lancé à la fin.
console.log('Terminé. Pour les modérateurs : npm run moderators');
