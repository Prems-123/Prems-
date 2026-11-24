-- Face B : connexion Google et choix du pseudo.
-- À exécuter une fois dans Supabase (SQL Editor), après 0001_schema.sql.
-- Google ne fournit pas de pseudo : le compte est créé avec un pseudo provisoire,
-- puis le site demande d'en choisir un. Même chose si le pseudo est pris ou invalide.

alter table public.profiles add column pseudo_set boolean not null default false;
update public.profiles set pseudo_set = true; -- comptes déjà créés
grant update (pseudo_set) on public.profiles to authenticated;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare wanted text := new.raw_user_meta_data ->> 'pseudo';
begin
  if wanted ~ '^[a-zA-Z0-9_.-]{3,20}$' then
    insert into public.profiles (id, pseudo, pseudo_set) values (new.id, wanted, true)
    on conflict (pseudo) do nothing;
    if found then return new; end if;
  end if;
  insert into public.profiles (id, pseudo, pseudo_set)
  values (new.id, 'joueur_' || substr(replace(new.id::text, '-', ''), 1, 12), false);
  return new;
end $$;
