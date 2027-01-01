import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Winner } from '../logic/state';
import GameEnd from './GameEnd.svelte';

beforeEach(() => vi.useFakeTimers({ toFake: ['Date'] }));
afterEach(() => vi.useRealTimers());

const players = [
  { id: 't', name: 'Tom', role: 'loup' as const, alive: false, lover: true },
  { id: 'l', name: 'Léa', role: 'voyante' as const, alive: true, lover: true },
  { id: 'm', name: 'Max', role: 'villageois' as const, alive: true, lover: false },
];

test.each<[Winner, string]>([
  ['village', 'Le village a gagné !'],
  ['loups', 'Les loups-garous ont gagné !'],
  ['loupblanc', 'Le Loup blanc a gagné !'],
  ['amoureux', 'Les amoureux ont gagné !'],
  ['personne', "Personne n'a gagné"],
])('%s', (winner, title) => {
  render(GameEnd, { winner, players, onreplay: () => {}, onhome: () => {} });
  expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
});

test('le camp choisi par le Chien-loup est révélé à la fin', () => {
  const dog = { id: 'd', name: 'Zoé', role: 'chienloup' as const, chosenCamp: 'loups' as const, alive: true, lover: false };
  render(GameEnd, { winner: 'loups', players: [dog], onreplay: () => {}, onhome: () => {} });
  expect(screen.getByText('Chien-loup, côté loups')).toBeInTheDocument();
});

test('rôles de tous, couple marqué, Rejouer', async () => {
  const onreplay = vi.fn();
  const onhome = vi.fn();
  render(GameEnd, { winner: 'village', players, onreplay, onhome });
  const rows = screen.getAllByRole('listitem');
  expect(rows.map((r) => r.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
    'Tom Loup-garou en couple',
    'Léa Voyante en couple',
    'Max Villageois',
  ]);
  expect(rows[0]).toHaveClass('dead');
  expect(rows[1]).not.toHaveClass('dead');
  await fireEvent.click(screen.getByRole('button', { name: 'Rejouer' }));
  await fireEvent.click(screen.getByRole('button', { name: 'Accueil' }));
  expect(onreplay).not.toHaveBeenCalled();
  expect(onhome).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1000);
  await fireEvent.click(screen.getByRole('button', { name: 'Rejouer' }));
  await fireEvent.click(screen.getByRole('button', { name: 'Accueil' }));
  expect(onreplay).toHaveBeenCalledOnce();
  expect(onhome).toHaveBeenCalledOnce();
});
