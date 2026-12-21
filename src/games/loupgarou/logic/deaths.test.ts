import { describe, expect, test } from 'vitest';
import { seq } from '../../../lib/test-rng';
import { kill, winner } from './deaths';
import { game } from './fixtures';
import { alive, createGame, isAlive, isMixedCouple, nameOf, partnerOf } from './state';

test('createGame copie les joueurs : les modifier ensuite ne change pas la partie', () => {
  const list = ['Léa', 'Hugo', 'Tom', 'Zoé', 'Max'].map((name, i) => ({ id: `p${i}`, name }));
  const s = createGame(list, { wolves: 1, specials: ['voyante'] }, seq(0.5));
  list[0].name = 'Autre'; list.pop();
  expect(s.players.map((p) => p.name)).toEqual(['Léa', 'Hugo', 'Tom', 'Zoé', 'Max']);
  expect(s.phase).toBe('deal');
  expect(Object.keys(s.roles)).toHaveLength(5);
});

describe('lecture de l’état', () => {
  const s = game(
    { a: 'loup', b: 'villageois', c: 'voyante' },
    { lovers: ['a', 'b'], dead: [{ id: 'b', cause: 'vote' }] },
  );

  test('les vivants sont dans l’ordre de la liste', () => {
    expect(alive(s)).toEqual(['a', 'c']);
    expect(isAlive(s, 'b')).toBe(false);
    expect(isAlive(s, 'inconnu')).toBe(false);
  });
  test('nameOf rend l’id d’un joueur inconnu', () => {
    expect(nameOf(s, 'c')).toBe('c');
    expect(nameOf(s, 'inconnu')).toBe('inconnu');
  });
  test('partnerOf rend l’autre amoureux, vivant ou mort', () => {
    expect(partnerOf(s, 'a')).toBe('b');
    expect(partnerOf(s, 'b')).toBe('a');
    expect(partnerOf(s, 'c')).toBeNull();
  });
  test('isMixedCouple : exactement un loup parmi les amoureux', () => {
    expect(isMixedCouple(s)).toBe(true);
    expect(isMixedCouple(game({ a: 'loup', b: 'loup' }, { lovers: ['a', 'b'] }))).toBe(false);
    expect(isMixedCouple(game({ a: 'voyante', b: 'villageois' }, { lovers: ['a', 'b'] }))).toBe(false);
    expect(isMixedCouple(game({ a: 'loup', b: 'villageois' }))).toBe(false);
  });
});

test('un mort simple', () => {
  const s = kill(game({ a: 'loup', b: 'villageois', c: 'villageois' }), [{ id: 'b', cause: 'loups' }]);
  expect(s.dead).toEqual([{ id: 'b', cause: 'loups' }]); expect(s.events).toEqual([]);
});
test('kill ne modifie pas la partie reçue', () => {
  const s0 = game({ a: 'loup', b: 'chasseur', c: 'villageois' }, { lovers: ['b', 'c'] });
  const before = structuredClone(s0);
  kill(s0, [{ id: 'b', cause: 'loups' }]);
  expect(s0).toEqual(before);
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
