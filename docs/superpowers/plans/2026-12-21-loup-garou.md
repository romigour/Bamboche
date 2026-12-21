# Loup-Garou — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** ajouter à Bamboche le Loup-Garou sans meneur : le téléphone posé au milieu mène la nuit avec des phrases enregistrées, le village débat et vote à voix haute.

**Architecture :** nouveau module `src/games/loupgarou/` calqué sur l'Undercover : logique pure testée (`logic/`), partie sauvegardée (`session.ts`), écrans Svelte. La voix est une vingtaine de MP3 produits par un script de développeur (`scripts/voix-loupgarou.ts`, moteur Piper hors npm), rangés dans `public/loupgarou/voix/` et mis dans le précache. Un narrateur enchaîne les phrases sur le lecteur audio unique de l'app (extrait des Cris d'animaux). L'écran de distribution de l'Undercover devient un composant commun.

**Tech Stack :** Svelte 5, TypeScript, Vite, vite-plugin-pwa (Workbox), Vitest + Testing Library, vite-node, ffmpeg-static (dev), Piper (dev, hors npm).

**Spec :** `docs/superpowers/specs/2026-12-21-loup-garou-design.md` (et `2026-11-15-bamboche-design.md` pour la charte et l'architecture générale).

## Global Constraints

- Textes de l'interface en français, avec accents, tutoiement.
- id `loupgarou` ; nom « Loup-Garou » ; routes `/loupgarou` (préparation) et `/loupgarou/partie` ; joueurs min 5, max 20 ; `settings: []`.
- Couleur `--loupgarou: #6C9CFF; --loupgarou-ombre: #3B64C9`, texte nuit dessus ; icône `moon`.
- Rôles : Loup-garou, Villageois, Voyante, Sorcière, Chasseur, Cupidon, Petite fille.
- Loups proposés : 5–7 joueurs → 1, 8–11 → 2, 12–17 → 3, 18–20 → 4.
- Stockage local : `loupgarou:game` (partie en cours), `loupgarou:roles` (rôles spéciaux mémorisés, défaut : les 5).
- Voix : `public/loupgarou/voix/<id>.mp3`, MP3 mono, total < 1,5 Mo, dans le précache ; licence de la voix autorisant la redistribution (pas de NC ni ND), créditée si la licence le demande.
- Un seul élément `<audio>` pour toute l'app.
- Charte : gros boutons, un seul bouton jaune (`pop`) par écran ; **la nuit, aucun bouton jaune ni aplat de couleur vive**.
- Aucune information secrète affichée sans geste, ni hors du rôle que la voix vient de réveiller ; la cause d'une mort n'est jamais affichée en cours de partie.
- Le réglage « Sons et vibrations » ne coupe pas la voix (le narrateur n'utilise pas `lib/feedback`).

## Review Focus

1. **Lecture qui ne finit jamais** (appel entrant, app passée en arrière-plan, fichier tronqué) : la nuit ne reste pas bloquée ; au bout de 20 s sans fin de phrase, l'écran affiche « Le son ne marche pas » et « Réessayer ». → tests Task 3 et Task 10.
2. **Double tap la nuit** (un loup touche deux fois un nom) : le second tap ne traverse pas vers la confirmation et ne valide rien. → test Task 10.
3. **App fermée pendant le tour de la Sorcière**, après « Sauver » mais avant la fin : à la reprise, aucune potion n'est consommée et l'étape se rejoue en entier. → tests Task 7 et Task 8.
4. **Joueurs modifiés dans les réglages pendant la partie** (supprimé, renommé) : la partie garde ses joueurs figés. → test Task 6.
5. **Chasseur dans une chaîne** (Chasseur amoureux empoisonné la nuit, Chasseur sans personne à emporter) : l'ordre des conséquences est le bon et le jeu ne se bloque pas. → tests Task 6 et Task 7.

---

### Task 1 : Phrases de la voix, script de génération et précache

**Files :**
- Create : `src/games/loupgarou/voice/phrases.ts`, `src/games/loupgarou/voice/phrases.test.ts`
- Create : `scripts/loupgarou/voice.ts`, `scripts/loupgarou/voice.test.ts`, `scripts/voix-loupgarou.ts`
- Modify : `package.json` (script `"voix-loupgarou": "vite-node scripts/voix-loupgarou.ts"`), `.gitignore` (`scripts/.piper/`, `scripts/.voix-loupgarou/`), `vite.config.ts`, `README.md`

**Interfaces :**
- Produces :
```ts
// src/games/loupgarou/voice/phrases.ts
export type PhraseId =
  | 'test' | 'nuit-tombe' | 'nuit-reprend'
  | 'cupidon-reveil' | 'cupidon-epaules' | 'cupidon-dort'
  | 'amoureux-reveil' | 'amoureux-dort'
  | 'voyante-reveil' | 'voyante-dort'
  | 'loups-reveil-1' | 'loups-reveil' | 'loups-dort'
  | 'sorciere-reveil' | 'sorciere-dort'
  | 'jour'
  | 'victoire-village' | 'victoire-loups' | 'victoire-amoureux' | 'victoire-personne';
export const PHRASES: Record<PhraseId, string>;
export const PHRASE_IDS: PhraseId[];
export function phraseUrl(id: PhraseId): string; // 'loupgarou/voix/<id>.mp3' (relatif, base './')
export const VOICE_CREDIT: string | null;        // null ici, renseigné en Task 2

// scripts/loupgarou/voice.ts
export const VOICE_BUDGET: number; // 1,5 Mo = 1_572_864 octets
export function ffmpegVoiceArgs(input: string, output: string): string[];
export function budgetReport(sizes: Record<string, number>, budget?: number): { total: number; over: boolean };
```

Textes de départ (le constructeur peut les polir, sans y mettre de prénom ni d'état de partie) :

| id | texte |
|---|---|
| test | Bonsoir ! Si vous m'entendez bien, tout est prêt. |
| nuit-tombe | La nuit tombe sur le village. Tout le monde ferme les yeux. |
| nuit-reprend | La nuit reprend. Tout le monde ferme les yeux. |
| cupidon-reveil | Cupidon, réveille-toi. Choisis les deux amoureux. |
| cupidon-epaules | Va toucher doucement l'épaule des deux amoureux, puis reviens toucher l'écran. |
| cupidon-dort | Cupidon, rendors-toi. |
| amoureux-reveil | Amoureux, réveillez-vous et regardez-vous. Vous êtes liés pour la vie, et pour la mort. |
| amoureux-dort | Amoureux, rendormez-vous. |
| voyante-reveil | Voyante, réveille-toi. Choisis le joueur dont tu veux connaître le rôle. |
| voyante-dort | Voyante, rendors-toi. |
| loups-reveil-1 | Loups-garous, réveillez-vous et reconnaissez-vous. Mettez-vous d'accord en silence, puis désignez votre victime. |
| loups-reveil | Loups-garous, réveillez-vous. Désignez votre victime. |
| loups-dort | Loups-garous, rendormez-vous. |
| sorciere-reveil | Sorcière, réveille-toi. Voici la victime de cette nuit. |
| sorciere-dort | Sorcière, rendors-toi. |
| jour | Le jour se lève. Le village se réveille. |
| victoire-village | Les loups-garous sont vaincus. Le village a gagné ! |
| victoire-loups | Les loups-garous ont dévoré le village. Ils ont gagné ! |
| victoire-amoureux | Seuls les amoureux ont survécu. L'amour a gagné ! |
| victoire-personne | Il n'y a plus personne au village. Personne n'a gagné. |

- [ ] **Step 1 : Écrire les tests qui échouent**

```ts
// src/games/loupgarou/voice/phrases.test.ts
test('les 20 phrases ont un texte', () => {
  expect(PHRASE_IDS).toHaveLength(20);
  for (const id of PHRASE_IDS) expect(PHRASES[id].trim().length).toBeGreaterThan(0);
});
test('url relative au site', () => expect(phraseUrl('jour')).toBe('loupgarou/voix/jour.mp3'));
test('la phrase de la Sorcière ne dépend pas de ses potions', () => {
  expect(PHRASES['sorciere-reveil']).not.toMatch(/potion/i);
});
test('pas de crédit tant que la voix n’est pas choisie, ou un texte non vide', () => {
  expect(VOICE_CREDIT === null || VOICE_CREDIT.trim().length > 0).toBe(true);
});

// scripts/loupgarou/voice.test.ts
test('ffmpegVoiceArgs : mono, 48 kbit/s, volume normalisé, fond de nuit, sortie en dernier', () => {
  const a = ffmpegVoiceArgs('in.wav', 'out.mp3');
  expect(a.at(-1)).toBe('out.mp3');
  expect(a).toEqual(expect.arrayContaining(['-i', 'in.wav', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '48k']));
  expect(a.join(' ')).toMatch(/loudnorm/);
  expect(a.join(' ')).toMatch(/anoisesrc=[^ ]*color=brown/);
});
test('budgetReport', () => {
  expect(VOICE_BUDGET).toBe(1572864);
  expect(budgetReport({ a: 1000, b: 500 }, 2000)).toEqual({ total: 1500, over: false });
  expect(budgetReport({ a: 1500, b: 600 }, 2000)).toEqual({ total: 2100, over: true });
});
```

- [ ] **Step 2 : Lancer les tests et vérifier qu'ils échouent**

Run : `npx vitest run src/games/loupgarou/voice scripts/loupgarou`
Expected : FAIL (modules introuvables).

- [ ] **Step 3 : Écrire `phrases.ts` et `scripts/loupgarou/voice.ts`**

`ffmpegVoiceArgs` : entrée parlée normalisée (`loudnorm=I=-16:TP=-1.5:LRA=11`, comme `scripts/animals/commons.ts`), un peu de silence au début et à la fin (`adelay`/`apad`), mélangée à un bruit brun généré (`-f lavfi -i anoisesrc=color=brown:amplitude=…`, filtré en basses, très bas : on doit à peine l'entendre), durée = celle de la voix, fondu d'entrée et de sortie, puis `-ac 1 -ar 22050 -c:a libmp3lame -b:a 48k`. Le fond de nuit est donc mixé dans chaque fichier : aucun fichier d'ambiance à sourcer.

- [ ] **Step 4 : Écrire le script `scripts/voix-loupgarou.ts`**

Usage (à recopier en tête du fichier, comme `import-animals.ts`) :
- `npm run voix-loupgarou -- [ids…]` : génère les phrases demandées (toutes sans id) avec Piper. Variables d'environnement : `PIPER_BIN` (exécutable), `PIPER_MODEL` (fichier `.onnx`), `PIPER_SPEAKER` facultatif. Texte envoyé sur l'entrée standard de Piper (`--model`, `--output_file scripts/.voix-loupgarou/<id>.wav`), puis ffmpeg (`ffmpeg-static`) avec `ffmpegVoiceArgs`.
- `--sortie <dossier>` : écrit les MP3 ailleurs que `public/loupgarou/voix/` (pour les échantillons de la Task 2).
- `--depuis <dossier>` : n'appelle pas Piper ; prend `<id>.wav`, `<id>.m4a` ou `<id>.mp3` enregistrés à la main dans ce dossier (repli de la spec §7).
- À la fin : taille de chaque fichier du dossier de sortie, total, et `budgetReport` ; avertissement si le total dépasse 1,5 Mo. Sans `PIPER_BIN`/`PIPER_MODEL` (et sans `--depuis`) : message qui renvoie au README, code de sortie 1.

- [ ] **Step 5 : Précache et dossiers ignorés**

Dans `vite.config.ts`, `workbox.globPatterns` devient `['**/*.{js,css,html,svg,png,ico,woff,woff2,json}', 'loupgarou/voix/*.mp3']`, avec un commentaire : « voix du Loup-Garou : petite (< 1,5 Mo), précachée pour jouer hors ligne dès l'installation ». Les MP3 des Cris d'animaux restent hors précache. Ajouter `scripts/.piper/` et `scripts/.voix-loupgarou/` à `.gitignore`.

- [ ] **Step 6 : README, section « Voix du Loup-Garou »**

Installer Piper (binaire Windows/macOS/Linux depuis les releases de `rhasspy/piper`) et une voix française (`huggingface.co/rhasspy/piper-voices`, dossier `fr/fr_FR/`, fichiers `.onnx` et `.onnx.json`, licence à vérifier dans la fiche du modèle) dans `scripts/.piper/` ; lancer `PIPER_BIN=… PIPER_MODEL=… npm run voix-loupgarou` ; remplacer une phrase par sa propre voix (enregistrer `<id>.wav`, puis `npm run voix-loupgarou -- --depuis dossier <id>`) ; budget 1,5 Mo ; les textes sont dans `src/games/loupgarou/voice/phrases.ts`.

- [ ] **Step 7 : Lancer les tests et le build**

Run : `npx vitest run src/games/loupgarou/voice scripts/loupgarou` puis `npm run build`
Expected : PASS ; build sans erreur (pas encore de MP3 : le motif ne trouve rien, ce n'est pas une erreur).

- [ ] **Step 8 : Commit**

```bash
git add src/games/loupgarou/voice scripts/loupgarou scripts/voix-loupgarou.ts package.json .gitignore vite.config.ts README.md
git commit -m "feat(loup-garou): phrases de la voix, script de génération et précache"
```

---

### Task 2 : Génération de la voix (point d'arrêt partenaire)

Les tâches 3 à 11 n'ont pas besoin des fichiers audio (leurs tests simulent le lecteur) : pendant l'attente d'une réponse du partenaire, continuer avec la Task 3 et revenir ici.

**Files :**
- Create : `public/loupgarou/voix/*.mp3` (20 fichiers)
- Modify : `src/games/loupgarou/voice/phrases.ts` (`VOICE_CREDIT`)

**Interfaces :**
- Consumes : `npm run voix-loupgarou` (Task 1), `VOICE_CREDIT`.

- [ ] **Step 1 : Demander au partenaire l'autorisation de télécharger**

Dans le chat, nommer chaque fichier, sa source et sa taille : le binaire Piper pour Windows (`piper_windows_amd64.zip`, releases GitHub de `rhasspy/piper`, ~20 Mo) et deux ou trois voix françaises de `huggingface.co/rhasspy/piper-voices` (`fr/fr_FR/<voix>/medium/`, ~60 Mo chacune), choisies après lecture de leur fiche : seulement des licences qui autorisent la redistribution (pas de NC ni ND). Les ranger dans `scripts/.piper/`. Attendre un oui explicite.

- [ ] **Step 2 : Générer des échantillons**

Pour chaque voix candidate : `npm run voix-loupgarou -- --sortie <scratchpad>/<voix> nuit-tombe voyante-reveil victoire-village`.

- [ ] **Step 3 : Faire écouter et attendre le choix du partenaire**

Envoyer les échantillons (SendUserFile), en indiquant la licence de chaque voix. Si aucune ne convient : proposer d'autres voix libres ; à défaut, le partenaire enregistre les phrases et on passe par `--depuis` (README).

- [ ] **Step 4 : Générer toutes les phrases avec la voix choisie**

Run : `npm run voix-loupgarou`
Expected : 20 fichiers dans `public/loupgarou/voix/`, total affiché < 1,5 Mo, aucun avertissement. Au-dessus : baisser le débit à 40k dans `ffmpegVoiceArgs` (et son test), regénérer.

- [ ] **Step 5 : Crédit**

Si la licence demande une attribution, `VOICE_CREDIT = 'Voix : <nom de la voix> (Piper), licence <licence>'` ; sinon laisser `null`.

- [ ] **Step 6 : Vérifier le précache**

Run : `npm run build` puis `grep -o "loupgarou/voix/[a-z0-9-]*\.mp3" dist/sw.js | sort -u | wc -l`
Expected : `20`.

- [ ] **Step 7 : Commit**

```bash
git add public/loupgarou/voix src/games/loupgarou/voice/phrases.ts
git commit -m "feat(loup-garou): voix enregistrée des 20 phrases"
```

---

### Task 3 : Lecteur audio commun et narrateur

**Files :**
- Create : `src/lib/audioPlayer.ts`, `src/lib/audioPlayer.test.ts`
- Modify : `src/games/animaux/audio.ts` (ne garde que des réexports)
- Create : `src/games/loupgarou/voice/narrator.ts`, `src/games/loupgarou/voice/narrator.test.ts`

**Interfaces :**
- Consumes : `PhraseId`, `phraseUrl` (Task 1).
- Produces :
```ts
// src/lib/audioPlayer.ts — le corps actuel de createAnimalPlayer, plus onEnded
export interface AudioPlayer {
  play(url: string): Promise<void>; // rejette si le navigateur refuse ; à appeler dans un tap la première fois (iOS)
  stop(): void;
  onError(cb: () => void): () => void;
  onEnded(cb: () => void): () => void; // fin de lecture ; renvoie de quoi se désabonner
}
export const LOAD_TIMEOUT_MS = 8000;
export function createAudioPlayer(createAudio?: () => HTMLAudioElement): AudioPlayer;
export function appAudioPlayer(): AudioPlayer; // singleton : un seul <audio> pour toute l'app

// src/games/animaux/audio.ts devient :
export { LOAD_TIMEOUT_MS, createAudioPlayer as createAnimalPlayer, appAudioPlayer as animalPlayer, type AudioPlayer as AnimalPlayer } from '../../lib/audioPlayer';

// src/games/loupgarou/voice/narrator.ts
export type VoiceErrorKind = 'bloque' | 'introuvable' | 'arrete';
export class VoiceError extends Error { constructor(readonly kind: VoiceErrorKind) }
export const PHRASE_TIMEOUT_MS = 20000;
export interface Narrator {
  say(id: PhraseId): Promise<void>; // se résout à la fin de la phrase
  pause(ms: number): Promise<void>;
  stop(): void;                     // coupe le son ; say/pause en cours rejettent VoiceError('arrete')
}
export function createNarrator(player: AudioPlayer, url?: (id: PhraseId) => string): Narrator;
```

- [ ] **Step 1 : Écrire les tests qui échouent**

`src/lib/audioPlayer.test.ts` : reprendre le `fakeAudio` de `src/games/animaux/audio.test.ts`.
```ts
test('onEnded prévient à la fin de la lecture, puis plus après désabonnement', async () => {
  const el = fakeAudio(); const p = createAudioPlayer(() => el as unknown as HTMLAudioElement);
  const cb = vi.fn(); const off = p.onEnded(cb);
  await p.play('a.mp3'); el.dispatchEvent(new Event('ended')); expect(cb).toHaveBeenCalledOnce();
  off(); el.dispatchEvent(new Event('ended')); expect(cb).toHaveBeenCalledOnce();
});
test('appAudioPlayer renvoie toujours le même lecteur', () => expect(appAudioPlayer()).toBe(appAudioPlayer()));
```
`narrator.test.ts`, avec un faux `AudioPlayer` qui garde les `onEnded`/`onError` abonnés et expose `end()`, `fail()`, `refuse()` (le prochain `play` rejette) :

| test | attendu |
|---|---|
| say lit la phrase et se résout à sa fin | `play('loupgarou/voix/jour.mp3')` ; promesse en attente jusqu'à `end()`, puis résolue |
| say rejette si le navigateur refuse | `refuse()` → rejet `{ kind: 'bloque' }` |
| say rejette sur erreur de chargement | `fail()` → rejet `{ kind: 'introuvable' }` |
| say rejette si la phrase ne finit pas en 20 s | faux minuteurs, `PHRASE_TIMEOUT_MS` écoulé sans `end()` → rejet `{ kind: 'introuvable' }` |
| stop coupe tout | `say` et `pause(5000)` en cours → `stop()` → `player.stop` appelé, les deux rejettent `{ kind: 'arrete' }` |
| pause attend la durée demandée | `pause(2500)` : pas résolue à 2 499 ms, résolue à 2 500 ms |

- [ ] **Step 2 : Lancer les tests et vérifier qu'ils échouent**

Run : `npx vitest run src/lib/audioPlayer.test.ts src/games/loupgarou/voice/narrator.test.ts`
Expected : FAIL (modules introuvables).

- [ ] **Step 3 : Implémenter**

Déplacer le code de `src/games/animaux/audio.ts` dans `src/lib/audioPlayer.ts` (renommé), ajouter `onEnded` (écoute de `ended`, même schéma que `onError`), puis réduire `animaux/audio.ts` au réexport ci-dessus. `say` s'abonne à `onEnded`/`onError` pour cet appel seulement et se désabonne dès qu'il se termine ; le délai de 20 s démarre au `play`.

- [ ] **Step 4 : Lancer les tests, dont ceux des Cris d'animaux**

Run : `npx vitest run src/lib/audioPlayer.test.ts src/games/loupgarou/voice src/games/animaux`
Expected : PASS (`animaux/audio.test.ts` et `Play.test.ts` sans modification).

- [ ] **Step 5 : Commit**

```bash
git add src/lib/audioPlayer.ts src/lib/audioPlayer.test.ts src/games/animaux/audio.ts src/games/loupgarou/voice/narrator.ts src/games/loupgarou/voice/narrator.test.ts
git commit -m "feat(loup-garou): lecteur audio commun et narrateur"
```

---

### Task 4 : Écran de distribution commun

**Files :**
- Create : `src/lib/deadTime.ts` (contenu actuel de `src/games/undercover/screens/deadTime.ts`)
- Modify : `src/games/undercover/screens/deadTime.ts` → `export { deadTime } from '../../../lib/deadTime';`
- Create : `src/lib/ui/SecretDeal.svelte`, `src/lib/ui/SecretDeal.test.ts`
- Modify : `src/games/undercover/screens/Deal.svelte` (enveloppe `SecretDeal`) ; `Deal.test.ts` reste inchangé

**Interfaces :**
- Produces :
```ts
// src/lib/deadTime.ts
export function deadTime(ms?: number): (fn: () => void) => () => void;

// src/lib/ui/SecretDeal.svelte — props
{
  color: string;            // ex. 'var(--undercover)'
  name: string;
  revealLabel: string;      // « C'est moi, voir mon mot » / « C'est moi, voir mon rôle »
  secretTitle?: string;
  secretSubtitle?: string;
  doneLabel: string;
  onseen: () => void;
  onquit?: () => void;
  quitTitle?: string;       // défaut 'Quitter la partie ?'
  quitSubtitle?: string;    // défaut 'La partie sera perdue.'
  children?: Snippet;       // contenu secret, sous le titre
}
```
Comportement : exactement celui de l'actuel `Deal.svelte` (temps mort de 400 ms à chaque changement de vue, secret jamais rendu avant le tap, pas de transition de sortie, bouton Quitter seulement sur « Passe le téléphone à », confirmation « Non, on continue » / « Oui, quitter »). L'Undercover passe `quitTitle="Quitter la série ?"` et `quitSubtitle="Les scores seront perdus."`, son mot en `children` (ou Mr White en `secretTitle`/`secretSubtitle` avec `doneLabel="J'ai compris"`).

- [ ] **Step 1 : Écrire les tests qui échouent**

```ts
// src/lib/ui/SecretDeal.test.ts (mêmes faux minuteurs que Deal.test.ts)
test('le secret est caché tant que le joueur ne touche pas', () => {
  render(SecretDeal, { color: 'red', name: 'Léa', revealLabel: "C'est moi, voir mon rôle", secretTitle: 'Voyante', doneLabel: "J'ai retenu", onseen: () => {} });
  expect(screen.getByText('Léa')).toBeInTheDocument();
  expect(screen.queryByText('Voyante')).toBeNull();
});
test('après le temps mort, le tap montre le secret, puis onseen', async () => { /* revealLabel → 'Voyante' visible → "J'ai retenu" → onseen une fois */ });
test('un tap juste au montage est ignoré', async () => { /* comme Deal.test.ts */ });
test('Quitter : titre et sous-titre par défaut', async () => {
  render(SecretDeal, { ..., onquit: () => {} });
  await fireEvent.click(screen.getByRole('button', { name: 'Quitter' }));
  expect(screen.getByText('Quitter la partie ?')).toBeInTheDocument();
  expect(screen.getByText('La partie sera perdue.')).toBeInTheDocument();
});
```

- [ ] **Step 2 : Lancer les tests et vérifier qu'ils échouent**

Run : `npx vitest run src/lib/ui/SecretDeal.test.ts`
Expected : FAIL (composant introuvable).

- [ ] **Step 3 : Écrire `SecretDeal.svelte`, `lib/deadTime.ts`, réécrire `Deal.svelte` par-dessus**

- [ ] **Step 4 : Lancer les tests de l'Undercover et du nouveau composant**

Run : `npx vitest run src/lib/ui/SecretDeal.test.ts src/games/undercover`
Expected : PASS, `Deal.test.ts` compris, sans l'avoir modifié.

- [ ] **Step 5 : Commit**

```bash
git add src/lib/deadTime.ts src/lib/ui/SecretDeal.svelte src/lib/ui/SecretDeal.test.ts src/games/undercover/screens/deadTime.ts src/games/undercover/screens/Deal.svelte
git commit -m "refactor: écran de distribution secrète commun (Undercover, Loup-Garou)"
```

---

### Task 5 : Rôles et composition

**Files :**
- Create : `src/games/loupgarou/logic/roles.ts`, `src/games/loupgarou/logic/composition.ts`, `src/games/loupgarou/logic/composition.test.ts`

**Interfaces :**
- Consumes : `shuffle`, `Rng` (`src/lib/random.ts`), `seq` (`src/lib/test-rng.ts`).
- Produces :
```ts
// roles.ts
export type Role = 'loup' | 'villageois' | 'voyante' | 'sorciere' | 'chasseur' | 'cupidon' | 'petitefille';
export type SpecialRole = Exclude<Role, 'loup' | 'villageois'>;
export const SPECIAL_ROLES: readonly SpecialRole[]; // ['voyante', 'sorciere', 'chasseur', 'cupidon', 'petitefille']
export const ROLE_INFO: Record<Role, { name: string; camp: 'Loups' | 'Village'; power: string }>;

// composition.ts
export interface Composition { wolves: number; specials: SpecialRole[] }
export const MIN_PLAYERS = 5;
export const MAX_PLAYERS = 20;
export function suggestedWolves(n: number): number;
export function maxWolves(n: number): number; // max(1, floor((n - 1) / 2)) : borne du Stepper
export function validateComposition(n: number, c: Composition): { ok: boolean; error: string | null };
export function dealRoles(playerIds: readonly string[], c: Composition, rng?: Rng): Record<string, Role>;
export function compositionSummary(n: number, c: Composition): string;
```

`ROLE_INFO` (texte exact des noms ; pouvoirs à reprendre tels quels ou à peine polis) :

| rôle | name | camp | power |
|---|---|---|---|
| loup | Loup-garou | Loups | Chaque nuit, avec les autres loups, tu choisis une victime. Le jour, fais-toi passer pour un villageois. |
| villageois | Villageois | Village | Tu n'as pas de pouvoir. Démasque les loups-garous et vote contre eux ! |
| voyante | Voyante | Village | Chaque nuit, tu découvres le rôle d'un joueur de ton choix. |
| sorciere | Sorcière | Village | Une potion pour sauver la victime des loups, une potion pour tuer. Une seule fois chacune. |
| chasseur | Chasseur | Village | Quand tu meurs, tu emportes un joueur de ton choix avec toi. |
| cupidon | Cupidon | Village | La première nuit, tu choisis deux amoureux. Si l'un meurt, l'autre aussi. |
| petitefille | Petite fille | Village | Pendant le tour des loups, tu peux entrouvrir les yeux pour les espionner. Ne te fais pas voir ! |

Règles de validation, dans cet ordre (premier message trouvé) : `n < 5` → « Il faut au moins 5 joueurs. » ; `n > 20` → « 20 joueurs maximum. » ; `wolves < 1` → « Il faut au moins un loup. » ; `2 × wolves ≥ n` → « Trop de loups : ils doivent être moins nombreux que les autres joueurs. » ; `wolves + specials > n` → « Trop de rôles pour {n} joueurs : retires-en un. ». `specials` est toujours lu dans l'ordre de `SPECIAL_ROLES`, doublons ignorés.

- [ ] **Step 1 : Écrire les tests qui échouent**

```ts
test.each([[5, 1], [7, 1], [8, 2], [11, 2], [12, 3], [17, 3], [18, 4], [20, 4]])('suggestedWolves(%i) = %i', (n, w) =>
  expect(suggestedWolves(n)).toBe(w));
test.each([[5, 2], [6, 2], [7, 3], [20, 9]])('maxWolves(%i) = %i', (n, w) => expect(maxWolves(n)).toBe(w));
test('nombre de joueurs', () => {
  expect(validateComposition(4, { wolves: 1, specials: [] })).toEqual({ ok: false, error: 'Il faut au moins 5 joueurs.' });
  expect(validateComposition(21, { wolves: 4, specials: [] }).error).toBe('20 joueurs maximum.');
});
test('au moins un loup', () => expect(validateComposition(6, { wolves: 0, specials: [] }).error).toBe('Il faut au moins un loup.'));
test('loups strictement moins nombreux que les autres', () => {
  expect(validateComposition(6, { wolves: 3, specials: [] }).error).toBe('Trop de loups : ils doivent être moins nombreux que les autres joueurs.');
  expect(validateComposition(7, { wolves: 3, specials: [] })).toEqual({ ok: true, error: null });
});
test('trop de rôles', () => {
  expect(validateComposition(5, { wolves: 1, specials: [...SPECIAL_ROLES] }).error).toBe('Trop de rôles pour 5 joueurs : retires-en un.');
  expect(validateComposition(6, { wolves: 1, specials: [...SPECIAL_ROLES] }).ok).toBe(true);
});
test('dealRoles : un rôle par joueur, les bons effectifs', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const roles = dealRoles(ids, { wolves: 2, specials: ['voyante', 'chasseur'] }, seq(0.3, 0.7, 0.1));
  expect(Object.keys(roles).sort()).toEqual(ids);
  const count = (r: Role) => Object.values(roles).filter((x) => x === r).length;
  expect([count('loup'), count('voyante'), count('chasseur'), count('villageois'), count('sorciere')]).toEqual([2, 1, 1, 4, 0]);
});
test('dealRoles dépend du tirage', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
  const c = { wolves: 1, specials: ['voyante'] as SpecialRole[] };
  expect(dealRoles(ids, c, seq(0.1))).not.toEqual(dealRoles(ids, c, seq(0.9)));
});
test('compositionSummary', () => {
  expect(compositionSummary(8, { wolves: 2, specials: ['petitefille', 'voyante', 'sorciere', 'chasseur', 'cupidon'] }))
    .toBe('2 loups · Voyante · Sorcière · Chasseur · Cupidon · Petite fille · 1 villageois');
  expect(compositionSummary(5, { wolves: 1, specials: ['voyante'] })).toBe('1 loup · Voyante · 3 villageois');
  expect(compositionSummary(7, { wolves: 2, specials: [...SPECIAL_ROLES] })).toBe('2 loups · Voyante · Sorcière · Chasseur · Cupidon · Petite fille');
});
```

- [ ] **Step 2 : Lancer les tests et vérifier qu'ils échouent**

Run : `npx vitest run src/games/loupgarou/logic/composition.test.ts`
Expected : FAIL.

- [ ] **Step 3 : Implémenter `roles.ts` et `composition.ts`**

`dealRoles` : mélange les ids, donne `loup` aux `wolves` premiers, puis un rôle spécial chacun (ordre de `SPECIAL_ROLES`), `villageois` au reste.

- [ ] **Step 4 : Lancer les tests et vérifier qu'ils passent**

Run : `npx vitest run src/games/loupgarou/logic/composition.test.ts`
Expected : PASS.

- [ ] **Step 5 : Commit**

```bash
git add src/games/loupgarou/logic/roles.ts src/games/loupgarou/logic/composition.ts src/games/loupgarou/logic/composition.test.ts
git commit -m "feat(loup-garou): rôles et composition"
```

---

### Task 6 : État de partie, morts en chaîne et fin de partie

**Files :**
- Create : `src/games/loupgarou/logic/state.ts`, `src/games/loupgarou/logic/deaths.ts`, `src/games/loupgarou/logic/deaths.test.ts`
- Create : `src/games/loupgarou/logic/fixtures.ts` (aide de test, réutilisée par les tâches suivantes)

**Interfaces :**
- Consumes : `Role`, `Composition`, `dealRoles`, `SPECIAL_ROLES` (Task 5).
- Produces :
```ts
// state.ts
export type Winner = 'village' | 'loups' | 'amoureux' | 'personne';
export type NightStep = 'cupidon' | 'amoureux' | 'voyante' | 'loups' | 'sorciere';
export type DeathCause = 'loups' | 'poison' | 'vote' | 'chagrin' | 'chasseur';
export type Phase = 'deal' | 'ready' | 'night' | 'dawn' | 'event' | 'debate' | 'vote' | 'reveal' | 'end';
export type LgEvent = { kind: 'chagrin'; id: string } | { kind: 'chasseur'; id: string } | { kind: 'tir'; id: string };
export interface NightState {
  number: number;          // 0 avant la première nuit
  steps: NightStep[];      // appels de cette nuit, calculés à son début
  index: number;           // étape en cours ; === steps.length : il ne reste que « le jour se lève »
  seen: string | null;     // cible validée de la Voyante
  victim: string | null;   // victime validée des loups
  saved: boolean;          // potion de vie utilisée cette nuit
  poisoned: string | null; // potion de mort utilisée cette nuit
}
export interface LgState {
  version: 1;
  players: { id: string; name: string }[]; // copie figée, ordre de la liste
  composition: Composition;
  roles: Record<string, Role>;
  lovers: [string, string] | null;
  dead: { id: string; cause: DeathCause }[]; // ordre des morts ; la cause n'est jamais affichée en cours de partie
  potions: { life: boolean; death: boolean };
  phase: Phase;
  dealIndex: number;
  night: NightState;
  dawn: string[];          // morts annoncés au matin, dans l'ordre de la liste des joueurs
  events: LgEvent[];       // conséquences à montrer ; la première est en cours
  eliminated: string | null;
  after: 'debate' | 'ready'; // où aller quand les conséquences sont épuisées et que personne n'a gagné
  winner: Winner | null;
}
export function createGame(players: readonly { id: string; name: string }[], c: Composition, rng?: Rng): LgState;
export function alive(s: LgState): string[]; // ordre de la liste
export function isAlive(s: LgState, id: string): boolean;
export function nameOf(s: LgState, id: string): string;
export function partnerOf(s: LgState, id: string): string | null;
export function isMixedCouple(s: LgState): boolean;

// deaths.ts
export function kill(s: LgState, deaths: { id: string; cause: DeathCause }[]): LgState;
export function winner(s: LgState): Winner | null;

// fixtures.ts (tests seulement)
export function game(roles: Record<string, Role>, extra?: Partial<LgState>): LgState;
// joueurs = clés de roles, nom = id, phase 'debate', night.number 1, reste comme createGame
```

`createGame` : phase `deal`, `dealIndex` 0, `night` = `{ number: 0, steps: [], index: 0, seen: null, victim: null, saved: false, poisoned: null }`, potions `{ life: true, death: true }`, listes vides, `lovers`/`eliminated`/`winner` à `null`, `after: 'debate'`, joueurs et composition copiés.

`kill` traite les morts dans l'ordre donné, avec cet algorithme (un joueur déjà mort est ignoré) :
```
mourir(id, cause) :
  si id n'est pas en vie : rien
  ajouter { id, cause } à dead
  si son amoureux est en vie : ajouter { chagrin, amoureux } à events, puis mourir(amoureux, 'chagrin')
  si id est Chasseur : ajouter { chasseur, id } à events
```

`winner` applique la spec §5.7, dans cet ordre : personne en vie → `personne` ; couple mixte vivant et seuls survivants → `amoureux` ; aucun loup en vie (loup d'un couple mixte compris) → `village` ; loups en vie hors couple mixte ≥ tous les autres en vie → `loups` ; sinon `null`.

- [ ] **Step 1 : Écrire les tests qui échouent**

```ts
test('createGame copie les joueurs : les modifier ensuite ne change pas la partie', () => {
  const list = ['Léa', 'Hugo', 'Tom', 'Zoé', 'Max'].map((name, i) => ({ id: `p${i}`, name }));
  const s = createGame(list, { wolves: 1, specials: ['voyante'] }, seq(0.5));
  list[0].name = 'Autre'; list.pop();
  expect(s.players.map((p) => p.name)).toEqual(['Léa', 'Hugo', 'Tom', 'Zoé', 'Max']);
  expect(s.phase).toBe('deal');
  expect(Object.keys(s.roles)).toHaveLength(5);
});
test('un mort simple', () => {
  const s = kill(game({ a: 'loup', b: 'villageois', c: 'villageois' }), [{ id: 'b', cause: 'loups' }]);
  expect(s.dead).toEqual([{ id: 'b', cause: 'loups' }]); expect(s.events).toEqual([]);
});
test('un amoureux entraîne l’autre', () => {
  const s = kill(game({ a: 'loup', b: 'villageois', c: 'voyante', d: 'villageois' }, { lovers: ['b', 'c'] }), [{ id: 'b', cause: 'loups' }]);
  expect(s.dead).toEqual([{ id: 'b', cause: 'loups' }, { id: 'c', cause: 'chagrin' }]);
  expect(s.events).toEqual([{ kind: 'chagrin', id: 'c' }]);
});
test('Chasseur amoureux empoisonné : chagrin de l’amoureux, puis tir du Chasseur', () => {
  const s = kill(game({ a: 'loup', h: 'chasseur', l: 'villageois', d: 'villageois' }, { lovers: ['h', 'l'] }), [{ id: 'h', cause: 'poison' }]);
  expect(s.events).toEqual([{ kind: 'chagrin', id: 'l' }, { kind: 'chasseur', id: 'h' }]);
});
test('Chasseur mort de chagrin : chagrin, puis son tir', () => {
  const s = kill(game({ a: 'loup', v: 'villageois', h: 'chasseur', d: 'villageois' }, { lovers: ['v', 'h'] }), [{ id: 'v', cause: 'vote' }]);
  expect(s.events).toEqual([{ kind: 'chagrin', id: 'h' }, { kind: 'chasseur', id: 'h' }]);
});
test('un joueur déjà mort est ignoré', () => {
  const s0 = kill(game({ a: 'loup', b: 'villageois', c: 'villageois' }), [{ id: 'b', cause: 'loups' }]);
  expect(kill(s0, [{ id: 'b', cause: 'poison' }]).dead).toHaveLength(1);
});
test('winner : plus personne', () => expect(winner(game({ a: 'loup', b: 'villageois' }, { dead: [{ id: 'a', cause: 'vote' }, { id: 'b', cause: 'chasseur' }] }))).toBe('personne'));
test('winner : couple mixte seuls survivants', () => {
  expect(winner(game({ a: 'loup', b: 'villageois', c: 'villageois' }, { lovers: ['a', 'b'], dead: [{ id: 'c', cause: 'vote' }] }))).toBe('amoureux');
});
test('winner : plus de loup → village', () => expect(winner(game({ a: 'loup', b: 'villageois', c: 'villageois' }, { dead: [{ id: 'a', cause: 'vote' }] }))).toBe('village'));
test('winner : le loup d’un couple mixte en vie empêche la victoire du village', () => {
  expect(winner(game({ a: 'loup', b: 'villageois', c: 'villageois', d: 'loup' }, { lovers: ['a', 'b'], dead: [{ id: 'd', cause: 'vote' }] }))).toBeNull();
});
test('winner : loups ≥ autres → loups', () => {
  expect(winner(game({ a: 'loup', b: 'loup', c: 'villageois', d: 'villageois' }))).toBe('loups');
  expect(winner(game({ a: 'loup', b: 'villageois', c: 'villageois' }))).toBeNull();
});
test('winner : le loup d’un couple mixte ne compte pas avec les loups', () => {
  expect(winner(game({ a: 'loup', b: 'loup', c: 'villageois' }, { lovers: ['b', 'c'] }))).toBeNull();
});
```

- [ ] **Step 2 : Lancer les tests et vérifier qu'ils échouent**

Run : `npx vitest run src/games/loupgarou/logic/deaths.test.ts`
Expected : FAIL.

- [ ] **Step 3 : Implémenter `state.ts`, `deaths.ts`, `fixtures.ts`**

- [ ] **Step 4 : Lancer les tests et vérifier qu'ils passent**

Run : `npx vitest run src/games/loupgarou/logic`
Expected : PASS.

- [ ] **Step 5 : Commit**

```bash
git add src/games/loupgarou/logic/state.ts src/games/loupgarou/logic/deaths.ts src/games/loupgarou/logic/deaths.test.ts src/games/loupgarou/logic/fixtures.ts
git commit -m "feat(loup-garou): état de partie, morts en chaîne et fin de partie"
```

---

### Task 7 : Déroulé : distribution, nuit, jour

**Files :**
- Create : `src/games/loupgarou/logic/flow.ts`, `src/games/loupgarou/logic/flow.test.ts`

**Interfaces :**
- Consumes : Task 6 (`LgState`, `kill`, `winner`, `alive`, `createGame`, `game`), Task 5.
- Produces (chaque fonction renvoie l'état inchangé, même référence, si elle ne s'applique pas — comme l'Undercover) :
```ts
export function seeRole(s: LgState): LgState;                   // deal : dealIndex+1 ; après le dernier → 'ready'
export function nightSteps(s: LgState, nightNumber: number): NightStep[];
export function startNight(s: LgState): LgState;                // 'ready' → 'night', number+1, étapes, index 0, actions remises à zéro
export function currentStep(s: LgState): NightStep | null;      // null si index === steps.length
export function chooseLovers(s: LgState, a: string, b: string): LgState; // étape cupidon, a ≠ b, deux joueurs → lovers (index inchangé)
export function cupidonDone(s: LgState): LgState;               // étape cupidon, lovers choisis → index+1
export function loversDone(s: LgState): LgState;                // étape amoureux → index+1
export function seerTargets(s: LgState): string[];              // en vie, sauf la Voyante
export function seerChoose(s: LgState, id: string): LgState;    // étape voyante → night.seen (index inchangé)
export function seerDone(s: LgState): LgState;                  // étape voyante, seen choisi → index+1
export function wolfTargets(s: LgState): string[];              // en vie et pas loup
export function wolvesChoose(s: LgState, id: string): LgState;  // étape loups → victim, index+1
export function witchTargets(s: LgState): string[];             // en vie, sauf la Sorcière
export function witchDecide(s: LgState, d: { save: boolean; poison: string | null }): LgState; // étape sorcière → potions consommées, index+1
export function endNight(s: LgState): LgState;                  // 'night' et index === steps.length → morts de la nuit, 'dawn' (ou suite)
export function ackDawn(s: LgState): LgState;
export function hunterTargets(s: LgState): string[];            // en vie
export function hunterShoot(s: LgState, id: string): LgState;
export function ackEvent(s: LgState): LgState;
export function toVote(s: LgState): LgState;                    // 'debate' → 'vote'
export function toDebate(s: LgState): LgState;                  // 'vote' → 'debate'
export function eliminate(s: LgState, id: string): LgState;     // 'vote' → mort 'vote', eliminated, after 'ready', 'reveal'
export function skipVote(s: LgState): LgState;                  // « Personne aujourd'hui » : after 'ready', puis suite
export function ackReveal(s: LgState): LgState;
export function replay(s: LgState, rng?: Rng): LgState;         // 'end' → createGame(mêmes joueurs, même composition)
```

Règles à respecter :
- `nightSteps` : `cupidon` puis `amoureux` seulement la nuit 1 si Cupidon est dans la composition ; puis `voyante` si elle est en vie ; `loups` ; `sorciere` si elle est en vie (même sans potion). Rôle absent ou mort : pas d'étape.
- `witchDecide` : `save` ignoré sans potion de vie ; `poison` ignoré sans potion de mort, si c'est elle-même ou un mort. Seule cette fonction consomme des potions.
- `endNight` : morts `[{ victim, 'loups' }]` sauf si `saved`, puis `[{ poisoned, 'poison' }]` ; `dawn` = ceux de ces deux morts réellement tués par cet appel, triés dans l'ordre de la liste des joueurs (les morts de chagrin passent par les `events`) ; `after: 'debate'` ; phase `dawn`.
- Suite commune (`ackDawn`, `ackEvent`, `ackReveal`, `skipVote`) : s'il reste des `events` → `'event'` ; sinon si `winner` → `'end'` avec `winner` ; sinon `after`.
- `ackEvent` : retire l'événement `chagrin` ou `tir` en cours ; sur `chasseur`, seulement si `hunterTargets` est vide (sinon le tir est obligatoire).
- `hunterShoot(id)` (événement en cours `chasseur`, `id` en vie) : retire cet événement, tue `id` (cause `chasseur`) et range les événements ainsi : `[{ tir, id }, …événements créés par ce tir, …événements qui attendaient déjà]`.

- [ ] **Step 1 : Écrire les tests qui échouent**

Aides locales au fichier de test : `five` (5 joueurs `{ id, name }`), `allRoles` (un loup, un joueur par rôle spécial, deux villageois), `atStep(step, night?)` (un `game(allRoles)` en phase `night` dont l'étape en cours est `step`, avec les champs de `night` donnés).

```ts
test('distribution : chacun son tour, puis avant la première nuit', () => {
  let s = createGame(five, { wolves: 1, specials: ['voyante'] }, seq(0.2));
  for (let i = 0; i < 4; i++) s = seeRole(s);
  expect(s.phase).toBe('deal'); expect(s.dealIndex).toBe(4);
  expect(seeRole(s).phase).toBe('ready');
});
test('nuit 1 complète, nuit 2 sans Cupidon', () => {
  const s = game(allRoles, { phase: 'ready', night: { ...game(allRoles).night, number: 0 } });
  expect(nightSteps(s, 1)).toEqual(['cupidon', 'amoureux', 'voyante', 'loups', 'sorciere']);
  expect(nightSteps(s, 2)).toEqual(['voyante', 'loups', 'sorciere']);
});
test('Voyante morte, Cupidon absent : pas appelés', () => { /* nightSteps(…, 1) === ['loups', 'sorciere'] */ });
test('startNight remet les actions à zéro', () => { /* 'ready' → 'night', number 1, index 0, seen/victim/poisoned null, saved false */ });
test('Cupidon : deux joueurs différents, puis C’est fait', () => {
  // chooseLovers(s, 'a', 'a') renvoie s ; cupidonDone sans lovers renvoie s ; chooseLovers('a','b') puis cupidonDone → index 1
});
test('la Voyante ne peut pas se choisir', () => { /* seerTargets sans elle ; seerChoose(s, elle) renvoie s ; seerDone sans seen renvoie s */ });
test('les loups ne peuvent pas désigner un loup', () => {
  // wolfTargets ne contient ni loup ni mort ; wolvesChoose(s, unLoup) renvoie s ; wolvesChoose(s, v) → victim v, index+1
});
test('Sorcière : rien n’est consommé avant sa décision, puis potions consommées', () => {
  const s = atStep('sorciere', { victim: 'v' }); // aide locale : state en nuit, à l'étape demandée
  expect(s.potions).toEqual({ life: true, death: true });
  const t = witchDecide(s, { save: true, poison: 'x' });
  expect(t.potions).toEqual({ life: false, death: false }); expect(t.night.saved).toBe(true); expect(t.night.poisoned).toBe('x');
});
test('Sorcière sans potion de vie : « sauver » ignoré ; ne peut pas s’empoisonner', () => {
  const s = { ...atStep('sorciere', { victim: 'v' }), potions: { life: false, death: true } };
  expect(witchDecide(s, { save: true, poison: null }).night.saved).toBe(false);
  expect(witchDecide(s, { save: false, poison: laSorciere }).night.poisoned).toBeNull();
});
test('la Sorcière peut se sauver elle-même', () => { /* victim = sorcière, save → saved true */ });
test('aube : victime sauvée → personne', () => { /* endNight → dawn [], phase 'dawn' */ });
test('aube : deux morts dans l’ordre de la liste, jamais avec la cause', () => {
  // joueurs a…f ; victim 'e', poisoned 'b' → dawn ['b', 'e']
});
test('Chasseur tué la nuit : il tire après l’annonce', () => {
  // endNight → dawn ['h'] ; ackDawn → 'event' (chasseur h) ; ackEvent renvoie s ; hunterShoot(s,'x') → events[0] = { tir, x } ; ackEvent → 'debate' ou 'end'
});
test('Chasseur sans personne à emporter : on peut continuer', () => { /* hunterTargets vide → ackEvent passe */ });
test('vote : éliminé, rôle révélé, puis la nuit suivante', () => { /* eliminate → 'reveal' ; ackReveal → 'ready' */ });
test('Personne aujourd’hui → nuit suivante', () => { /* skipVote → 'ready' */ });
test('fin de partie dès que le dernier loup meurt', () => { /* eliminate(dernierLoup) ; ackReveal → 'end', winner 'village' */ });
test('Rejouer : mêmes joueurs, même composition, nouvelle distribution', () => { /* replay → phase 'deal', dealIndex 0 */ });
```

- [ ] **Step 2 : Lancer les tests et vérifier qu'ils échouent**

Run : `npx vitest run src/games/loupgarou/logic/flow.test.ts`
Expected : FAIL.

- [ ] **Step 3 : Implémenter `flow.ts`**

- [ ] **Step 4 : Lancer les tests et vérifier qu'ils passent**

Run : `npx vitest run src/games/loupgarou/logic`
Expected : PASS.

- [ ] **Step 5 : Commit**

```bash
git add src/games/loupgarou/logic/flow.ts src/games/loupgarou/logic/flow.test.ts
git commit -m "feat(loup-garou): déroulé de la distribution, de la nuit et du jour"
```

---

### Task 8 : Sauvegarde, reprise et rôles mémorisés

**Files :**
- Create : `src/games/loupgarou/session.ts`, `src/games/loupgarou/session.test.ts`, `src/games/loupgarou/setup.ts`, `src/games/loupgarou/setup.test.ts`

**Interfaces :**
- Consumes : `LgState`, `alive` (Task 6), `SPECIAL_ROLES`, `SpecialRole` (Task 5), `save`/`load`/`remove`, `setActiveGame`, `navigate`.
- Produces :
```ts
// session.ts
export const lgGame: Writable<LgState | null>;  // sauvegardé sous 'loupgarou:game' à chaque changement
export function startLoupGarou(s: LgState): void; // + setActiveGame('loupgarou') + navigate('/loupgarou/partie')
export function loadSavedLoupGarou(): LgState | null;
export function abandonLoupGarou(): void;
export function resumeLines(s: LgState): string[];

// setup.ts
export const lgSpecials: Writable<SpecialRole[]>; // 'loupgarou:roles', défaut [...SPECIAL_ROLES], valeurs inconnues filtrées
```

`loadSavedLoupGarou` renvoie `null` si : `version !== 1`, phase inconnue, `players` absent ou mal formé, un joueur sans rôle connu, `composition`/`night`/`potions` mal formés, `events` ou `dead` pas des tableaux, `deal` avec `dealIndex` hors de `[0, players.length)`, `night` avec `index` hors de `[0, steps.length]`.

`resumeLines` (accord : « 1 joueur » / « N joueurs ») :
- `deal` → `['Loup-Garou · Distribution des rôles', '6 joueurs']`
- `ready` avec `night.number === 0` → `['Loup-Garou · Avant la première nuit', '6 joueurs en vie']`
- `night` → `['Loup-Garou · Nuit 2', '5 joueurs en vie']`
- `dawn`, `event`, `debate`, `vote`, `reveal`, `ready` (après un jour) → `['Loup-Garou · Jour 2', '4 joueurs en vie']`
- `end` → `['Loup-Garou · Partie terminée']`

- [ ] **Step 1 : Écrire les tests qui échouent**

Aides locales : `s0` (un `createGame` à 6 joueurs), `atSorciere` (une partie en nuit 1, étape `sorciere`, victime choisie), `cassés` (liste `[libellé, (s) => état abîmé]` couvrant chaque cas de refus ci-dessus).

```ts
test('startLoupGarou sauvegarde, marque le jeu actif et ouvre la partie', () => {
  startLoupGarou(s0);
  expect(JSON.parse(localStorage.getItem('bamboche:v1:loupgarou:game')!).version).toBe(1);
  expect(getActiveGame()).toEqual({ gameId: 'loupgarou' });
  expect(get(route).path).toBe('/loupgarou/partie');
});
test('une partie interrompue au tour de la Sorcière se recharge sans potion consommée', () => {
  startLoupGarou(atSorciere); lgGame.set(null);
  const s = loadSavedLoupGarou()!;
  expect(s.phase).toBe('night'); expect(currentStep(s)).toBe('sorciere'); expect(s.potions).toEqual({ life: true, death: true });
});
test.each(cassés)('état illisible ignoré : %s', (_label, mutate) => { /* save('loupgarou:game', mutate(valide)) ; expect(loadSavedLoupGarou()).toBeNull() */ });
test('abandon efface la partie et le jeu actif', () => { /* … */ });
test('resumeLines', () => { /* les 5 cas ci-dessus */ });
test('rôles mémorisés : défaut, filtrage, persistance', () => {
  // valeur absente → les 5 ; ['voyante', 'inconnu'] → ['voyante'] ; valeur non tableau → les 5 ;
  // lgSpecials.set(['sorciere']) → localStorage 'bamboche:v1:loupgarou:roles' = ["sorciere"]
});
```
(`setup.test.ts` réimporte le module après avoir écrit le stockage : `vi.resetModules()` puis `await import('./setup')`.)

- [ ] **Step 2 : Lancer les tests et vérifier qu'ils échouent**

Run : `npx vitest run src/games/loupgarou/session.test.ts src/games/loupgarou/setup.test.ts`
Expected : FAIL.

- [ ] **Step 3 : Implémenter `session.ts` et `setup.ts`** (calqués sur `src/games/undercover/session.ts` et `setup.ts`)

- [ ] **Step 4 : Lancer les tests et vérifier qu'ils passent**

Run : `npx vitest run src/games/loupgarou`
Expected : PASS.

- [ ] **Step 5 : Commit**

```bash
git add src/games/loupgarou/session.ts src/games/loupgarou/session.test.ts src/games/loupgarou/setup.ts src/games/loupgarou/setup.test.ts
git commit -m "feat(loup-garou): sauvegarde, reprise et rôles mémorisés"
```

---

### Task 9 : Module, couleur, icône et écran de préparation

**Files :**
- Modify : `src/games/types.ts` (`GameColor` + `'loupgarou'`), `src/lib/theme/tokens.css`, `src/lib/ui/BigButton.svelte` (`.v-loupgarou`), `src/lib/ui/icons.ts` (`moon`), `docs/superpowers/specs/2026-11-15-bamboche-design.md` (§6, couleur Loup-Garou)
- Create : `src/games/loupgarou/module.ts` ; Modify : `src/games/registry.ts`, `src/games/registry.test.ts`
- Create : `src/games/loupgarou/screens/Setup.svelte`, `src/games/loupgarou/screens/Setup.test.ts`, `src/games/loupgarou/LoupGarouApp.svelte`
- Modify : `src/App.svelte` (route `/loupgarou`)

**Interfaces :**
- Consumes : `suggestedWolves`, `maxWolves`, `validateComposition`, `compositionSummary`, `ROLE_INFO`, `SPECIAL_ROLES` (Task 5) ; `createGame` (Task 6) ; `startLoupGarou`, `lgSpecials` (Task 8) ; `VOICE_CREDIT` (Task 1) ; `players`, `Screen`, `Stepper`, `Switch`, `BigButton`.
- Produces :
```ts
// module.ts
export const loupgarou: GameModule; // { id: 'loupgarou', name: 'Loup-Garou', color: 'loupgarou', icon: 'moon',
                                    //   players: { min: 5, max: 20 }, status: 'bientot', settings: [], route: '/loupgarou' }
// Setup.svelte props
{ onstart: (wolves: number) => void; onback: () => void }
// LoupGarouApp.svelte props
{ onhome: () => void } // onstart(w) → startLoupGarou(createGame(get(players), { wolves: w, specials: get(lgSpecials) }))
```
Le statut reste `bientot` jusqu'à la Task 12. Icône `moon` : croissant au trait, par ex. `{ d: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z' }`. Ordre de l'accueil : `[timeup, blindtest, undercover, loupgarou, animaux, scores]`.

Écran « Qui joue ? » (calqué sur `undercover/screens/Setup.svelte`) : liste des joueurs de la soirée + « Configurer les joueurs » (`navigate('/joueurs', { retour: '/loupgarou' })`) ; ligne « Loups-garous » avec `Stepper` (valeur de départ `suggestedWolves(n)`, min 1, max `maxWolves(n)`) ; un `Switch` par rôle de `SPECIAL_ROLES` (libellé `ROLE_INFO[r].name`, description `ROLE_INFO[r].power`) lié à `lgSpecials` ; résumé `compositionSummary` quand la composition est valide ; `VOICE_CREDIT` en petit sous le résumé s'il n'est pas `null` ; en pied, l'erreur de `validateComposition` et le bouton jaune « Lancer », désactivé si invalide.

- [ ] **Step 1 : Écrire les tests qui échouent**

```ts
// registry.test.ts : nouvel ordre, et
test('Loup-Garou : route /loupgarou, 5 à 20 joueurs, couleur et icône', () => {
  expect(gameById('loupgarou')).toMatchObject({ name: 'Loup-Garou', color: 'loupgarou', icon: 'moon',
    players: { min: 5, max: 20 }, route: '/loupgarou', settings: [] });
});
// Setup.test.ts
const setPlayers = (n: number) => players.set(Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `J${i}` })));
test('8 joueurs : 2 loups proposés, tous les rôles, Lancer actif', async () => {
  setPlayers(8); lgSpecials.set([...SPECIAL_ROLES]); const onstart = vi.fn();
  render(Setup, { onstart, onback: () => {} });
  expect(screen.getByText('2 loups · Voyante · Sorcière · Chasseur · Cupidon · Petite fille · 1 villageois')).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: /Lancer/ }));
  expect(onstart).toHaveBeenCalledWith(2);
});
test('5 joueurs avec tous les rôles : message, puis retirer la Petite fille débloque', async () => {
  setPlayers(5); lgSpecials.set([...SPECIAL_ROLES]);
  render(Setup, { onstart: () => {}, onback: () => {} });
  expect(screen.getByText('Trop de rôles pour 5 joueurs : retires-en un.')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Lancer/ })).toBeDisabled();
  await fireEvent.click(screen.getByRole('switch', { name: 'Petite fille' }));
  expect(screen.getByRole('button', { name: /Lancer/ })).toBeEnabled();
  expect(get(lgSpecials)).not.toContain('petitefille');
});
test('4 joueurs : il en faut 5', () => { setPlayers(4); render(…); expect(screen.getByText('Il faut au moins 5 joueurs.')).toBeInTheDocument(); });
```

- [ ] **Step 2 : Lancer les tests et vérifier qu'ils échouent**

Run : `npx vitest run src/games/registry.test.ts src/games/loupgarou/screens/Setup.test.ts`
Expected : FAIL.

- [ ] **Step 3 : Implémenter** (couleur, bouton, icône, module, registre, Setup, LoupGarouApp, route `/loupgarou` → `<LoupGarouApp onhome={() => navigate('/')} />` dans `App.svelte`, ligne Loup-Garou au §6 du spec général)

- [ ] **Step 4 : Lancer les tests et la vérification des types**

Run : `npx vitest run src/games src/lib` puis `npm run check`
Expected : PASS, 0 erreur.

- [ ] **Step 5 : Commit**

```bash
git add src/games/types.ts src/lib/theme/tokens.css src/lib/ui/BigButton.svelte src/lib/ui/icons.ts docs/superpowers/specs/2026-11-15-bamboche-design.md src/games/loupgarou/module.ts src/games/registry.ts src/games/registry.test.ts src/games/loupgarou/screens/Setup.svelte src/games/loupgarou/screens/Setup.test.ts src/games/loupgarou/LoupGarouApp.svelte src/App.svelte
git commit -m "feat(loup-garou): module, couleur, icône et écran de préparation"
```

---

### Task 10 : Écrans de nuit

**Files :**
- Create : `src/games/loupgarou/voice/cues.ts`, `src/games/loupgarou/voice/cues.test.ts`
- Create : `src/games/loupgarou/screens/night/NightFrame.svelte`, `NightPick.svelte`, `WitchStep.svelte`, `Night.svelte`
- Create : `src/games/loupgarou/screens/night/NightPick.test.ts`, `WitchStep.test.ts`, `Night.test.ts`

**Interfaces :**
- Consumes : `Narrator`, `VoiceError` (Task 3) ; `PhraseId` (Task 1) ; Task 7 (`currentStep`, `chooseLovers`, `cupidonDone`, `loversDone`, `seerTargets`, `seerChoose`, `seerDone`, `wolfTargets`, `wolvesChoose`, `witchTargets`, `witchDecide`, `endNight`) ; `ROLE_INFO` ; `deadTime` (Task 4).
- Produces :
```ts
// cues.ts
export const LOVERS_MS = 8000;
export const GAP_MS = 2500;
export function wakePhrase(step: NightStep, nightNumber: number): PhraseId; // 'loups' nuit 1 → 'loups-reveil-1'
export function sleepPhrase(step: NightStep): PhraseId;
export function victoryPhrase(w: Winner): PhraseId;

