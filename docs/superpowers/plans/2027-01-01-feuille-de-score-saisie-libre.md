# Feuille de score : saisie dans le désordre Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pouvoir noter les scores de la manche en cours dans n'importe quel ordre, en touchant la case voulue.

**Architecture:** La feuille retient d'où repart la saisie dans la manche entamée (`turn`), et le curseur est la première case vide à partir de là, en bouclant. `editing` ne sert plus qu'à corriger une case déjà remplie. Le tableau rend toutes ses cases touchables, et l'écran enregistre le nombre tapé avant de changer de case.

**Tech Stack:** Svelte 5 (runes), TypeScript, Vitest + @testing-library/svelte.

**Spec:** `docs/superpowers/specs/2027-01-01-feuille-de-score-saisie-libre-design.md`

## Global Constraints

- Le pavé intégré reste le seul moyen de saisie : aucun `<input>`.
- `Sheet.version` reste à `1` ; une feuille enregistrée sans `turn` s'ouvre normalement.
- « Suivant » sur une case vide vaut toujours 0 ; les protections contre le double tap (`guard`) restent en place.
- Aucun test existant n'est modifié : la saisie dans l'ordre et la correction ne changent pas.
- Nom accessible d'une case vide : `Noter <nom>` (« Noter Tom »).
- Commentaires, noms de tests et messages de commit en français ; chaque commit se termine par `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Review Focus

- Le nombre enregistré en touchant une autre case complète la manche et atteint la fin : message de fin affiché, case touchée toujours sélectionnée ensuite (Task 3).
- Double tap sur cette case : le deuxième tap ne doit pas valider un bouton du message de fin (Task 3).
- Proposition de la Belote laissée telle quelle, puis autre case touchée : rien n'est noté (Task 3).
- Correction entièrement effacée, ou « - » seul, puis autre case touchée : dans une manche complète, l'ancienne valeur reste ; dans la manche en cours, la case redevient vide (Task 3, corrigé après relecture).
- Partie en cours au moment de la mise à jour de l'app, avec une manche entamée : la saisie reprend à la première case vide (Task 1).

---

### Task 1: Le curseur suit la case choisie

**Files:**
- Modify: `src/games/scores/logic/sheet.ts` (`Sheet`, `naturalCursor`, `enter`, `select`, `removeLast`, `suggestion`)
- Test: `src/games/scores/logic/sheet.test.ts`

**Interfaces:**
- Produces: `Sheet.turn?: number` (index d'où l'on cherche la prochaine case vide ; absent ⇒ 0). Signatures de `cursor`, `enter`, `select`, `removeLast`, `suggestion` inchangées.

- [ ] **Step 1: Écrire les tests** dans `sheet.test.ts` (helpers `nouvelle`, `saisir` existants) :

```ts
it('noter le deuxième avant le premier, puis boucler sur les cases vides', () => {
  let s = select(nouvelle(), { round: 0, index: 1 });
  expect(s.editing).toBeNull();
  expect(cursor(s)).toEqual({ round: 0, index: 1 });
  s = enter(s, 8);
  expect(s.pending).toEqual([null, 8, null]);
  expect(cursor(s)).toEqual({ round: 0, index: 2 });
  s = enter(s, 20);
  expect(cursor(s)).toEqual({ round: 0, index: 0 });
  s = enter(s, 12);
  expect(s.rounds).toEqual([[12, 8, 20]]);
});

it('la manche suivante repart en haut, même finie au milieu de la liste', () => {
  const s = saisir(select(nouvelle(), { round: 0, index: 2 }), 20, 12, 8);
  expect(s.rounds).toEqual([[12, 8, 20]]);
  expect(cursor(s)).toEqual({ round: 1, index: 0 });
});

it.each([
  { round: 0, index: 0 },
  { round: 1, index: 1 },
])('corriger une case remplie ($round, $index) revient là où l’on en était', (cell) => {
  let s = saisir(nouvelle(), 1, 2, 3);
  s = enter(select(s, { round: 1, index: 1 }), 8);
  s = enter(select(s, cell), 7);
  expect(cursor(s)).toEqual({ round: 1, index: 2 });
});

it('removeLast ramène en haut de la liste', () => {
  const s = enter(select(nouvelle(), { round: 0, index: 1 }), 8);
  expect(cursor(removeLast(s))).toEqual({ round: 0, index: 0 });
  const t = select(saisir(nouvelle(), 1, 2, 3), { round: 1, index: 1 });
  expect(cursor(removeLast(t))).toEqual({ round: 0, index: 0 });
});

