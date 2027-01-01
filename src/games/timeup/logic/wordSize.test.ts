import { expect, test } from 'vitest';
import { widestChunkEm } from './wordSize';

test('une majuscule compte plus large qu’une minuscule', () => {
  expect(widestChunkEm('Chat')).toBeCloseTo(0.72 + 3 * 0.58);
  expect(widestChunkEm('CHAT')).toBeCloseTo(4 * 0.72);
  expect(widestChunkEm('É')).toBeCloseTo(0.72);
});

test('seul compte le plus large morceau entre deux espaces', () => {
  expect(widestChunkEm('Brosse à dents')).toBeCloseTo(widestChunkEm('Brosse'));
});

test('on peut passer à la ligne après un trait d’union, qui reste avec le morceau de gauche', () => {
  expect(widestChunkEm('Mont-Saint-Michel')).toBeCloseTo(widestChunkEm('Michel'));
  expect(widestChunkEm('Saint-Lô')).toBeCloseTo(widestChunkEm('Saint') + 0.58);
});

test('texte vide ou sans lettre : jamais zéro (le CSS divise par cette valeur)', () => {
  for (const t of ['', ' ', '-', '…']) expect(widestChunkEm(t), t).toBeGreaterThan(0);
});
