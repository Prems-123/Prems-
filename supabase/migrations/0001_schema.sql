-- Face B — schéma V1
-- À exécuter une fois dans Supabase : SQL Editor → coller ce fichier → Run.
-- Toutes les règles sensibles (verrouillage des pronos, pronos cachés, rôle
-- modérateur) sont appliquées ICI, côté serveur, avec l'heure du serveur.

-- ─────────────────────────────────────────────────────────────── Profils
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  pseudo text not null unique check (pseudo ~ '^[a-zA-Z0-9_.-]{3,20}$'),
  is_moderator boolean not null default false,
  created_at timestamptz not null default now()
);

-- Crée le profil à l'inscription, avec le pseudo passé dans les métadonnées.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, pseudo)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'pseudo', 'joueur_' || substr(new.id::text, 1, 6)));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

create function public.is_moderator() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select is_moderator from public.profiles where id = auth.uid()), false)
$$;

-- ─────────────────────────────────────────────────────────────── Albums
create table public.albums (
  id uuid primary key default gen_random_uuid(),
  artist text not null check (length(artist) between 1 and 80),
  title text not null check (length(title) between 1 and 120),
  genre text,
  -- Date de sortie (un vendredi en général). NULL = annoncé, date inconnue : pas de prono.
  release_date date,
  -- Instant de fermeture = minuit (heure de Paris) le jour de la sortie,
  -- donc jeudi 23:59:59 est la dernière seconde acceptée. Calculé par trigger.
  locks_at timestamptz,
  cancelled boolean not null default false,
  cover_color text not null default '#C96F2B' check (cover_color ~ '^#[0-9A-Fa-f]{6}$'),
  previous_week1 integer check (previous_week1 >= 0), -- repère : 1re semaine de l'album précédent
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.albums_set_locks_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.locks_at := case when new.release_date is null then null
                       else (new.release_date::timestamp at time zone 'Europe/Paris') end;
  new.updated_at := now();
  return new;
end $$;

create trigger albums_locks_at before insert or update on public.albums
for each row execute function public.albums_set_locks_at();

-- ─────────────────────────────────────────────────────────────── Pronos
create table public.predictions (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  album_id uuid not null references public.albums (id) on delete cascade,
  physical integer not null check (physical between 0 and 10000000),
  download integer not null check (download between 0 and 10000000),
  streaming integer not null check (streaming between 0 and 10000000), -- équivalents ventes
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, album_id)
);

-- Verrouillage strict, heure du SERVEUR : aucun prono créé ni modifié à partir
-- de locks_at, ni sur un album sans date ou annulé.
create function public.predictions_enforce_lock() returns trigger
language plpgsql security definer set search_path = '' as $$
declare a record;
begin
  if tg_op = 'UPDATE' and (new.user_id <> old.user_id or new.album_id <> old.album_id) then
    raise exception 'PRONO_IMMUABLE' using errcode = 'P0001';
  end if;
  select locks_at, cancelled into a from public.albums where id = new.album_id;
  if a.locks_at is null or a.cancelled or now() >= a.locks_at then
    raise exception 'PRONOS_VERROUILLES' using errcode = 'P0001',
      hint = 'Les pronos de cet album sont fermés.';
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger predictions_lock before insert or update on public.predictions
for each row execute function public.predictions_enforce_lock();

-- ─────────────────────────────────────────────────────────────── Résultats SNEP
-- mode = 'detail'      : les 3 canaux sont connus (total = somme)
-- mode = 'total'       : seul le total est connu → on note la somme des 3 canaux du joueur
-- mode = 'unpublished' : aucun chiffre public → pas de points
create table public.results (
  album_id uuid primary key references public.albums (id) on delete cascade,
  mode text not null check (mode in ('detail', 'total', 'unpublished')),
  physical integer check (physical >= 0),
  download integer check (download >= 0),
  streaming integer check (streaming >= 0),
  total integer check (total >= 0),
  chart_week text,                    -- ex. « S48 »
  source text not null default 'SNEP',
  entered_by uuid references public.profiles (id) on delete set null default auth.uid(),
  published_at timestamptz not null default now(),
  check (
    (mode = 'detail' and physical is not null and download is not null and streaming is not null
       and total = physical + download + streaming)
    or (mode = 'total' and total is not null and physical is null and download is null and streaming is null)
    or (mode = 'unpublished' and total is null and physical is null and download is null and streaming is null)
  )
);

-- ─────────────────────────────────────────────────────────────── Points
create table public.scores (
  user_id uuid not null references public.profiles (id) on delete cascade,
  album_id uuid not null references public.albums (id) on delete cascade,
  points integer not null check (points >= 0),
  max_points integer not null,
  mode text not null check (mode in ('detail', 'total')),
  breakdown jsonb not null default '[]',
  computed_at timestamptz not null default now(),
  primary key (user_id, album_id)
);

