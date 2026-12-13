# Playlists « Années 80-90 FR » et « Disney » — design

## Intention
Ajouter deux parties à thème au Blindtest pour les soirées : une playlist nostalgie variété française 80-90, composée à partir de l'export « hits français 80-90-00 » et de la playlist « 100 % français », et une playlist Disney (chansons en VF) à partir de l'export « blindtest disney ».

## Objectifs / non-objectifs / anti-objectifs
- Objectif : deux nouvelles playlists jouables, avec des titres propres et des années justes à la révélation.
- Non-objectif : changer le script d'import, le format des playlists ou les écrans (hors retrait du « Bientôt : Années 80 »).
- Anti-objectif : un doublon dans une même playlist, une année affichée hors période, un titre « De "Film"/Bande Originale… » affiché tel quel.

## Approches
- **Script ponctuel + MusicBrainz (retenu)** : fusion des deux sources, dédoublonnage, année d'origine cherchée par ISRC dans MusicBrainz (cas ambigus tranchés à la main), filtre 1980-1999, coupe à 150, JSON écrit au format habituel. Disney : `npm run import-playlist` puis nettoyage du JSON. Années fiables, aucun code du jeu touché.
- Années de mémoire : plus rapide mais erreurs visibles à la révélation.
- Enrichir `import-playlist` : réutilisable mais trop de code pour un besoin ponctuel.

## Décisions
### Années 80-90 FR
- Id `annees-80-90-fr`, nom « Années 80-90 FR », description « La variété française des années 80 et 90 ».
- Sources : export CSV « hits français 80-90-00 » + titres de `hitster-francais.json`.
- Garde un titre si son année d'origine (`annee_corrigee ?? year`) est entre 1980 et 1999.
- Pas de doublon dans la playlist : même ISRC, ou même titre normalisé chez le même artiste principal (original et remaster = un seul titre). Recouvrement avec d'autres playlists accepté.
- Au plus 150 titres : priorité aux titres de l'export CSV, complétés par « 100 % français » par popularité.
- Retrait des titres hors variété française (versions anglaises, comédies musicales récentes…).
- Placée juste avant « Années 2000 FR » ; « Années 80 » retiré de la liste « Bientôt ».

### Disney
- Id `disney`, nom « Disney », description « Les chansons des films Disney en VF » ; en fin de liste.
- Titre affiché : « Titre (Film) » au lieu de « Titre - De "Film"/Bande Originale… ».
- Année affichée : année de sortie du film (`annee_corrigee`), pas celle de la compilation.
- Retirés : le medley de Cendrillon (8 min) et « Friend Like Me » en anglais. Environ 41 titres.

## Vérification
`playlists.test.ts` (ordre, noms, période 1980-1999, pas de doublon titre/artiste dans « annees-80-90-fr », ≤ 150 titres, pas de « De " » dans les titres Disney), `npm test`, `npm run check`, et un passage dans l'app.
