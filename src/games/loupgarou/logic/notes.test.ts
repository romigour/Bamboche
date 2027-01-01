import { expect, test } from 'vitest';
import { game } from './fixtures';
import { dayNotes } from './notes';
import type { LgState } from './state';

const roles = { Tom: 'loup', Léa: 'idiot', Max: 'villageois', Zoé: 'corbeau' } as const;
const day = (extra: Partial<LgState> = {}) => game({ ...roles }, extra);
const accused = (raven: string, extra: Partial<LgState> = {}) => {
  const s = day(extra);
  return { ...s, night: { ...s.night, raven } };
};

test('rien à rappeler', () => expect(dayNotes(day())).toEqual([]));

test('le Maire', () => {
  expect(dayNotes(day({ mayor: 'Tom' }))).toEqual(['Maire : Tom. Sa voix compte double et tranche les égalités.']);
});

test('l’accusation du Corbeau, sauf si le joueur est mort ou ne peut plus être éliminé', () => {
  expect(dayNotes(accused('Max'))).toEqual(['Le Corbeau accuse Max : le vote commence avec 2 voix contre Max.']);
  expect(dayNotes(accused('Max', { dead: [{ id: 'Max', cause: 'loups' }] }))).toEqual([]);
  expect(dayNotes(accused('Léa', { idiotSpared: true }))).toEqual(["Léa, l'Idiot du village, ne vote plus."]);
});

test('l’Idiot du village démasqué, tant qu’il est en vie', () => {
  expect(dayNotes(day({ idiotSpared: true }))).toEqual(["Léa, l'Idiot du village, ne vote plus."]);
  expect(dayNotes(day({ idiotSpared: true, dead: [{ id: 'Léa', cause: 'loups' }] }))).toEqual([]);
});

test('les pouvoirs perdus', () => {
  expect(dayNotes(day({ powersLost: true }))).toEqual(["Sans l'Ancien, les villageois n'ont plus de pouvoirs."]);
});
