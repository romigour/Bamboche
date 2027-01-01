// Salvateur, Ancien, Idiot du village, Corbeau, Chien-loup et Loup blanc.
import { describe, expect, test } from 'vitest';
import { winner } from './deaths';
import { game } from './fixtures';
import {
  ackDawn,
  ackEvent,
  ackReveal,
  dogWolfChoose,
  eliminate,
  endNight,
  guardChoose,
  guardTargets,
  nightSteps,
  ravenChoose,
  ravenTargets,
  startNight,
  toVote,
  voteTargets,
  whiteWolfChoose,
  whiteWolfTargets,
  wolfTargets,
  wolvesPass,
} from './flow';
import type { Role } from './roles';
import { campOf, isMixedCouple, isWolf, type LgState, type NightState, type NightStep } from './state';

const roles: Record<string, Role> = {
  l: 'loup',
  m: 'loup',
  b: 'loupblanc',
  d: 'chienloup',
  y: 'voyante',
  s: 'sorciere',
  h: 'chasseur',
  g: 'salvateur',
  a: 'ancien',
  i: 'idiot',
  c: 'corbeau',
  v: 'villageois',
  w: 'villageois',
  x: 'villageois',
};

/** En pleine nuit, à l'étape demandée. */
function at(step: NightStep, night: Partial<NightState> = {}, extra: Partial<LgState> = {}): LgState {
  const base = game(roles, extra);
  return { ...base, phase: 'night', night: { ...base.night, steps: [step], index: 0, ...night } };
}
/** Tous les appels sont passés : il ne reste que le jour à lever. */
const nightOver = (night: Partial<NightState>, extra: Partial<LgState> = {}) => at('loups', { index: 1, ...night }, extra);

describe('appels de la nuit', () => {
  test('nuit 1 : le Chien-loup choisit avant la Voyante, le Loup blanc attend la nuit 2', () => {
    expect(nightSteps(game(roles), 1)).toEqual(['chienloup', 'voyante', 'salvateur', 'loups', 'sorciere', 'corbeau']);
  });
  test('le Loup blanc est appelé une nuit sur deux, même s’il est le dernier loup', () => {
    expect(nightSteps(game(roles), 2)).toEqual(['voyante', 'salvateur', 'loups', 'loupblanc', 'sorciere', 'corbeau']);
    expect(nightSteps(game(roles), 3)).not.toContain('loupblanc');
    const alone = game(roles, { dead: [{ id: 'l', cause: 'vote' }, { id: 'm', cause: 'vote' }] });
    expect(nightSteps(alone, 4)).toContain('loupblanc');
    expect(nightSteps(game(roles, { dead: [{ id: 'b', cause: 'vote' }] }), 2)).not.toContain('loupblanc');
  });
  test('pouvoirs perdus : seuls les loups sont encore appelés', () => {
    expect(nightSteps(game(roles, { powersLost: true }), 2)).toEqual(['loups', 'loupblanc']);
  });
});

describe('Salvateur', () => {
  test('il peut se protéger, mais pas le joueur de la nuit d’avant', () => {
    const s = at('salvateur', { lastProtected: 'v' });
    expect(guardTargets(s)).toContain('g');
    expect(guardTargets(s)).not.toContain('v');
    expect(guardChoose(s, 'v')).toBe(s);
    const t = guardChoose(s, 'y');
    expect(t.night).toMatchObject({ protected: 'y', index: 1 });
  });
  test('startNight retient qui était protégé la nuit d’avant', () => {
    const t = startNight({ ...nightOver({ protected: 'y' }), phase: 'ready' });
    expect(t.night).toMatchObject({ protected: null, lastProtected: 'y' });
  });
  test('la protection arrête les loups et le Loup blanc, pas le poison', () => {
    expect(endNight(nightOver({ victim: 'v', protected: 'v' })).dead).toEqual([]);
    expect(endNight(nightOver({ whiteVictim: 'l', protected: 'l' })).dead).toEqual([]);
    expect(endNight(nightOver({ poisoned: 'v', protected: 'v' })).dawn).toEqual(['v']);
  });
});

