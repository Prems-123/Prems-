# Face B

Pronos entre potes sur les ventes de la 1re semaine des albums en France.
Chaque joueur pronostique 3 chiffres (physique, téléchargement, streaming en
**équivalents ventes**). Le total est leur somme. Les chiffres officiels du SNEP
sont saisis par un modérateur, puis les points sont calculés.

Stack : Expo SDK 58 (React Native, Expo Router) + Supabase (Postgres, Auth, RLS).

## Démarrer

1. **Créer un projet Supabase** (gratuit, région Europe) sur supabase.com.
2. **Créer la base** : Supabase → SQL Editor → coller `supabase/migrations/0001_schema.sql` → Run.
3. **Auth** : Authentication → Sign In / Providers → Email. Pour tester vite, désactive
   « Confirm email » (à réactiver avant la mise en ligne).
4. **Variables** : `cp .env.example .env.local` puis remplir l'URL et les clés
   (Project Settings → API Keys).
5. **Lancer l'app** : `npm install --legacy-peer-deps` puis `npx expo start`, et scanner le QR code avec
   l'app **Expo Go** (iOS / Android).
6. **Créer ton compte** dans l'app.
7. **Données de démo** : `npm run seed`. Crée 6 joueurs fictifs, la ligue
   « Les Daronnes du Rap » (code `FACEB-DEMO`), des albums à chaque étape.
   `npm run moderators` donne ensuite le rôle modérateur aux comptes de `MODERATOR_EMAIL` (séparés par des virgules) et les ajoute à la ligue de démo.

## Règles du jeu (dans le code)

| Règle | Où |
|---|---|
| Verrouillage jeudi 23:59:59 (Paris), heure **serveur** | trigger `predictions_enforce_lock` (SQL) |
| Pronos des autres cachés jusqu'au verrou | politique RLS « pronos lisibles » |
| Seul le modérateur ajoute des albums et saisit les chiffres | `is_moderator()` + RLS |
| Calcul des points | `src/lib/scoring.ts` (fonction pure, testée) |
| Statuts affichés | `src/lib/status.ts` |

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
npx expo start       # serveur de dev
npm run typecheck    # TypeScript
npm test             # tests du score
npm run seed         # données de démo (relançable)
```

## Repoussé après la V1

- Notifications push (rappel jeudi soir, « les chiffres sont tombés », « untel t'a doublé »).
- Semaines suivantes (S2, cumul 4 semaines).
- Flèches d'évolution au classement (↑2 / ↓1), podium de la semaine, révélation animée du vendredi.
- Badges, séries, bonus « seul contre tous ».
- Calcul des points côté serveur (Edge Function) au lieu de l'app du modérateur.
- Vraies pochettes (API Deezer/Spotify), connexion Apple / Google.
- Saisons, chat de ligue, collecte automatique des chiffres.