// NightFrame.svelte : fond noir, petit bouton pause discret en haut (IconButton 'pause', label 'Pause')
{ onpause?: () => void; children?: Snippet }
// NightPick.svelte : choisir 1 ou 2 noms, puis confirmer
{ title: string; candidates: { id: string; name: string }[]; count?: 1 | 2; extra?: { label: string; onpick: () => void }; onconfirm: (ids: string[]) => void }
// WitchStep.svelte
{ victimName: string | null; life: boolean; death: boolean; candidates: { id: string; name: string }[];
  ondone: (d: { save: boolean; poison: string | null }) => void }
// Night.svelte
{ s: LgState; narrator: Narrator; opening: Promise<void> | null; onapply: (f: (x: LgState) => LgState) => void; onpause: () => void }
```

Style de nuit (fixé) : fond `#000` ; texte `var(--texte-doux)` à 75 % d'opacité ; touches de noms : fond `#120A26`, bordure `2px solid var(--ligne)`, texte `var(--texte-doux)`, hauteur ≥ 64 px ; confirmation en `BigButton variant="secondary"`. Jamais de `variant="pop"` ni d'aplat de couleur vive. Entre deux appels et pendant que la voix parle : écran entièrement noir, sans texte ni nom (seul le bouton pause reste).

`NightPick` : vue liste (taper un nom ; avec `count: 2`, taper deux noms, un second tap sur un nom le retire) → vue confirmation « Tom ? » ou « Tom et Léa ? » avec « Valider » et « Changer ». Nouveau `deadTime()` à chaque changement de vue. `extra` ajoute une touche secondaire sous la liste (la Sorcière : « Personne »).