describe('Ancien', () => {
  test('il survit à la première attaque, pas à la seconde', () => {
    const first = endNight(nightOver({ victim: 'a' }));
    expect(first.dawn).toEqual([]);
    expect(first.elderHit).toBe(true);
    expect(endNight(nightOver({ victim: 'a' }, { elderHit: true })).dawn).toEqual(['a']);
  });
  test('protégé ou sauvé : sa première attaque n’est pas comptée', () => {
    expect(endNight(nightOver({ victim: 'a', protected: 'a' })).elderHit).toBe(false);
    expect(endNight(nightOver({ victim: 'a', saved: true })).elderHit).toBe(false);
  });
  test('le poison le tue, sans faire perdre les pouvoirs (la cause serait trahie)', () => {
    const t = endNight(nightOver({ poisoned: 'a' }));
    expect(t.dawn).toEqual(['a']);
    expect(t.powersLost).toBe(false);
  });
  test('éliminé par le vote : les pouvoirs sont perdus, même celui d’un Chasseur mort de chagrin', () => {
    const t = eliminate(toVote(game(roles, { lovers: ['a', 'h'] })), 'a');
    expect(t.powersLost).toBe(true);
    expect(t.events).toEqual([{ kind: 'chagrin', id: 'h' }]);
  });
  test('un autre éliminé ne fait pas perdre les pouvoirs', () => {
    expect(eliminate(toVote(game(roles)), 'v').powersLost).toBe(false);
  });
});

describe('Idiot du village', () => {
  test('le vote le démasque : il reste en vie et n’est plus proposé au vote', () => {
    const t = eliminate(toVote(game(roles)), 'i');
    expect(t).toMatchObject({ phase: 'reveal', eliminated: 'i', idiotSpared: true, dead: [] });
    const next = ackReveal(t);
    expect(next.phase).toBe('ready');
    const later: LgState = { ...next, phase: 'vote' };
    expect(voteTargets(later)).not.toContain('i');
    expect(eliminate(later, 'i')).toBe(later);
  });
  test('son amoureux n’est pas entraîné quand il est épargné', () => {
    expect(eliminate(toVote(game(roles, { lovers: ['i', 'v'] })), 'i').events).toEqual([]);
  });
  test('pouvoirs perdus : il meurt comme les autres, même s’il avait été épargné', () => {
    const t = eliminate(toVote(game(roles, { powersLost: true, idiotSpared: true })), 'i');
    expect(t.dead).toEqual([{ id: 'i', cause: 'vote' }]);
  });
  test('les loups peuvent le dévorer', () => {
    expect(endNight(nightOver({ victim: 'i' })).dawn).toEqual(['i']);
  });
});

describe('Corbeau', () => {
  test('il désigne un joueur, pas lui, ou personne', () => {
    const s = at('corbeau');
    expect(ravenTargets(s)).not.toContain('c');
    expect(ravenChoose(s, 'c')).toBe(s);
    expect(ravenChoose(s, 'v').night).toMatchObject({ raven: 'v', index: 1 });
    expect(ravenChoose(s, null).night).toMatchObject({ raven: null, index: 1 });
  });
  test('son choix ne vaut que pour un jour', () => {
    expect(startNight({ ...nightOver({ raven: 'v' }), phase: 'ready' }).night.raven).toBeNull();
  });
});

describe('Chien-loup', () => {
  test('il choisit son camp une seule fois', () => {
    const s = at('chienloup');
    const wolf = dogWolfChoose(s, 'loups');
    expect(wolf).toMatchObject({ dogWolf: 'loups', night: { index: 1 } });
    expect(dogWolfChoose(wolf, 'village')).toBe(wolf);
    expect(campOf(wolf, 'd')).toBe('loups');
    expect(campOf(dogWolfChoose(s, 'village'), 'd')).toBe('village');
  });
  test('loup, il ne peut plus être dévoré ; villageois, si', () => {
    expect(wolfTargets(game(roles, { dogWolf: 'loups' }))).not.toContain('d');
    expect(wolfTargets(game(roles, { dogWolf: 'village' }))).toContain('d');
  });
  test('loup, il empêche la victoire du village', () => {
    const five: Record<string, Role> = { l: 'loup', d: 'chienloup', v: 'villageois', w: 'villageois', x: 'villageois' };
    const dead: LgState['dead'] = [{ id: 'l', cause: 'vote' }];
    expect(winner(game(five, { dead, dogWolf: 'loups' }))).toBeNull();
    expect(winner(game(five, { dead, dogWolf: 'village' }))).toBe('village');
  });
});

