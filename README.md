# Face B

Pronos entre potes sur les ventes de la 1re semaine des albums en France.
Chaque joueur pronostique 3 chiffres (physique, téléchargement, streaming en
**équivalents ventes**). Le total est leur somme. Les chiffres officiels du SNEP
sont saisis par un modérateur, puis les points sont calculés.

Site web responsive (téléphone, tablette, ordinateur).
Stack : Expo SDK 58 en cible web (react-native-web, Expo Router, site statique) + Supabase.
Le même code pourra redonner des apps iOS et Android.

## Démarrer

1. **Supabase** : SQL Editor → exécuter dans l'ordre `0001_schema.sql`,
   `0002_google_pseudo.sql` puis `0003_album_cover_deezer.sql` (dossier `supabase/migrations`).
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
   *Redirect URLs* = `http://localhost:8081` et `https://adresse-du-site`.

Le bouton n'apparaît que si Google est activé dans Supabase. À la première connexion
Google, le joueur choisit son pseudo.

**Avant toute ouverture au public : réactiver « Confirm email ».** Sinon quelqu'un peut
créer un compte avec l'e-mail d'un autre, y compris celui d'un futur modérateur.

## Import Deezer (modération)

Le formulaire d'album cherche sur Deezer et reprend pochette, titre, artiste, genre et date.
Deezer n'autorise pas les appels depuis un navigateur : ils passent par la fonction
Supabase `supabase/functions/deezer`, qui vérifie que l'appelant est modérateur.

Déploiement, au choix :
- **CLI** : `npx supabase functions deploy deezer --no-verify-jwt --project-ref <ref>` ;
- **Tableau de bord** : Edge Functions → Deploy a new function → via Editor, nommer la
  fonction `deezer`, coller le contenu de `index.ts`, et désactiver « Verify JWT »
  (la fonction contrôle elle-même le jeton et le rôle modérateur).

Aucune clé n'est nécessaire : l'API Deezer utilisée est publique.

## Mettre en ligne

`npm run build` produit le site dans `dist/`. `vercel.json` est prêt : importer le dépôt
dans Vercel et y mettre **uniquement** les deux variables `EXPO_PUBLIC_…`.

## Règles du jeu (dans le code)

| Règle | Où |
|---|---|
| Verrouillage jeudi 23:59:59 (Paris), heure **serveur** | trigger `predictions_enforce_lock` (SQL) |
| Pronos des autres cachés jusqu'au verrou | politique RLS « pronos lisibles » |
| Seul le modérateur ajoute des albums et saisit les chiffres | `is_moderator()` + RLS |
| Calcul des points | `src/lib/scoring.ts` (fonction pure, testée) |
| Statuts affichés | `src/lib/status.ts` |
| Texte de la page « Règles » (comptage SNEP) | `src/content/regles.ts` |

### Points

`proximité = ((min(p, r) + c) / (max(p, r) + c))^k`, symétrique (×2 et ÷2 coûtent pareil).

- **Détail publié** : un score par canal, pondéré (physique 35 %, téléchargement 20 %,
  streaming 45 %), total sur 1 000.
- **Total seul publié** : la somme des 3 canaux du joueur est comparée au total, sur 1 000.
- **Rien de publié** : pas de points.

Réglages dans `SCORING_CONFIG`. Vérifier avec :

```bash
npm test             # 11 tests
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
- Vraies pochettes (API Deezer/Spotify), mot de passe oublié, connexion Apple.
- Apps iOS et Android.
- Saisons, chat de ligue, collecte automatique des chiffres.
