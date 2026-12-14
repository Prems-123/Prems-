# Prems (anciennement Face B)

Pronos entre potes sur les ventes de la 1re semaine des albums en France.
Chaque joueur pronostique 3 chiffres (physique, téléchargement, streaming en
**équivalents ventes**). Le total est leur somme. Les chiffres officiels du SNEP
sont saisis par un modérateur, puis les points sont calculés.

Site web responsive (téléphone, tablette, ordinateur).
Stack : Expo SDK 58 en cible web (react-native-web, Expo Router, site statique) + Supabase.
Le même code pourra redonner des apps iOS et Android.

## Démarrer

1. **Supabase** : SQL Editor → exécuter dans l'ordre `0001_schema.sql`,
   `0002_google_pseudo.sql`, `0003_cover_url.sql`, `0004_league_notifications.sql`,
   `0005_result_notifications.sql`, `0006_previous_album.sql` puis `0007_badges.sql`
   (dossier `supabase/migrations`).
2. **Variables** : `cp .env.example .env.local` puis remplir.
3. `npm ci --legacy-peer-deps` puis `npm start` → http://localhost:8081
4. **Démo** (option) : `npm run seed`, puis `npm run moderators`.
   Attention : `seed` efface les pronos faits sur les albums de démo.

## Connexion Google

1. **Google Cloud Console** → Google Auth Platform : remplir Branding et Audience
   (publier l'app, sinon seuls les utilisateurs de test peuvent se connecter).
2. Clients → OAuth client ID → **Web application**. *Authorized redirect URIs* :
   l'URL de rappel affichée par Supabase (étape 3).
3. **Supabase** → Authentication → Sign In / Providers → Google : activer, coller
   Client ID et Client Secret. Le secret ne va ni dans le code ni dans `.env.local`.
4. Authentication → **URL Configuration** : *Site URL* = adresse du site ;
   *Redirect URLs* = `http://localhost:8081/**` et `https://adresse-du-site/**`
   (le `/**` autorise aussi le lien « mot de passe oublié », qui ramène sur
   `/nouveau-mot-de-passe`).

Le bouton n'apparaît que si Google est activé dans Supabase. À la première connexion
Google, le joueur choisit son pseudo.

**Avant toute ouverture au public : réactiver « Confirm email ».** Sinon quelqu'un peut
créer un compte avec l'e-mail d'un autre, y compris celui d'un futur modérateur.

## Mot de passe oublié

Dans Supabase → Authentication :

1. **URL Configuration** : *Site URL* = `https://adresse-du-site` ; *Redirect URLs* =
   `http://localhost:8081/**` et `https://adresse-du-site/**`.
2. **Emails → SMTP Settings** : brancher un expéditeur (Resend…). Sans lui, seuls les
   membres du projet Supabase reçoivent les e-mails, avec une limite de quelques envois par heure.
3. **Emails → Templates → Reset password** : remplacer le lien par celui-ci, pour qu'il
   marche aussi sur un autre appareil que celui de la demande :

```html
<a href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery">Choisir un nouveau mot de passe</a>
```

## E-mails de ligue

Quand un joueur fait son prono, les membres de ses ligues qui n'ont pas encore
pronostiqué l'album reçoivent un e-mail (une fois par album, désactivable dans Profil).
Envoi par Resend depuis la base (`0004_league_notifications.sql`). La clé API Resend
se range dans le coffre de Supabase (SQL Editor) :

```sql
select vault.create_secret('re_xxxxxxxx', 'resend_api_key');
```

Expéditeur : `notifications@mail.prems.live` (domaine vérifié dans Resend).

## E-mails de résultats

Quand le modérateur publie les chiffres d'un album, chaque joueur qui avait fait un prono
reçoit un e-mail : chiffres réels, son prono, ses points et sa place
(`0005_result_notifications.sql`, même clé Resend que ci-dessus). Une seule fois par
album : corriger les chiffres ne renvoie pas d'e-mail. « Chiffres non publiés » n'envoie
rien. Désactivable dans Profil.

## Mettre en ligne

`npm run build` produit le site dans `dist/`. `vercel.json` est prêt : importer le dépôt
dans Vercel et y mettre **uniquement** les deux variables `EXPO_PUBLIC_…`.

Le site en production se déploie à chaque commit sur `main`. Sur un plan Vercel gratuit,
un commit dont l'auteur n'est pas membre du projet Vercel (par ex. un merge de PR fait par
un autre compte GitHub) est **bloqué** : redéployer `main` depuis Vercel (« Create
Deployment ») ou pousser un commit du propriétaire du projet.

## Règles du jeu (dans le code)

| Règle | Où |
|---|---|
| Verrouillage jeudi 23:59:59 (Paris), heure **serveur** | trigger `predictions_enforce_lock` (SQL) |
| Pronos des autres cachés jusqu'au verrou | politique RLS « pronos lisibles » |
| Seul le modérateur ajoute des albums et saisit les chiffres | `is_moderator()` + RLS |
| Calcul des points | `src/lib/scoring.ts` (fonction pure, testée) |
| Statuts affichés | `src/lib/status.ts` |
| Questions de la page FAQ (dont le comptage SNEP) | `src/content/faq.ts` |

### Points

Chaque album rapporte au plus 1 000 points.

- **Détail publié** : **800 points sur le total** (écart en %, symétrique : −10 % et +10 %
  coûtent pareil) + **200 points sur la répartition** (part de chaque canal dans le total,
  quel que soit le volume).
- **Total seul publié** : 1 000 points sur le total.
- **Rien de publié** : pas de points.

`total = exp(−3 × |p − r| / (r + 100))` ; `répartition = exp(−4 × d)`, où `d` est la part
du total mal placée entre les canaux (0 à 1).

Après un changement de barème : Espace modérateur → **Recalculer tous les points**
(aucun e-mail renvoyé).

Réglages dans `SCORING_CONFIG`. Vérifier avec :

```bash
npm test             # 12 tests
npm run score:table  # tableau des points selon l'écart
```

## Commandes

```bash
npm start            # site en local
npm run build        # site de production dans dist/
npm run typecheck    # TypeScript
npm test             # tests du score
npm run seed         # données de démo (relançable)
```

## Repoussé après la V1

- Notifications, par e-mail ou push (rappel jeudi soir, « les chiffres sont tombés », « untel t'a doublé »).
- Semaines suivantes (S2, cumul 4 semaines).
- Flèches d'évolution au classement (↑2 / ↓1), podium de la semaine, révélation animée du vendredi.
- Badges, séries, bonus « seul contre tous ».
- Calcul des points côté serveur (Edge Function) au lieu de l'app du modérateur.
- Vraies pochettes (API Deezer/Spotify), connexion Apple.
- Apps iOS et Android.
- Saisons, chat de ligue, collecte automatique des chiffres.