describe('Loup blanc', () => {
  test('il se réveille avec les loups et peut en dévorer un, ou personne', () => {
    const s = at('loupblanc', { number: 2 }, { dogWolf: 'loups' });
    expect(isWolf(s, 'b')).toBe(true);
    expect(wolfTargets(s)).not.toContain('b');
    expect(whiteWolfTargets(s)).toEqual(['l', 'm', 'd']);
    expect(whiteWolfChoose(s, 'v')).toBe(s);
    expect(whiteWolfChoose(s, 'b')).toBe(s);
    expect(whiteWolfChoose(s, 'l').night).toMatchObject({ whiteVictim: 'l', index: 1 });
    expect(whiteWolfChoose(s, null).night).toMatchObject({ whiteVictim: null, index: 1 });
  });
  test('sa victime est annoncée le matin, dans l’ordre de la liste', () => {
    const t = endNight(nightOver({ victim: 'v', whiteVictim: 'm', poisoned: 'y' }));
    expect(t.dawn).toEqual(['m', 'y', 'v']);
    expect(t.dead).toContainEqual({ id: 'm', cause: 'loupblanc' });
  });
  test('les loups ne gagnent pas tant qu’il est en vie', () => {
    expect(winner(game({ l: 'loup', m: 'loup', b: 'loupblanc', v: 'villageois' }))).toBeNull();
    expect(winner(game({ l: 'loup', m: 'loup', b: 'loupblanc' }))).toBeNull();
    expect(winner(game({ l: 'loup', m: 'loup', b: 'loupblanc', v: 'villageois' }, { dead: [{ id: 'b', cause: 'vote' }] }))).toBe('loups');
  });
  test('il gagne quand il ne reste au plus qu’un autre joueur', () => {
    expect(winner(game({ b: 'loupblanc' }))).toBe('loupblanc');
    expect(winner(game({ b: 'loupblanc', v: 'villageois' }))).toBe('loupblanc');
    expect(winner(game({ b: 'loupblanc', l: 'loup' }))).toBe('loupblanc');
    expect(winner(game({ b: 'loupblanc', v: 'villageois', w: 'villageois' }))).toBeNull();
  });
  test('sa mort, avec plus aucun loup, fait gagner le village', () => {
    expect(winner(game({ b: 'loupblanc', v: 'villageois', w: 'villageois' }, { dead: [{ id: 'b', cause: 'vote' }] }))).toBe('village');
  });
  test('amoureux, même d’un loup, il ne gagne qu’avec l’autre', () => {
    const s = game({ b: 'loupblanc', l: 'loup', v: 'villageois' }, { lovers: ['b', 'l'] });
    expect(isMixedCouple(s)).toBe(true);
    expect(winner(s)).toBeNull();
    expect(winner({ ...s, dead: [{ id: 'v', cause: 'loups' }] })).toBe('amoureux');
  });
  test('il ne reste que des loups : leur tour passe sans victime', () => {
    const only = game({ l: 'loup', m: 'loup', b: 'loupblanc' });
    const s: LgState = { ...only, phase: 'night', night: { ...only.night, steps: ['loups'], index: 0 } };
    expect(wolfTargets(s)).toEqual([]);
    const t = wolvesPass(s);
    expect(t.night).toMatchObject({ victim: null, index: 1 });
    expect(ackDawn(endNight(t)).phase).toBe('debate');
  });
  test('les loups ne peuvent pas passer leur tour quand il y a une victime possible', () => {
    const s = at('loups');
    expect(wolvesPass(s)).toBe(s);
  });
});

test('une étape hors de son tour ne fait rien', () => {
  const s = at('loups');
  expect(guardChoose(s, 'v')).toBe(s);
  expect(ravenChoose(s, 'v')).toBe(s);
  expect(whiteWolfChoose(s, null)).toBe(s);
  expect(dogWolfChoose(s, 'loups')).toBe(s);
  expect(ackEvent(s)).toBe(s);
});