it('une feuille enregistrée avant la saisie libre reprend à la première case vide', () => {
  const { turn: _turn, ...ancienne } = nouvelle();
  expect(cursor({ ...ancienne, pending: [4, null, null] })).toEqual({ round: 0, index: 1 });
});
```

Dans le test existant `suggestion Belote`, ne rien changer ; ajouter à côté :

```ts
it('suggestion Belote : aussi en commençant par la deuxième équipe', () => {
  const equipes = [solo('Nous'), solo('Eux')];
  const s = select(nouvelle('belote', 1000, equipes), { round: 0, index: 1 });
  expect(suggestion(def('belote'), s)).toBeNull();
  expect(suggestion(def('belote'), enter(s, 62))).toBe(100);
  expect(suggestion(def('belote'), enter(s, 200))).toBeNull();
});
```

- [ ] **Step 2: Vérifier l'échec**

Run: `npx vitest run src/games/scores/logic/sheet.test.ts`
Expected: FAIL sur les nouveaux tests (`editing` non nul, curseur en `index: 0`), les anciens passent.

- [ ] **Step 3: Implémenter** dans `sheet.ts` :
  - `naturalCursor` : première case vide de `pending` à partir de `turn ?? 0`, en bouclant ; 0 si aucune.
  - `select` : case vide de la manche entamée ⇒ `turn = cell.index`, `editing: null` ; sinon `editing = cell`.
  - `enter` : hors correction, `turn = index + 1` ; en correction, `turn` inchangé ; manche complète ⇒ `turn: 0`.
  - `removeLast` : `turn: 0` dans les deux cas.
  - `suggestion` : `162 − x` quand la case en cours est vide, dans la manche entamée, et que l'autre équipe a `0 ≤ x ≤ 162`.
  - Mettre à jour le commentaire de `editing` et documenter `turn`.

- [ ] **Step 4: Vérifier**

Run: `npx vitest run src/games/scores`
Expected: PASS, tous les tests.

- [ ] **Step 5: Commit**

```bash
git add src/games/scores/logic/sheet.ts src/games/scores/logic/sheet.test.ts
git commit -m "feat(scores): le curseur suit la case choisie dans la manche en cours"
```

---

### Task 2: Les cases vides se touchent

**Files:**
- Modify: `src/games/scores/ui/ScoreTable.svelte` (branche `{:else if v !== null && onselect}` et style `td button`)
- Test: `src/games/scores/ui/ScoreTable.test.ts`, `src/games/scores/screens/SheetScreen.test.ts`

**Interfaces:**
- Consumes: `select` de Task 1, déjà branché par `SheetScreen.onSelect`.
- Produces: une case vide est un `<button>` de nom accessible `Noter <nom>` ; `onselect({ round, index })` comme pour une case remplie.

- [ ] **Step 1: Écrire les tests**

`ScoreTable.test.ts` :

```ts
it('une case vide de la manche en cours se touche, sauf celle du curseur', async () => {
  const onselect = vi.fn();
  render(ScoreTable, {
    participants, rounds: [[10, 20]], pending: [null, null], cursor: { round: 1, index: 0 }, onselect,
  });
  expect(screen.queryByRole('button', { name: 'Noter Léa' })).not.toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: 'Noter Tom' }));
  expect(onselect).toHaveBeenCalledWith({ round: 1, index: 1 });
});
```

`SheetScreen.test.ts` :

```ts
const noter = (nom: string) => fireEvent.click(screen.getByRole('button', { name: `Noter ${nom}` }));

it('noter Tom avant Léa, puis les autres avec Suivant', async () => {
  currentSheet.set(skyjo());
  render(SheetScreen);
  await noter('Tom');
  await type('8');
  await next();
  expect(pending()).toEqual([null, 8, null]);
  await type('2', '0');
  await next();
  await type('1', '2');
  await next();
  expect(get(currentSheet)!.rounds).toEqual([[12, 8, 20]]);
});

it('toucher des cases vides sans rien taper ne note rien', async () => {
  currentSheet.set(skyjo());
  render(SheetScreen);
  await noter('Tom');
  await noter('Inès');
  expect(pending()).toEqual([null, null, null]);
});

it('Belote : commencer par la deuxième équipe propose le complément à la première', async () => {
  currentSheet.set(belote());
  render(SheetScreen);
  await noter('Inès & Max');
  await type('6', '2');
  await next();
  await next();
  expect(get(currentSheet)!.rounds[0]).toEqual([100, 62]);
});
```

- [ ] **Step 2: Vérifier l'échec**

Run: `npx vitest run src/games/scores/ui src/games/scores/screens/SheetScreen.test.ts`
Expected: FAIL, aucun bouton « Noter Tom ».

- [ ] **Step 3: Implémenter** dans `ScoreTable.svelte` : dès que `onselect` est fourni, toute case hors curseur est un bouton ; `aria-label={`Noter ${p.name}`}` seulement si elle est vide. Même style que les cases remplies, plus `vertical-align: middle` sur `td button`, pour qu'un bouton sans texte n'agrandisse pas la ligne.

- [ ] **Step 4: Vérifier**

Run: `npx vitest run src/games/scores`
Expected: PASS, tous les tests.

- [ ] **Step 5: Commit**

```bash
git add src/games/scores/ui/ScoreTable.svelte src/games/scores/ui/ScoreTable.test.ts src/games/scores/screens/SheetScreen.test.ts
git commit -m "feat(scores): toucher une case vide de la manche en cours pour la noter"
```

---

### Task 3: Le nombre tapé n'est plus perdu en changeant de case

**Files:**
- Modify: `src/games/scores/logic/keypad.ts`, `src/games/scores/screens/SheetScreen.svelte` (`onNext`, `onSelect`)
- Test: `src/games/scores/logic/keypad.test.ts`, `src/games/scores/screens/SheetScreen.test.ts`

**Interfaces:**
- Consumes: `enter`, `select` (Task 1) ; helper de test `noter` (Task 2).
- Produces: `hasTyped(b: Buffer): boolean` dans `keypad.ts`, vrai si l'utilisateur a tapé un nombre (au moins un chiffre, et `replace` faux).

- [ ] **Step 1: Écrire les tests**

`keypad.test.ts` :

```ts
it.each([
  [{ text: '12', replace: false }, true],
  [{ text: '-5', replace: false }, true],
  [{ text: '0', replace: false }, true],
  [{ text: '', replace: false }, false],
  [{ text: '-', replace: false }, false],
  [{ text: '62', replace: true }, false],
])('hasTyped(%o) vaut %s', (b, attendu) => {
  expect(hasTyped(b)).toBe(attendu);
});
```

`SheetScreen.test.ts` :

```ts
it('toucher une autre case enregistre le nombre tapé', async () => {
  currentSheet.set(skyjo());
  render(SheetScreen);
  await type('1', '2');
  await noter('Inès');
  expect(pending()).toEqual([12, null, null]);
  await type('5');
  await next();
  expect(pending()).toEqual([12, null, 5]);
});

