-- Pochette réelle et lien vers la fiche Deezer (import depuis le formulaire de modération).
alter table public.albums
  add column cover_url text check (cover_url is null or cover_url ~ '^https://[a-z0-9.-]+\.dzcdn\.net/'),
  add column deezer_id bigint;

-- Un même album Deezer ne peut être suivi qu'une fois.
create unique index albums_deezer_id_key on public.albums (deezer_id) where deezer_id is not null;
