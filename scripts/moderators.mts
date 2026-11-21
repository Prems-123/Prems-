/**
 * Donne le rôle modérateur aux comptes listés dans MODERATOR_EMAIL (séparés par
 * des virgules) et les ajoute à la ligue de démo si elle existe.
 * Ne touche à aucune autre donnée : `npm run moderators`
 * Le compte doit déjà exister (inscription dans l'app).
 */
import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
const emails = (process.env.MODERATOR_EMAIL ?? '').split(',').map((e: string) => e.trim().toLowerCase()).filter(Boolean);
if (!url || !secret || !emails.length) {
  console.error('Il manque EXPO_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY ou MODERATOR_EMAIL dans .env.local');
  process.exit(1);
}
const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

const { data, error } = await db.auth.admin.listUsers({ perPage: 1000 });
if (error) throw error;
const { data: demo } = await db.from('leagues').select('id').eq('code', 'FACEB-DEMO').maybeSingle();

for (const email of emails) {
  const user = data.users.find((u) => u.email?.toLowerCase() === email);
  if (!user) {
    console.log(`! ${email} : pas encore de compte. Inscription dans l'app, puis relance npm run moderators`);
    continue;
  }
  const { error: e1 } = await db.from('profiles').update({ is_moderator: true }).eq('id', user.id);
  if (e1) throw e1;
  if (demo) {
    const { error: e2 } = await db.from('league_members').upsert({ league_id: demo.id, user_id: user.id });
    if (e2) throw e2;
  }
  console.log(`✓ ${email} est modérateur${demo ? ' et membre de la ligue FACEB-DEMO' : ''}`);
}
