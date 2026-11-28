-- Pochettes : image optionnelle (chemin du site « /covers/… » ou adresse https).
-- Sans image, l'app garde l'aplat cover_color.
alter table public.albums
  add column if not exists cover_url text
  check (cover_url is null or cover_url ~ '^(/|https://)');