`WitchStep` : « Les loups ont choisi Tom. » puis, avec la potion de vie : « La sauver ? » « Sauver » / « Non » ; sans : rien à décider. Ensuite, avec la potion de mort : `NightPick` « Tuer quelqu'un ? » avec `extra` « Personne » ; sans : rien. Sans aucune potion : « Tu n'as plus de potion » et « OK ». `ondone` une seule fois, à la toute fin.

`Night` (boucle asynchrone ; elle relit `s` à chaque tour, et `onapply` fait avancer l'état) :
```
départ :
  si opening ≠ null : attendre opening (« la nuit tombe », lancée dans le tap de « Lancer la nuit »)
  sinon : afficher la porte « Reprendre la nuit » ; son tap appelle narrator.say('nuit-reprend')
          sans rien attendre avant (iOS), puis la boucle attend cette promesse
boucle :
  étape = currentStep(s)
  si null : say('jour') ; onapply(endNight) ; fin
  say(wakePhrase(étape, s.night.number))
  amoureux : pause(LOVERS_MS) ; onapply(loversDone)
  cupidon  : si pas de lovers : NightPick count 2 sur tous les joueurs → onapply(chooseLovers) ;
             écran noir ; say('cupidon-epaules') ; touche « C'est fait » → onapply(cupidonDone)
  voyante  : si pas de seen : NightPick sur seerTargets → onapply(seerChoose) ;
             vision « Tom est » + nom du rôle en grand, touche « J'ai vu » → onapply(seerDone)
  loups    : NightPick sur wolfTargets → onapply(wolvesChoose)
  sorciere : WitchStep → onapply(witchDecide)
  écran noir aussitôt ; say(sleepPhrase(étape)) ; pause(GAP_MS) ; tour suivant
erreur VoiceError 'bloque' ou 'introuvable' : « Le son ne marche pas » + touche « Réessayer »
  (même geste que la porte : say('nuit-reprend') dans le tap, puis l'étape en cours reprend à sa phrase de réveil)
erreur 'arrete' : rien (pause ou sortie)
```

- [ ] **Step 1 : Écrire les tests qui échouent**

`Night.test.ts` utilise un faux narrateur dont chaque `say` renvoie une promesse que le test résout (`finish()`) ou rejette (`failNext(kind)`), avec `calls: PhraseId[]`, et un harnais qui applique `onapply` et refait le rendu (`rerender({ s })`).
```ts
// cues.test.ts
test('phrases des étapes', () => {
  expect(wakePhrase('loups', 1)).toBe('loups-reveil-1'); expect(wakePhrase('loups', 2)).toBe('loups-reveil');
  expect(sleepPhrase('amoureux')).toBe('amoureux-dort'); expect(victoryPhrase('amoureux')).toBe('victoire-amoureux');
});
// NightPick.test.ts
test('un tap au montage est ignoré, la confirmation ne se valide pas au double tap', async () => {
  // tap sur 'Tom' tout de suite → pas de confirmation ; après 1000 ms → « Tom ? » ;
  // tap immédiat sur « Valider » → onconfirm non appelé ; après 1000 ms → onconfirm(['t'])
});
test('deux noms pour Cupidon', async () => { /* count 2 : Tom puis Léa → « Tom et Léa ? » → onconfirm(['t', 'l']) */ });
// WitchStep.test.ts
test('sans potion : « Tu n’as plus de potion », OK → ondone({ save: false, poison: null })', async () => {});
test('sauver puis personne', async () => { /* « Sauver » → « Personne » → ondone({ save: true, poison: null }) une fois */ });
test('ne pas sauver, tuer Max', async () => { /* « Non » → Max → Valider → ondone({ save: false, poison: 'm' }) */ });
// Night.test.ts
test('pendant la phrase de réveil, l’écran est noir : aucun nom', async () => {
  // étape voyante, opening résolu → calls === ['voyante-reveil'] ; aucun nom de joueur dans le document
});
test('la Voyante choisit, voit le rôle, puis écran noir avant « rendors-toi »', async () => {
  // finish() → noms visibles sauf la Voyante → Tom → Valider → 'Loup-garou' visible → « J'ai vu »
  // → 'Loup-garou' absent tout de suite, et calls se termine par 'voyante-dort'
});
test('les loups ne voient pas les loups dans la liste', async () => {});
test('Cupidon : deux amoureux, « va toucher les épaules », puis C’est fait', async () => {});
test('amoureux : pause de 8 s sans rien à l’écran, puis étape suivante', async () => { /* narrator.pause appelé avec LOVERS_MS */ });
test('fin de nuit : « le jour se lève » puis aube', async () => { /* index === steps.length → calls ['jour'] → finish → s.phase === 'dawn' */ });
test('reprise : porte « Reprendre la nuit », aucune info, « nuit-reprend » lancée pendant le tap', async () => {
  // opening null → bouton visible, aucun nom ; click → calls[0] === 'nuit-reprend' juste après le click (avant tout await)
});
test('reprise après le choix de la Voyante : la vision ne revient qu’après « voyante-reveil »', async () => {});
test('son bloqué : « Le son ne marche pas » puis Réessayer relance', async () => {
  // failNext('bloque') → texte visible ; click « Réessayer » → 'nuit-reprend' appelé
});
test('aucun bouton jaune la nuit', async () => { /* à chaque vue testée : container.querySelector('.v-pop') === null */ });
```

- [ ] **Step 2 : Lancer les tests et vérifier qu'ils échouent**

Run : `npx vitest run src/games/loupgarou/voice/cues.test.ts src/games/loupgarou/screens/night`
Expected : FAIL.

- [ ] **Step 3 : Implémenter `cues.ts`, `NightFrame`, `NightPick`, `WitchStep`, `Night`**

- [ ] **Step 4 : Lancer les tests et vérifier qu'ils passent**

Run : `npx vitest run src/games/loupgarou` puis `npm run check`
Expected : PASS, 0 erreur.

- [ ] **Step 5 : Commit**

```bash
git add src/games/loupgarou/voice/cues.ts src/games/loupgarou/voice/cues.test.ts src/games/loupgarou/screens/night
git commit -m "feat(loup-garou): écrans de nuit menés par la voix"
```

---

### Task 11 : Écrans de jour et de fin

**Files :**
- Create : `src/games/loupgarou/screens/RoleCard.svelte`, `Ready.svelte`, `Dawn.svelte`, `EventScreen.svelte`, `Debate.svelte`, `Vote.svelte`, `Reveal.svelte`, `GameEnd.svelte`
- Create : `src/games/loupgarou/screens/Ready.test.ts`, `Dawn.test.ts`, `EventScreen.test.ts`, `Vote.test.ts`, `GameEnd.test.ts`

**Interfaces :**
- Consumes : `Role`, `ROLE_INFO` (Task 5) ; `LgEvent`, `Winner` (Task 6) ; `deadTime` ; `Screen`, `BigButton`, `IconButton`, `TransitionScreen`.
- Produces (props) :
```ts
RoleCard:    { role: Role; partnerName?: string | null }   // contenu secret de SecretDeal : « Camp : Village » + ligne d'amoureux
Ready:       { first: boolean; testing: 'idle' | 'playing' | 'bloque'; ontest: () => void; onlaunch: () => void; onpause: () => void }
Dawn:        { deaths: { id: string; name: string; role: Role }[]; oncontinue: () => void }
EventScreen: { event: LgEvent; name: string; role: Role; partnerName: string | null; targets: { id: string; name: string }[];
               onack: () => void; onshoot: (id: string) => void }
Debate:      { day: number; alive: { id: string; name: string }[]; onvote: () => void; onpause: () => void }
Vote:        { candidates: { id: string; name: string }[]; onconfirm: (id: string) => void; onnone: () => void; onback: () => void; onpause: () => void }
Reveal:      { name: string; role: Role; oncontinue: () => void }
GameEnd:     { winner: Winner; players: { id: string; name: string; role: Role; alive: boolean; lover: boolean }[];
               onreplay: () => void; onhome: () => void }
```
Tous ces écrans prennent la couleur `loupgarou` (`Screen color="loupgarou"` ou `TransitionScreen color="var(--loupgarou)"`). Textes fixés :
- `RoleCard` : « Camp : {camp} » ; avec `partnerName` : « Tu es amoureux de {partnerName}. Si l'un meurt, l'autre aussi. Si vous êtes les deux derniers en vie, vous gagnez ensemble. »
- `Ready` : `first` → titre « Posez le téléphone au milieu », texte « Montez le son : c'est la voix qui mène la nuit. », bouton secondaire « Tester le son », bouton jaune « Lancer la nuit » ; sinon titre « La nuit va tomber », bouton jaune « Lancer la nuit ». `testing: 'bloque'` → « Le son ne marche pas : vérifie le volume et réessaie. »
- `Dawn` : surtitre « Le village se réveille » ; 0 mort → « Personne n'est mort cette nuit » ; 1 → « Cette nuit, Tom est mort » ; 2 → « Cette nuit, Tom et Léa sont morts » ; une ligne par mort « Tom était Voyante » (`ROLE_INFO[role].name`) ; bouton « Continuer ». Pas de prop de cause.
- `EventScreen` : `chagrin` → « Léa meurt de chagrin », « Léa et Tom étaient amoureux. », « Léa était Voyante », « Continuer » ; `tir` → « Le Chasseur emporte Tom », « Tom était Loup-garou », « Continuer » ; `chasseur` → « Tom était le Chasseur », « Qui emportes-tu avec toi ? », grille de `targets`, confirmation « Emporter Max ? » « Oui » / « Non » → `onshoot` ; `targets` vide → « Il n'y a plus personne à emporter. » + « Continuer » → `onack`.
- `Debate` : titre « Jour {day} », « Débattez, puis votez à voix haute. », liste des vivants, bouton jaune « Passer au vote ».
- `Vote` : comme `undercover/screens/Vote.svelte` (« Qui est éliminé ? », confirmation « Éliminer Tom ? »), plus une touche secondaire « Personne aujourd'hui » → `onnone`.
- `Reveal` : « Tom était… » puis le nom du rôle en grand, « Continuer ».
- `GameEnd` : titre selon `winner` — « Le village a gagné ! », « Les loups-garous ont gagné ! », « Les amoureux ont gagné ! », « Personne n'a gagné » ; chaque joueur avec son rôle, les amoureux marqués « amoureux », les morts atténués ; bouton jaune « Rejouer », secondaire « Accueil ».

- [ ] **Step 1 : Écrire les tests qui échouent**

```ts
// Dawn.test.ts
test('personne', () => { render(Dawn, { deaths: [], oncontinue: () => {} }); expect(screen.getByText("Personne n'est mort cette nuit")).toBeInTheDocument(); });
test('deux morts, dans l’ordre reçu, avec leur rôle', () => {
  render(Dawn, { deaths: [{ id: 'b', name: 'Léa', role: 'voyante' }, { id: 'e', name: 'Tom', role: 'villageois' }], oncontinue: () => {} });
  expect(screen.getByText('Cette nuit, Léa et Tom sont morts')).toBeInTheDocument();
  expect(screen.getByText('Léa était Voyante')).toBeInTheDocument();
});
// EventScreen.test.ts
test('chagrin', () => { /* textes ci-dessus */ });
test('Chasseur : choisir, confirmer, onshoot', async () => { /* Max → « Emporter Max ? » → Oui → onshoot('m') */ });
test('Chasseur sans cible : Continuer → onack', async () => {});
// Vote.test.ts
test('Personne aujourd’hui', async () => { /* click → onnone une fois */ });
test('éliminer après confirmation', async () => { /* Tom → « Éliminer Tom ? » → Oui → onconfirm('t') */ });
// Ready.test.ts
test('première nuit : Tester le son et Lancer la nuit', async () => { /* ontest, onlaunch appelés */ });
test('son bloqué au test', () => { /* testing 'bloque' → message */ });
// GameEnd.test.ts
test.each([['village', 'Le village a gagné !'], ['loups', 'Les loups-garous ont gagné !'], ['amoureux', 'Les amoureux ont gagné !'], ['personne', "Personne n'a gagné"]])('%s', (w, title) => {});
test('rôles de tous, amoureux marqués, Rejouer', async () => {});
```

- [ ] **Step 2 : Lancer les tests et vérifier qu'ils échouent**

Run : `npx vitest run src/games/loupgarou/screens --exclude "**/night/**"`
Expected : FAIL.

- [ ] **Step 3 : Implémenter les huit écrans**

- [ ] **Step 4 : Lancer les tests et vérifier qu'ils passent**

Run : `npx vitest run src/games/loupgarou` puis `npm run check`
Expected : PASS, 0 erreur.

- [ ] **Step 5 : Commit**

```bash
git add src/games/loupgarou/screens/RoleCard.svelte src/games/loupgarou/screens/Ready.svelte src/games/loupgarou/screens/Dawn.svelte src/games/loupgarou/screens/EventScreen.svelte src/games/loupgarou/screens/Debate.svelte src/games/loupgarou/screens/Vote.svelte src/games/loupgarou/screens/Reveal.svelte src/games/loupgarou/screens/GameEnd.svelte src/games/loupgarou/screens/*.test.ts
git commit -m "feat(loup-garou): écrans de jour et de fin"
```

---

### Task 12 : Partie complète, pause, reprise et mise en service

**Files :**
- Create : `src/games/loupgarou/Play.svelte`, `src/games/loupgarou/Play.test.ts`, `src/games/loupgarou/screens/PauseSheet.svelte`, `src/games/loupgarou/screens/PauseSheet.test.ts`
- Modify : `src/App.svelte` (route `/loupgarou/partie`, reprise dans `resumeOffer`), `src/App.test.ts`, `src/games/loupgarou/module.ts` (`status: 'disponible'`), `src/games/registry.test.ts`, `README.md`

**Interfaces :**
- Consumes : tout ce qui précède ; `appAudioPlayer` (Task 3) ; `keepAwake`/`releaseAwake` ; `SecretDeal` (Task 4).
- Produces :
```ts
// PauseSheet.svelte props
{ night: boolean; candidates: { id: string; name: string }[]; onresume: () => void; onreveal: (id: string) => void; onquit: () => void }
```

`Play.svelte` (calqué sur `undercover/Play.svelte`) :
- Au montage : état du store, sinon `loadSavedLoupGarou()`, sinon `navigate('/')` ; `keepAwake()` / `releaseAwake()` ; `narrator = createNarrator(appAudioPlayer())`.
- État local jamais sauvegardé : `paused`, `peeking` (id), `opening: Promise<void> | null`, `nightKey`, `testing`.
- `deal` → `{#key id}` `SecretDeal` couleur `var(--loupgarou)`, `revealLabel="C'est moi, voir mon rôle"`, `secretTitle`/`secretSubtitle` = nom et pouvoir du rôle, `RoleCard` en contenu, `doneLabel="J'ai retenu"`, `onseen` → `seeRole`, `onquit` → quitter.
- `peeking` → même écran avec `partnerName` (amoureux) et `doneLabel="C'est bon"`, retour sans changer l'état.
- `ready` → `Ready` (`first` = `night.number === 0`) ; « Tester le son » : `testing = 'playing'`, `narrator.say('test')` → `'idle'`, ou `'bloque'` en cas d'erreur ; « Lancer la nuit » : **dans le tap**, `opening = narrator.say('nuit-tombe')`, puis `apply(startNight)`.
- `night` → `{#key nightKey}` `Night` ; pause : `narrator.stop()`, `paused = true` ; reprendre : `opening = null`, `nightKey++` (porte « Reprendre la nuit »).
- `dawn` → `Dawn` (morts de `s.dawn`) ; `event` → `EventScreen` (`targets` = `hunterTargets`) ; `debate` → `Debate` ; `vote` → `Vote` (`onnone` → `skipVote`) ; `reveal` → `Reveal` ; `end` → `GameEnd`, et à l'arrivée en `end` pendant la session (pas à la reprise) `narrator.say(victoryPhrase(winner)).catch(() => {})` ; « Rejouer » → `apply(replay)` ; « Accueil » → quitter.
- Pause disponible en `ready`, `night`, `debate`, `vote` ; `PauseSheet` avec `night` vrai en phase `night` : seulement « Reprendre » et « Quitter la partie » ; le jour, en plus « Revoir mon rôle » (choisir son nom parmi les vivants → `peeking`).
- Quitter : `narrator.stop()`, `abandonLoupGarou()`, `navigate('/')`.

`App.svelte` : route `/loupgarou/partie` → `<LoupGarouPlay />` ; dans `resumeOffer`, `gameId === 'loupgarou'` → `{ game: gameById('loupgarou')!, lines: resumeLines(s), route: '/loupgarou/partie', abandon: abandonLoupGarou }`.

- [ ] **Step 1 : Écrire les tests qui échouent**

```ts
// Play.test.ts — vi.mock('./voice/narrator', …) : createNarrator renvoie un faux dont say/pause se résolvent tout de suite
test('distribution : rôle caché jusqu’au tap, puis joueur suivant', async () => {});
test('reprise pendant la distribution : « Passe le téléphone à » le joueur en cours, aucun rôle affiché', () => {
  lgGame.set({ ...s0, dealIndex: 2 }); render(Play);
  expect(screen.getByText(s0.players[2].name)).toBeInTheDocument();
  for (const r of Object.values(ROLE_INFO)) expect(screen.queryByText(r.name)).toBeNull();
});
test('reprise la nuit : porte « Reprendre la nuit », aucun nom', () => {});
test('Lancer la nuit lance « nuit-tombe » dans le tap', async () => { /* say appelé avec 'nuit-tombe' avant que la phase passe à 'night' */ });
test('fin : Rejouer relance la distribution avec les mêmes joueurs', async () => {});
// PauseSheet.test.ts
test('la nuit : pas de « Revoir mon rôle »', () => {});
test('le jour : Revoir mon rôle → choisir son nom → onreveal', async () => {});
test('Quitter demande confirmation', async () => {});
// App.test.ts
test('une partie de Loup-Garou sauvegardée est proposée sur l’accueil', async () => {
  // startLoupGarou(état en nuit 2) ; navigate('/') → « Une partie est en cours » et « Loup-Garou · Nuit 2 »
});
// registry.test.ts : statut 'disponible'
```

- [ ] **Step 2 : Lancer les tests et vérifier qu'ils échouent**

Run : `npx vitest run src/games/loupgarou src/App.test.ts src/games/registry.test.ts`
Expected : FAIL.

- [ ] **Step 3 : Implémenter `Play.svelte`, `PauseSheet.svelte`, le branchement dans `App.svelte`, le statut `disponible`**

- [ ] **Step 4 : README**

Dans « Jeux disponibles » : ajouter **Loup-Garou** (sans meneur : le téléphone posé au milieu mène la nuit à voix haute ; voix incluse, hors ligne). Vérifier que la section « Voix du Loup-Garou » (Task 1) est à jour.

- [ ] **Step 5 : Vérification complète**

Run : `npm test`, puis `npm run check`, puis `npm run build`
Expected : tous les tests passent, 0 erreur de types, build sans erreur.

- [ ] **Step 6 : Essai dans l'app**

Lancer le serveur de dev, jouer une partie à 6 joueurs en vue mobile jusqu'à une victoire : distribution, première nuit complète (Cupidon, amoureux, Voyante, loups, Sorcière), aube, vote, nuit suivante, reprise après rechargement en pleine nuit et pendant la distribution. Faire une capture des écrans de nuit.

- [ ] **Step 7 : Point d'arrêt partenaire — style des écrans de nuit**

Montrer les captures au partenaire (spec §6 : « le style des écrans de nuit […] est vérifié dans l'app par le partenaire en fin de construction ») et appliquer ses retours.

- [ ] **Step 8 : Commit**

```bash
git add src/games/loupgarou/Play.svelte src/games/loupgarou/Play.test.ts src/games/loupgarou/screens/PauseSheet.svelte src/games/loupgarou/screens/PauseSheet.test.ts src/App.svelte src/App.test.ts src/games/loupgarou/module.ts src/games/registry.test.ts README.md
git commit -m "feat(loup-garou): partie complète, pause et reprise ; jeu disponible"
```
