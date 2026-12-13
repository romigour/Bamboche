# Playlists « Années 80-90 FR » et « Disney » Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ajouter deux playlists intégrées au Blindtest : `annees-80-90-fr` (≤ 150 titres, 1980-1999) et `disney`.

**Architecture:** Les playlists sont des JSON dans `src/games/blindtest/playlists/`, importés par `index.ts`. Un script ponctuel (hors dépôt, dans le scratchpad) construit le JSON 80-90 ; Disney passe par `npm run import-playlist` puis un nettoyage. Aucun code du jeu n'est modifié hormis `index.ts` et la liste `SOON` de `screens/Playlist.svelte`.

**Tech Stack:** TypeScript, Svelte, Vitest, tsx ; API MusicBrainz (`/ws/2/isrc/<isrc>?inc=recordings+releases&fmt=json`, 1 requête/s, User-Agent générique).

**Spec:** `docs/superpowers/specs/2026-12-13-playlists-80-90-et-disney-design.md`

## Global Constraints
- Ids : `annees-80-90-fr`, `disney`. Noms : « Années 80-90 FR », « Disney ». Descriptions : « La variété française des années 80 et 90 », « Les chansons des films Disney en VF ».
- Ordre : `hits-de-toujours`, `hitster-francais`, `annees-80-90-fr`, `annees-2000-fr`, `rap-fr`, `disney`.
- `annee_corrigee` seulement si plus ancienne que `year` (test existant).
- Format `Track` existant ; `color: 'blindtest'`.

## Review Focus
- Remaster mal daté (Spotify 2004 pour un titre de 1987) : doit être repris avec son année d'origine, pas écarté → couvert par le test de période + vérif manuelle.
- Même chanson sous deux enregistrements (original + remaster, ISRC différents) : un seul gardé → test titre normalisé + artiste.
- Titre affiché avec « - Remasterisé en … » ou « - Version originale 1985 » : nettoyé par `displayTitle` (déjà le cas) → test « pas de " - Remast" ».
- Titre Disney avec « - De " » ou « Bande Originale » : test dédié.
- Partie sauvegardée : nouvelles playlists sans impact (ids nouveaux).

---

### Task 1: Playlist Années 80-90 FR

**Files:** Create `src/games/blindtest/playlists/annees-80-90-fr.json` ; Modify `index.ts`, `screens/Playlist.svelte` (`SOON = []`), `playlists.test.ts`.

- [ ] Tests : ordre mis à jour ; nom/description ; période 1980-1999 pour `annees-80-90-fr` ; `tracks.length <= 150` ; pas de doublon `(titre normalisé sans accents/ponctuation, premier artiste)` ; pas de ` - Remast`/` - Version` dans `displayTitle`. Lancer : FAIL.
- [ ] Script scratchpad : fusion CSV + `hitster-francais.json` (CSV d'abord), dédoublonnage ISRC + clé titre/artiste, année d'origine = min(année Spotify, plus ancienne date de release MusicBrainz pour l'ISRC, `annee_corrigee` existante), cas douteux revus à la main ; filtre 1980-1999 ; retrait hors-variété ; priorité CSV puis popularité ; coupe à 150 ; écrit le JSON.
- [ ] Brancher dans `index.ts`, vider `SOON`. Tests : PASS. Commit.

### Task 2: Playlist Disney

**Files:** Create `src/games/blindtest/playlists/disney.json` ; Modify `index.ts`, `playlists.test.ts`.

- [ ] Tests : nom/description ; pas de `De "`, `Bande Originale`, `From "` dans `displayTitle` ; les titres contiennent « (Film) » ; « Belle » → 1991, « Libérée, Délivrée » → 2013 ; medley et « Friend Like Me » absents. FAIL.
- [ ] `npm run import-playlist -- <csv> disney "Disney" "Les chansons des films Disney en VF"`, puis nettoyage : `displayTitle = "<titre> (<film>)"`, `annee_corrigee = année du film` (table à la main), retrait des 2 titres. Brancher en fin de liste. PASS. Commit.

### Task 3: Vérification
- [ ] `npm test`, `npm run check` verts ; écran de choix des playlists dans l'app (6 playlists, plus de « Bientôt »).