it('un « - » seul n’est pas enregistré en changeant de case', async () => {
  currentSheet.set(skyjo());
  render(SheetScreen);
  await type('Changer le signe');
  await noter('Tom');
  expect(pending()).toEqual([null, null, null]);
});

it.each([
  ['tapée', ['7'], 7],
  ['laissée telle quelle', [], 20],
  ['effacée', ['Effacer'], 20],
])('une correction %s, puis une autre case touchée', async (_cas, touches, attendu) => {
  currentSheet.set({ ...skyjo(), rounds: [[10, 20, 30]] });
  render(SheetScreen);
  await fireEvent.click(screen.getByRole('button', { name: '20' }));
  await type(...touches);
  await noter('Tom');
  expect(get(currentSheet)!.rounds).toEqual([[10, attendu, 30]]);
  expect(pending()).toEqual([null, null, null]);
});

it('Belote : la proposition n’est pas notée si on touche une autre case', async () => {
  currentSheet.set({ ...belote(), pending: [90, null] });
  render(SheetScreen);
  await fireEvent.click(screen.getByRole('button', { name: '90' }));
  expect(pending()).toEqual([90, null]);
});

it('toucher une autre case peut finir la manche : message de fin, puis correction de la case touchée', async () => {
  currentSheet.set({ ...skyjo(), pending: [null, 44, 100] });
  render(SheetScreen);
  await type('5');
  await fireEvent.click(screen.getByRole('button', { name: '44' }));
  expect(get(currentSheet)!.rounds).toEqual([[5, 44, 100]]);
  // un double tap ne valide pas le message de fin
  await fireEvent.click(screen.getByRole('button', { name: 'Voir le classement' }));
  expect(screen.getByText('Inès a atteint 100 !')).toBeInTheDocument();
  vi.advanceTimersByTime(1000);
  await fireEvent.click(screen.getByRole('button', { name: 'Continuer la feuille' }));
  await type('7');
  await next();
  expect(get(currentSheet)!.rounds).toEqual([[5, 7, 100]]);
});
```

- [ ] **Step 2: Vérifier l'échec**

Run: `npx vitest run src/games/scores/logic/keypad.test.ts src/games/scores/screens/SheetScreen.test.ts`
Expected: FAIL, `hasTyped` n'existe pas et `pending` vaut `[null, null, null]` après « Noter Inès ».

- [ ] **Step 3: Implémenter** `hasTyped` dans `keypad.ts`, puis dans `SheetScreen.svelte` : `onSelect` fait d'abord `enter` si `hasTyped(buffer)`, puis `select` sur le résultat. L'ouverture du message de fin (manche ajoutée et `endReached`) et son temps mort sont partagés avec `onNext`, pas recopiés. Toucher une case sans finir de manche ne change pas `guard`.

- [ ] **Step 4: Vérifier toute l'app**

Run: `npm test && npm run check && npm run build`
Expected: tous les tests passent, 0 erreur `svelte-check`, build réussi.

- [ ] **Step 5: Vérifier à l'écran** (serveur `dev` de `.claude/launch.json`, taille mobile 375×812) : nouvelle partie de Skyjo à 3 joueurs, noter le 2ᵉ, puis toucher le 3ᵉ sans « Suivant », puis finir par le 1ᵉʳ.
Expected: scores dans les bonnes cases, toutes les lignes à la même hauteur avant et après chaque saisie (`offsetHeight` des `tr` identiques), cases vides visiblement touchables.

- [ ] **Step 6: Commit**

```bash
git add src/games/scores/logic/keypad.ts src/games/scores/logic/keypad.test.ts src/games/scores/screens/SheetScreen.svelte src/games/scores/screens/SheetScreen.test.ts
git commit -m "feat(scores): toucher une autre case enregistre le nombre tapé"
```
