# Rap FR : remplacer par le best-of 1990-2025 — design

## Intention
Remplacer le contenu de la playlist « Rap FR » du Blindtest par l'export Exportify « Best-of du rap français 1990-2025 » (272 titres, dont 10 déjà présents dans l'ancienne playlist de 97 titres).

## Objectifs / non-objectifs
- Objectif : la playlist Rap FR jouable contient les titres du nouveau CSV.
- Non-objectif : changer le script d'import, le format des playlists ou les écrans.
- Anti-objectif : casser une partie en cours ou l'historique de la playlist.

## Approches
- **Script existant `npm run import-playlist` avec le même id `rap-fr` (retenu)** : déjà testé, écarte les titres sans extrait (12 ici) et les doublons ; aucun changement dans `index.ts` ni dans `screens/Playlist.svelte`.
- JSON écrit à la main : plus de travail, sans filtrage automatique.
- Nouvelle playlist à côté de l'ancienne : ne répond pas à « remplacer ».

## Décisions
- Id `rap-fr` et nom « Rap FR » inchangés (l'historique des titres joués reste attaché).
- Description : « Le best-of du rap français, de 1990 à 2025 ».
- Partie en cours sauvegardée pointant vers un titre retiré : vérifier le comportement de `Play.svelte` et le rendre sûr si besoin.

## Vérification
Tests existants des playlists (`playlists.test.ts`), `npm run check`, et un passage dans l'app.
