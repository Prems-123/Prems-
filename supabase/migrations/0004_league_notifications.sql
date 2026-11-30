-- Notifications de ligue : quand un joueur fait son prono sur un album, les membres
-- de ses ligues qui n'ont pas encore pronostiqué cet album reçoivent un e-mail
-- (une seule fois par album et par joueur, seulement tant que les pronos sont ouverts).
-- Le prono lui-même n'est jamais révélé : seulement « X a fait son prono ».
--
-- Envoi par l'API Resend via pg_net. Avant d'exécuter ce fichier, enregistrer la clé
-- API Resend dans le coffre de Supabase (SQL Editor) :
--   select vault.create_secret('re_xxxxxxxx', 'resend_api_key');
-- Sans cette clé, rien n'est envoyé et les pronos fonctionnent normalement.

create extension if not exists pg_net with schema extensions;

-- Préférence du joueur (Profil → « E-mails de mes ligues »).
alter table public.profiles add column if not exists notify_league boolean not null default true;
grant update (notify_league) on public.profiles to authenticated;

-- Historique des envois : garantit un seul e-mail par joueur et par album.
create table if not exists public.league_notifications (
  user_id uuid not null references public.profiles (id) on delete cascade,
  album_id uuid not null references public.albums (id) on delete cascade,
  sent_at timestamptz not null default now(),
  primary key (user_id, album_id)
);
alter table public.league_notifications enable row level security; -- aucun accès depuis l'app

create or replace function public.html_escape(s text) returns text
language sql immutable set search_path = '' as $$
  select replace(replace(replace(replace(coalesce(s, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;'), '"', '&quot;')
$$;

create or replace function public.notify_league_on_prediction() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  c_from constant text := 'Prems <notifications@mail.prems.live>';
  c_site constant text := 'https://www.prems.live';
  v_key text;
  v_album record;
  v_who text;
  v_lock timestamp;
  v_close text;
  v_link text;
  v_batch jsonb := '[]'::jsonb;
  r record;
  v_days constant text[] := array['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
  v_months constant text[] := array['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
begin
  select decrypted_secret into v_key from vault.decrypted_secrets where name = 'resend_api_key' limit 1;
  if v_key is null then return new; end if;

  select id, artist, title, locks_at, cancelled into v_album from public.albums where id = new.album_id;
  if v_album.locks_at is null or v_album.cancelled or now() >= v_album.locks_at then return new; end if;

  select pseudo into v_who from public.profiles where id = new.user_id;
  -- Dernière minute acceptée, à l'heure de Paris : « jeu. 3 déc. à 23:59 ».
  v_lock := (v_album.locks_at - interval '1 minute') at time zone 'Europe/Paris';
  v_close := v_days[extract(dow from v_lock)::int + 1] || ' ' || extract(day from v_lock)::int || ' '
             || v_months[extract(month from v_lock)::int] || ' à ' || to_char(v_lock, 'HH24:MI');
  v_link := c_site || '/album/' || v_album.id;

  for r in
    with mates as (
      -- Chaque coéquipier une seule fois, avec le nom d'une ligue commune.
      select distinct on (m2.user_id) m2.user_id, l.name as league
      from public.league_members m1
      join public.league_members m2 on m2.league_id = m1.league_id and m2.user_id <> m1.user_id
      join public.leagues l on l.id = m1.league_id
      where m1.user_id = new.user_id
      order by m2.user_id, l.name
    )
    select mates.user_id, mates.league, u.email
    from mates
    join public.profiles p on p.id = mates.user_id and p.notify_league
    join auth.users u on u.id = mates.user_id and u.email is not null
    where not exists (select 1 from public.predictions x where x.user_id = mates.user_id and x.album_id = new.album_id)
      and not exists (select 1 from public.league_notifications n where n.user_id = mates.user_id and n.album_id = new.album_id)
  loop
    insert into public.league_notifications (user_id, album_id) values (r.user_id, new.album_id) on conflict do nothing;
    v_batch := v_batch || jsonb_build_array(jsonb_build_object(
      'from', c_from,
      'to', jsonb_build_array(r.email),
      'subject', v_who || ' a fait son prono sur ' || v_album.title,
      'text', v_who || ' (ligue « ' || r.league || ' ») a fait son prono sur ' || v_album.artist || ' – ' || v_album.title || E'.\n'
              || 'À toi de jouer : les pronos ferment ' || v_close || E'.\n\n' || v_link || E'\n\n'
              || 'Pour ne plus recevoir ces e-mails : ' || c_site || '/profil',
      'html',
        '<div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#1D1D1F">'
        || '<p style="font-size:24px;font-weight:700;margin:0 0 24px">Prems</p>'
        || '<p style="font-size:16px;line-height:1.5;margin:0 0 8px"><strong>' || public.html_escape(v_who) || '</strong> a fait son prono sur '
        || '<strong>' || public.html_escape(v_album.artist) || ' – ' || public.html_escape(v_album.title) || '</strong>.</p>'
        || '<p style="font-size:16px;line-height:1.5;margin:0 0 24px">À toi de jouer : les pronos ferment ' || v_close || '.</p>'
        || '<a href="' || v_link || '" style="display:inline-block;background:#0A66D6;color:#fff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:12px">Faire mon prono</a>'
        || '<p style="font-size:12px;line-height:1.5;color:#6E6E73;margin:32px 0 0">Tu reçois cet e-mail car tu es dans la ligue « '
        || public.html_escape(r.league) || ' ». <a href="' || c_site || '/profil" style="color:#6E6E73">Ne plus recevoir ces e-mails</a></p>'
        || '</div>'
    ));
    -- L'API batch de Resend accepte 100 e-mails par appel.
    if jsonb_array_length(v_batch) = 100 then
      perform net.http_post(url := 'https://api.resend.com/emails/batch', body := v_batch,
        headers := jsonb_build_object('Authorization', 'Bearer ' || v_key, 'Content-Type', 'application/json'));
      v_batch := '[]'::jsonb;
    end if;
  end loop;

  if jsonb_array_length(v_batch) > 0 then
    perform net.http_post(url := 'https://api.resend.com/emails/batch', body := v_batch,
      headers := jsonb_build_object('Authorization', 'Bearer ' || v_key, 'Content-Type', 'application/json'));
  end if;
  return new;
exception when others then
  return new; -- un e-mail raté ne doit jamais empêcher d'enregistrer un prono
end $$;

drop trigger if exists predictions_notify_league on public.predictions;
-- Seulement à la création du prono (une modification ne renvoie rien).
create trigger predictions_notify_league after insert on public.predictions
for each row execute function public.notify_league_on_prediction();
