-- E-mails de résultats : quand le modérateur publie les chiffres d'un album, chaque
-- joueur qui avait fait un prono reçoit un e-mail avec les chiffres, son prono,
-- ses points et sa place. Une seule fois par joueur et par album : une correction
-- des chiffres ne renvoie rien (le site, lui, affiche toujours les bons chiffres).
-- « Chiffres non publiés » : aucun point, donc aucun e-mail.
--
-- Même envoi que 0004 (Resend via pg_net, clé « resend_api_key » dans le coffre).
-- Sans cette clé, rien n'est envoyé et la publication fonctionne normalement.

create extension if not exists pg_net with schema extensions;

-- Préférence du joueur (Profil → « E-mails de résultats »).
alter table public.profiles add column if not exists notify_results boolean not null default true;
grant update (notify_results) on public.profiles to authenticated;

-- Historique des envois : un seul e-mail par joueur et par album.
create table if not exists public.result_notifications (
  user_id uuid not null references public.profiles (id) on delete cascade,
  album_id uuid not null references public.albums (id) on delete cascade,
  sent_at timestamptz not null default now(),
  primary key (user_id, album_id)
);
alter table public.result_notifications enable row level security; -- aucun accès depuis l'app

-- Albums déjà notés avant ce fichier : considérés comme déjà prévenus, pour qu'un
-- recalcul des points (« Recalculer tous les points ») n'envoie pas d'e-mail.
insert into public.result_notifications (user_id, album_id)
select user_id, album_id from public.scores
on conflict do nothing;

-- 1234567 → « 1 234 567 » (espaces insécables).
create or replace function public.fmt_int(n integer) returns text
language sql immutable set search_path = '' as $$
  select replace(to_char(n, 'FM999,999,999,990'), ',', chr(160))
$$;

-- Déclenché une fois par publication (l'app insère tous les points de l'album d'un coup).
create or replace function public.notify_results_on_scores() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  c_from constant text := 'Prems <notifications@mail.prems.live>';
  c_site constant text := 'https://www.prems.live';
  v_key text;
  v_batch jsonb := '[]'::jsonb;
  v_link text;
  v_real text;
  v_mine text;
  v_place text;
  r record;
begin
  select decrypted_secret into v_key from vault.decrypted_secrets where name = 'resend_api_key' limit 1;
  if v_key is null then return null; end if;

  for r in
    with ranked as (
      select s.*,
             rank() over (partition by s.album_id order by s.points desc) as place,
             count(*) over (partition by s.album_id) as players
      from new_scores s
    )
    select k.user_id, k.album_id, k.points, k.max_points, k.place, k.players,
           a.artist, a.title,
           res.mode, res.physical as r_phy, res.download as r_dl, res.streaming as r_str, res.total as r_total,
           p.physical as p_phy, p.download as p_dl, p.streaming as p_str,
           u.email
    from ranked k
    join public.albums a on a.id = k.album_id and not a.cancelled
    join public.results res on res.album_id = k.album_id and res.mode in ('detail', 'total')
    join public.predictions p on p.user_id = k.user_id and p.album_id = k.album_id
    join public.profiles pr on pr.id = k.user_id and pr.notify_results
    join auth.users u on u.id = k.user_id and u.email is not null
    where not exists (select 1 from public.result_notifications n where n.user_id = k.user_id and n.album_id = k.album_id)
  loop
    insert into public.result_notifications (user_id, album_id) values (r.user_id, r.album_id) on conflict do nothing;
    v_link := c_site || '/album/' || r.album_id;
    v_real := public.fmt_int(r.r_total) || ' ventes en 1re semaine'
      || case when r.mode = 'detail' then
           ' (physique ' || public.fmt_int(r.r_phy) || ' · téléchargement ' || public.fmt_int(r.r_dl)
           || ' · streaming ' || public.fmt_int(r.r_str) || ' éq. ventes)'
         else '' end;
    v_mine := public.fmt_int(r.p_phy + r.p_dl + r.p_str)
      || case when r.mode = 'detail' then
           ' (physique ' || public.fmt_int(r.p_phy) || ' · téléchargement ' || public.fmt_int(r.p_dl)
           || ' · streaming ' || public.fmt_int(r.p_str) || ')'
         else '' end;
    v_place := case when r.place = 1 then '1er' else r.place || 'e' end || ' sur ' || r.players;

    v_batch := v_batch || jsonb_build_array(jsonb_build_object(
      'from', c_from,
      'to', jsonb_build_array(r.email),
      'subject', 'Les chiffres de ' || r.title || ' sont tombés : ' || public.fmt_int(r.points) || ' pts',
      'text', r.artist || ' – ' || r.title || ' : ' || v_real || E'.\n'
              || 'Ton prono : ' || v_mine || E'.\n'
              || 'Tu marques ' || public.fmt_int(r.points) || ' pts sur ' || public.fmt_int(r.max_points) || ' (' || v_place || E').\n\n'
              || v_link || E'\n\n'
              || 'Pour ne plus recevoir ces e-mails : ' || c_site || '/profil',
      'html',
        '<div style="font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#1D1D1F">'
        || '<p style="font-size:24px;font-weight:700;margin:0 0 24px">Prems</p>'
        || '<p style="font-size:16px;line-height:1.5;margin:0 0 8px">Les chiffres de <strong>' || public.html_escape(r.artist) || ' – '
        || public.html_escape(r.title) || '</strong> sont tombés.</p>'
        || '<p style="font-size:40px;font-weight:700;margin:16px 0 0">' || public.fmt_int(r.points) || ' pts</p>'
        || '<p style="font-size:14px;color:#6E6E73;margin:0 0 24px">sur ' || public.fmt_int(r.max_points) || ' · ' || v_place || '</p>'
        || '<p style="font-size:16px;line-height:1.5;margin:0 0 8px"><strong>Réel :</strong> ' || v_real || '</p>'
        || '<p style="font-size:16px;line-height:1.5;margin:0 0 24px"><strong>Ton prono :</strong> ' || v_mine || '</p>'
        || '<a href="' || v_link || '" style="display:inline-block;background:#0A66D6;color:#fff;text-decoration:none;font-weight:600;padding:12px 20px;border-radius:12px">Voir le classement</a>'
        || '<p style="font-size:12px;line-height:1.5;color:#6E6E73;margin:32px 0 0">Tu reçois cet e-mail car tu as fait un prono sur cet album. '
        || '<a href="' || c_site || '/profil" style="color:#6E6E73">Ne plus recevoir ces e-mails</a></p>'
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
  return null;
exception when others then
  return null; -- un e-mail raté ne doit jamais empêcher de publier les chiffres
end $$;

drop trigger if exists scores_notify_results on public.scores;
create trigger scores_notify_results after insert on public.scores
referencing new table as new_scores
for each statement execute function public.notify_results_on_scores();
