import { beforeEach, expect, test } from 'vitest';
import { get } from 'svelte/store';
import { getActiveGame } from '../../lib/activeGame';
import { players } from '../../lib/players';
import { route } from '../../lib/router';
import { load, save } from '../../lib/storage';
import { game } from './logic/fixtures';
import { currentStep, seerChoose, seerDone, startNight, wolvesChoose } from './logic/flow';
import { createGame, type LgState } from './logic/state';
import { abandonLoupGarou, loadSavedLoupGarou, lgGame, resumeLines, startLoupGarou } from './session';

const s0 = createGame(
  ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, name: id.toUpperCase() })),
  { wolves: 1, specials: ['voyante', 'sorciere'] },
);

/** Nuit 1, au tour de la Sorcière, victime choisie. */
const atSorciere: LgState = (() => {
  const ready = game(
    { a: 'loup', b: 'voyante', c: 'sorciere', d: 'villageois', e: 'villageois', f: 'villageois' },
    { phase: 'ready' },
  );
  const night = startNight({ ...ready, night: { ...ready.night, number: 0 } });
  return wolvesChoose(seerDone(seerChoose(night, 'a')), 'd');
})();

type Mutate = (s: LgState) => unknown;
const cassés: [string, Mutate][] = [
  ['valeur nulle', () => null],
  ['version différente', (s) => ({ ...s, version: 2 })],
  ['phase inconnue', (s) => ({ ...s, phase: 'zzz' })],
  ['joueurs absents', (s) => ({ ...s, players: undefined })],
  ['joueurs non tableau', (s) => ({ ...s, players: 'x' })],
  ['joueur nul', (s) => ({ ...s, players: [null, ...s.players.slice(1)] })],
  ['joueur sans id', (s) => ({ ...s, players: [{ name: 'A' }, ...s.players.slice(1)] })],
  ['joueur sans nom', (s) => ({ ...s, players: [{ id: 'a' }, ...s.players.slice(1)] })],
  ['rôles absents', (s) => ({ ...s, roles: null })],
  ['joueur sans rôle', (s) => ({ ...s, roles: { b: 'loup' } })],
  ['rôle inconnu', (s) => ({ ...s, roles: { ...s.roles, a: 'zzz' } })],
  ['rôle inconnu hors joueurs', (s) => ({ ...s, roles: { ...s.roles, z: 'zzz' } })],
  ['composition absente', (s) => ({ ...s, composition: undefined })],
  ['composition sans nombre de loups', (s) => ({ ...s, composition: { specials: [] } })],
  ['composition sans rôles spéciaux', (s) => ({ ...s, composition: { wolves: 1 } })],
  ['nuit absente', (s) => ({ ...s, night: null })],
  ['nuit sans numéro', (s) => ({ ...s, night: { ...s.night, number: '1' } })],
  ['étapes non tableau', (s) => ({ ...s, night: { ...s.night, steps: 'x' } })],
  ['étape inconnue', (s) => ({ ...s, night: { ...s.night, steps: ['zzz'] } })],
  ['index de nuit non numérique', (s) => ({ ...s, night: { ...s.night, index: '0' } })],
  ['potions absentes', (s) => ({ ...s, potions: undefined })],
  ['potion non booléenne', (s) => ({ ...s, potions: { life: true } })],
  ['événements non tableau', (s) => ({ ...s, events: null })],
  ['morts non tableau', (s) => ({ ...s, dead: {} })],
  ['amoureux absents', (s) => ({ ...s, lovers: undefined })],
  ['un seul amoureux', (s) => ({ ...s, lovers: ['a'] })],
  ['amoureux inconnu', (s) => ({ ...s, lovers: ['a', 'z'] })],
  ['Maire inconnu', (s) => ({ ...s, mayor: 'z' })],
  ['camp du Chien-loup inconnu', (s) => ({ ...s, dogWolf: 'zzz' })],
  ['distribution : index négatif', (s) => ({ ...s, phase: 'deal', dealIndex: -1 })],
  ['distribution : index trop grand', (s) => ({ ...s, phase: 'deal', dealIndex: s.players.length })],
  ['distribution : index absent', (s) => ({ ...s, phase: 'deal', dealIndex: undefined })],
  ['nuit : index négatif', (s) => ({ ...s, phase: 'night', night: { ...s.night, index: -1 } })],
  ['nuit : index trop grand', (s) => ({ ...s, phase: 'night', night: { ...s.night, index: s.night.steps.length + 1 } })],
];

beforeEach(() => {
  abandonLoupGarou();
  location.hash = '';
});

test('startLoupGarou sauvegarde, marque le jeu actif et ouvre la partie', () => {
  startLoupGarou(s0);
  expect(get(lgGame)).toEqual(s0);
  expect(JSON.parse(localStorage.getItem('bamboche:v1:loupgarou:game')!).version).toBe(1);
  expect(getActiveGame()).toEqual({ gameId: 'loupgarou' });
  expect(get(route).path).toBe('/loupgarou/partie');
});

