-- Album précédent de l'artiste : repère affiché aux joueurs pendant la saisie du prono.
-- previous_week1 (déjà existant) reste le total de 1re semaine ; on ajoute le titre
-- et le détail par canal, tous facultatifs.
alter table public.albums
  add column if not exists previous_title text check (previous_title is null or length(previous_title) between 1 and 120),
  add column if not exists previous_physical integer check (previous_physical >= 0),
  add column if not exists previous_download integer check (previous_download >= 0),
  add column if not exists previous_streaming integer check (previous_streaming >= 0);
