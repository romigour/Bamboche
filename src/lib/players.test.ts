import { beforeEach, expect, test } from 'vitest';
import { get } from 'svelte/store';
import { addPlayer, players, removePlayer, renamePlayer } from './players';
import { load } from './storage';

beforeEach(() => players.set([]));

test('addPlayer rogne le nom', () => {
  expect(addPlayer('  Léa ')!.name).toBe('Léa');
  expect(get(players).map((p) => p.name)).toEqual(['Léa']);
});

test('addPlayer refuse un nom vide', () => {
  expect(addPlayer('   ')).toBeNull();
  expect(get(players)).toEqual([]);
});

test('addPlayer refuse un nom déjà pris, accents et majuscules ignorés', () => {
  addPlayer('Léa');
  expect(addPlayer('Léa')).toBeNull();
  expect(addPlayer(' lea ')).toBeNull();
  expect(addPlayer('Léa M.')).not.toBeNull();
  expect(get(players).map((p) => p.name)).toEqual(['Léa', 'Léa M.']);
});

test('deux noms sans lettre ne sont pas confondus', () => {
  expect(addPlayer('🦄')).not.toBeNull();
  expect(addPlayer('🐸')).not.toBeNull();
  expect(addPlayer('🦄')).toBeNull();
});

test('renamePlayer refuse le nom d’un autre, mais accepte de corriger le sien', () => {
  const a = addPlayer('lea')!;
  addPlayer('Tom');
  expect(renamePlayer(a.id, 'TOM')).toBe(false);
  expect(renamePlayer(a.id, 'Léa')).toBe(true);
  expect(get(players).map((p) => p.name)).toEqual(['Léa', 'Tom']);
});

test('renamePlayer refuse un nom vide et accepte un nom valide', () => {
  const a = addPlayer('Hugo')!;
  expect(renamePlayer(a.id, '  ')).toBe(false);
  expect(renamePlayer(a.id, ' Hugues ')).toBe(true);
  expect(get(players)[0].name).toBe('Hugues');
});

test('removePlayer retire le joueur', () => {
  const a = addPlayer('Inès')!;
  addPlayer('Sarah');
  removePlayer(a.id);
  expect(get(players).map((p) => p.name)).toEqual(['Sarah']);
});

test('la liste est persistée', () => {
  addPlayer('Malik');
  expect(load<{ name: string }[]>('players', []).map((p) => p.name)).toEqual(['Malik']);
});
