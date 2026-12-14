-- Badges : trophées débloqués selon les pronos de chaque joueur.
-- Chaque badge = un nom, une description, un emoji et une RÈGLE choisie dans une
-- liste fermée (rule.type), avec ses réglages chiffrés. Les règles sont évaluées
-- par l'app (src/lib/badges.ts) à partir des pronos, résultats et ligues du joueur.
-- Les modérateurs créent, modifient et désactivent les badges depuis l'app.

create table public.badges (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 60),
  description text not null check (length(description) between 1 and 200),
  emoji text not null check (length(emoji) between 1 and 16),
  rule jsonb not null check (jsonb_typeof(rule) = 'object' and rule ? 'type'),
  shame boolean not null default false, -- badge « de la honte » (affiché en rouge)
  active boolean not null default true,  -- désactivé = invisible pour les joueurs
  position integer not null default 100,
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.badges enable row level security;
grant select on public.badges to authenticated;
grant insert, update, delete on public.badges to authenticated; -- filtré par RLS

create policy "badges lisibles" on public.badges for select to authenticated
  using (active or public.is_moderator());
create policy "badges : modérateur" on public.badges for all to authenticated
  using (public.is_moderator()) with check (public.is_moderator());

-- Badges de départ.
insert into public.badges (name, description, emoji, rule, shame, position) values
  ('P''tit joueur', 'Fais 5 pronos.', '🐣', '{"type":"predictions_count","min":5}', false, 10),
  ('Collectionneur', 'Fais 50 pronos.', '📚', '{"type":"predictions_count","min":50}', false, 20),
  ('Je confirme, on a touché la cible', 'Fais un prono à moins de 1 % des ventes réelles.', '🎯', '{"type":"close_calls","max_gap_pct":1,"count":1}', false, 30),
  ('Tu bosses au SNEP ?', 'Trouve le chiffre exact, à l''unité près.', '🕵️', '{"type":"close_calls","max_gap_pct":0,"count":1}', false, 40),
  ('Dans la légende', 'Fais 3 pronos à moins de 5 % des ventes réelles.', '👑', '{"type":"close_calls","max_gap_pct":5,"count":3}', false, 50),
  ('Disque d''or', 'Vise juste (à 10 % près) sur un album qui dépasse 50 000 ventes en 1re semaine.', '💿', '{"type":"big_album","min_sales":50000,"max_gap_pct":10}', false, 60),
  ('Habitué', 'Pronostique 4 semaines de sorties d''affilée.', '🔥', '{"type":"weekly_streak","weeks":4}', false, 70),
  ('Deux frères', 'Sois dans 3 ligues avec la même personne.', '👬', '{"type":"shared_leagues","leagues":3}', false, 80),
  ('Bande organisée', 'Crée une ligue qui atteint 5 membres.', '🤝', '{"type":"league_founder","members":5}', false, 90),
  ('Temps mort', 'Ne fais aucun prono pendant une semaine de sorties.', '⏸️', '{"type":"skipped_week"}', true, 100),
  ('Mauvais œil', 'Trompe-toi de plus de 50 % sur un album.', '🧿', '{"type":"big_miss","min_gap_pct":50}', true, 110);