-- ─────────────────────────────────────────────────────────────── Ligues
create table public.leagues (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 2 and 40),
  code text not null unique,
  owner_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.league_members (
  league_id uuid not null references public.leagues (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (league_id, user_id)
);
create index league_members_user on public.league_members (user_id);

create function public.is_league_member(p_league uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.league_members where league_id = p_league and user_id = auth.uid())
$$;

-- Vrai si l'utilisateur connecté et p_user partagent au moins une ligue (ou sont la même personne).
create function public.shares_league(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_user = auth.uid() or exists (
    select 1 from public.league_members m1
    join public.league_members m2 on m1.league_id = m2.league_id
    where m1.user_id = auth.uid() and m2.user_id = p_user)
$$;

create function public.create_league(p_name text) returns public.leagues
language plpgsql security definer set search_path = '' as $$
declare
  l public.leagues;
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- sans 0/O ni 1/I
  c text;
begin
  if auth.uid() is null then raise exception 'NON_CONNECTE'; end if;
  loop
    c := 'FACEB-';
    for i in 1..4 loop c := c || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1); end loop;
    exit when not exists (select 1 from public.leagues where code = c);
  end loop;
  insert into public.leagues (name, code, owner_id) values (trim(p_name), c, auth.uid()) returning * into l;
  insert into public.league_members (league_id, user_id) values (l.id, auth.uid());
  return l;
end $$;

create function public.join_league(p_code text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare lid uuid;
begin
  if auth.uid() is null then raise exception 'NON_CONNECTE'; end if;
  select id into lid from public.leagues where code = upper(trim(p_code));
  if lid is null then raise exception 'CODE_INCONNU' using errcode = 'P0001'; end if;
  insert into public.league_members (league_id, user_id) values (lid, auth.uid()) on conflict do nothing;
  return lid;
end $$;

-- Classement d'une ligue : points cumulés de tous les albums publiés.
-- Égalités : même rang (rank()).
create function public.league_leaderboard(p_league uuid)
returns table (user_id uuid, pseudo text, points bigint, albums_scored bigint, rank bigint)
language sql stable security definer set search_path = '' as $$
  select m.user_id, p.pseudo,
         coalesce(sum(s.points), 0) as points,
         count(s.album_id) as albums_scored,
         rank() over (order by coalesce(sum(s.points), 0) desc) as rank
  from public.league_members m
  join public.profiles p on p.id = m.user_id
  left join public.scores s on s.user_id = m.user_id
  where m.league_id = p_league and public.is_league_member(p_league)
  group by m.user_id, p.pseudo
  order by points desc, p.pseudo
$$;

-- Suppression de compte depuis l'app (exigée par Apple, et RGPD).
create function public.delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid()
$$;

-- ─────────────────────────────────────────────────────────────── Sécurité (RLS)
alter table public.profiles enable row level security;
alter table public.albums enable row level security;
alter table public.predictions enable row level security;
alter table public.results enable row level security;
alter table public.scores enable row level security;
alter table public.leagues enable row level security;
alter table public.league_members enable row level security;

-- Supabase donne par défaut tous les droits à anon et authenticated : on repart de zéro.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, public;
grant execute on function public.is_moderator(), public.is_league_member(uuid), public.shares_league(uuid),
  public.create_league(text), public.join_league(text), public.league_leaderboard(uuid),
  public.delete_my_account() to authenticated;

grant select on public.profiles, public.albums, public.predictions, public.results,
  public.scores, public.leagues, public.league_members to authenticated;
grant update (pseudo) on public.profiles to authenticated;      -- jamais is_moderator
grant insert, update on public.predictions to authenticated;
grant insert, update, delete on public.albums, public.results, public.scores to authenticated; -- filtré par RLS
grant delete on public.league_members to authenticated;

create policy "profils lisibles" on public.profiles for select to authenticated using (true);
create policy "mon profil" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "albums lisibles" on public.albums for select to authenticated using (true);
create policy "albums : modérateur" on public.albums for all to authenticated
  using (public.is_moderator()) with check (public.is_moderator());

-- Pronos : les miens toujours ; ceux de mes coligueurs seulement après la fermeture.
create policy "pronos lisibles" on public.predictions for select to authenticated using (
  user_id = auth.uid()
  or public.is_moderator()
  or (public.shares_league(user_id)
      and exists (select 1 from public.albums a where a.id = album_id and a.locks_at <= now()))
);
create policy "mon prono : créer" on public.predictions for insert to authenticated with check (user_id = auth.uid());
create policy "mon prono : modifier" on public.predictions for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "résultats lisibles" on public.results for select to authenticated using (true);
create policy "résultats : modérateur" on public.results for all to authenticated
  using (public.is_moderator()) with check (public.is_moderator());

create policy "points lisibles" on public.scores for select to authenticated
  using (public.shares_league(user_id) or public.is_moderator());
create policy "points : modérateur" on public.scores for all to authenticated
  using (public.is_moderator()) with check (public.is_moderator());

create policy "mes ligues" on public.leagues for select to authenticated using (public.is_league_member(id));
create policy "membres de mes ligues" on public.league_members for select to authenticated
  using (public.is_league_member(league_id));
create policy "quitter une ligue" on public.league_members for delete to authenticated using (user_id = auth.uid());