test('chaque changement est enregistré', () => {
  startLoupGarou(s0);
  lgGame.set({ ...s0, dealIndex: 3 });
  expect(loadSavedLoupGarou()).toEqual({ ...s0, dealIndex: 3 });
});

test('une partie interrompue au tour de la Sorcière se recharge sans potion consommée', () => {
  startLoupGarou(atSorciere);
  lgGame.set(null);
  const s = loadSavedLoupGarou()!;
  expect(s.phase).toBe('night');
  expect(currentStep(s)).toBe('sorciere');
  expect(s.night.victim).toBe('d');
  expect(s.potions).toEqual({ life: true, death: true });
});

test('relit la fin de nuit et un couple d’amoureux', () => {
  const s: LgState = {
    ...atSorciere,
    lovers: ['a', 'd'],
    night: { ...atSorciere.night, index: atSorciere.night.steps.length },
  };
  save('loupgarou:game', s);
  expect(loadSavedLoupGarou()).toEqual(s);
});

test('une partie commencée avant le Maire et les nouveaux rôles se reprend', () => {
  const old = structuredClone(atSorciere) as unknown as Record<string, unknown> & { night: Record<string, unknown>; composition: Record<string, unknown> };
  for (const k of ['dogWolf', 'elderHit', 'powersLost', 'idiotSpared', 'mayor']) delete old[k];
  for (const k of ['protected', 'lastProtected', 'whiteVictim', 'raven']) delete old.night[k];
  delete old.composition.mayor;
  save('loupgarou:game', old);
  const s = loadSavedLoupGarou()!;
  expect({ ...s, composition: { ...s.composition, mayor: false } }).toEqual(atSorciere);
});

test('relit une élection et un tour du Corbeau', () => {
  const election: LgState = { ...atSorciere, phase: 'election' };
  save('loupgarou:game', election);
  expect(loadSavedLoupGarou()).toEqual(election);
  const raven: LgState = { ...atSorciere, mayor: 'b', night: { ...atSorciere.night, steps: ['loups', 'loupblanc', 'corbeau'], index: 2 } };
  save('loupgarou:game', raven);
  expect(loadSavedLoupGarou()).toEqual(raven);
});

test.each(cassés)('état illisible ignoré : %s', (_label, mutate) => {
  save('loupgarou:game', atSorciere);
  expect(loadSavedLoupGarou()).not.toBeNull();
  save('loupgarou:game', mutate(atSorciere));
  expect(loadSavedLoupGarou()).toBeNull();
});

test('les joueurs de la partie ne dépendent pas de la liste globale', () => {
  startLoupGarou(s0);
  players.set([]);
  expect(loadSavedLoupGarou()!.players.map((p) => p.name)).toEqual(['A', 'B', 'C', 'D', 'E', 'F']);
});

test('abandon efface la partie et le jeu actif', () => {
  startLoupGarou(s0);
  abandonLoupGarou();
  expect(get(lgGame)).toBeNull();
  expect(load('loupgarou:game', null)).toBeNull();
  expect(getActiveGame()).toBeNull();
});

test('resumeLines', () => {
  const night = { ...s0.night, number: 2 };
  const dead = (n: number) => s0.players.slice(0, n).map((p) => ({ id: p.id, cause: 'vote' as const }));
  expect(resumeLines(s0)).toEqual(['Loup-Garou · Distribution des rôles', '6 joueurs']);
  expect(resumeLines({ ...s0, phase: 'ready' })).toEqual(['Loup-Garou · Avant la première nuit', '6 joueurs en vie']);
  expect(resumeLines({ ...s0, phase: 'night', night, dead: dead(1) })).toEqual([
    'Loup-Garou · Nuit 2',
    '5 joueurs en vie',
  ]);
  for (const phase of ['dawn', 'event', 'debate', 'vote', 'reveal', 'ready'] as const) {
    expect(resumeLines({ ...s0, phase, night, dead: dead(2) })).toEqual(['Loup-Garou · Jour 2', '4 joueurs en vie']);
  }
  expect(resumeLines({ ...s0, phase: 'end', night })).toEqual(['Loup-Garou · Partie terminée']);
});

test('resumeLines : accord au singulier', () => {
  const dead = s0.players.slice(1).map((p) => ({ id: p.id, cause: 'vote' as const }));
  expect(resumeLines({ ...s0, phase: 'debate', night: { ...s0.night, number: 3 }, dead })).toEqual([
    'Loup-Garou · Jour 3',
    '1 joueur en vie',
  ]);
  expect(resumeLines({ ...s0, players: s0.players.slice(0, 1) })[1]).toBe('1 joueur');
});
