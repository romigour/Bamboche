# Rap FR best-of 1990-2025 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remplacer le contenu de la playlist `rap-fr` par l'export « Best-of du rap français 1990-2025 », sans casser une partie sauvegardée.

**Architecture:** Réimport avec le script existant (même id, nouvelle description). Une partie sauvegardée dont un titre n'existe plus est traitée comme une sauvegarde corrompue (`loadSavedBlindtest` renvoie `null`) au lieu d'afficher un écran vide.

**Tech Stack:** Svelte 5, TypeScript, Vitest, vite-node.

**Spec:** `docs/superpowers/specs/2026-11-29-rap-fr-best-of-design.md`

## Global Constraints

- Id `rap-fr`, nom « Rap FR » inchangés.
- Description exacte : `Le best-of du rap français, de 1990 à 2025`
- CSV source : `C:\Users\romi\Downloads\best-of_du_rap_français_-_1990-2025.csv` (272 titres, 12 sans extrait attendus en rejet).
- Pas de changement du script d'import, de `index.ts` ni de `screens/Playlist.svelte`.

## Review Focus

- Partie Rap FR en cours au moment de la mise à jour, dont un titre a disparu : pas de proposition de reprise, pas d'écran vide (test Task 1).
- Historique `blindtest:history:rap-fr` contenant d'anciens ids : `drawTracks` ne compte que les ids présents, rien à faire (vérifié à la lecture de `logic/draw.ts`).
- Titres à plusieurs artistes (jusqu'à 20) : déjà gérés par `parseExportifyCsv`, couverts par le test « jouable ».

---

### Task 1: Sauvegarde avec titre inconnu rejetée

**Files:**
- Modify: `src/games/blindtest/session.ts` (`loadSavedBlindtest`)
- Test: `src/games/blindtest/session.test.ts`

**Interfaces:**
- Consumes: `trackById(playlistId: string, trackId: string)` de `./playlists`.
- Produces: `loadSavedBlindtest(): BlindtestState | null` — renvoie aussi `null` si un id de `s.queue` est introuvable dans `s.playlistId`.

- [ ] **Step 1: Passer `base()` sur de vrais ids** — dans `session.test.ts`, `const ids = playlistById('hits-de-toujours')!.tracks.slice(0, 4).map((t) => t.id);`, `base()` utilise `ids`, et les attentes `['vieux', 't0', 't1', 't2']` / `['t0', 't1', 't2']` deviennent `['vieux', ...ids.slice(0, 3)]` / `ids.slice(0, 3)` (y compris l'argument de `startBlindtest`). Run `npx vitest run src/games/blindtest/session.test.ts` → PASS.
- [ ] **Step 2: Test qui échoue**

```ts
test('sauvegarde avec un extrait retiré de la playlist : pas de partie', () => {
  save('blindtest:game', { ...base(), queue: [...ids.slice(0, 3), 'spotify:track:disparu'] });
  expect(loadSavedBlindtest()).toBeNull();
});
```

Run le fichier → FAIL sur ce test.
- [ ] **Step 3: Implémenter** — dans `loadSavedBlindtest`, après la vérification `playlistId`, `if (!s.queue.every((id) => typeof id === 'string' && trackById(s.playlistId!, id))) return null;`
- [ ] **Step 4:** Run le fichier → PASS.
- [ ] **Step 5: Commit** — `fix(blindtest): ignorer une partie sauvegardée dont un extrait n'existe plus`

### Task 2: Réimport de la playlist

**Files:**
- Modify: `src/games/blindtest/playlists/rap-fr.json` (régénéré)
- Test: `src/games/blindtest/playlists/playlists.test.ts`

- [ ] **Step 1: Test qui échoue** — dans le `test.each` nom/description, la ligne `rap-fr` devient `['rap-fr', 'Rap FR', 'Le best-of du rap français, de 1990 à 2025']`. Run `npx vitest run src/games/blindtest/playlists` → FAIL sur rap-fr.
- [ ] **Step 2: Import**

```bash
npm run import-playlist -- "C:/Users/romi/Downloads/best-of_du_rap_français_-_1990-2025.csv" rap-fr "Rap FR" "Le best-of du rap français, de 1990 à 2025"
```

Expected : ~260 titres gardés, 12 rejetés (sans extrait), listés.
- [ ] **Step 3:** Run `npm test` puis `npm run check` → tout PASS, 0 erreur.
- [ ] **Step 4: Vérifier dans l'app** — lancer le Blindtest sur Rap FR : la description s'affiche, un extrait se joue.
- [ ] **Step 5: Commit** — `feat(blindtest): playlist Rap FR remplacée par le best-of 1990-2025`
