import { render } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { afterEach, expect, test, vi } from 'vitest';
import { createGame } from './logic/game';
import { game } from './session';

const wl = vi.hoisted(() => ({ keepAwake: vi.fn(async () => {}), releaseAwake: vi.fn(async () => {}) }));
vi.mock('../../lib/wakelock', () => wl);

import Play from './Play.svelte';

afterEach(() => {
  vi.useRealTimers();
  game.set(null);
});

test('l’écran reste allumé pendant toute la partie, pas seulement pendant les tours', () => {
  game.set(
    createGame(
      [
        { id: 'A', name: 'Les Flamants', color: 'blindtest', playerIds: ['a', 'b'] },
        { id: 'B', name: 'Les Pingouins', color: 'hipster', playerIds: ['c', 'd'] },
      ],
      ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id })),
      [{ id: 'c0', text: 'Chat' }],
      { turnSeconds: 30, rounds: 1 },
    ),
  );
  const { unmount } = render(Play);
  expect(wl.keepAwake).toHaveBeenCalled();
  unmount();
  expect(wl.releaseAwake).toHaveBeenCalled();
  game.set(null);
});

const fb = vi.hoisted(() => ({ play: vi.fn(), vibrate: vi.fn(), tap: vi.fn() }));
vi.mock('../../lib/feedback', () => fb);

test('un tap juste après la fin du chrono joue quand même le signal de fin', async () => {
  const { fireEvent, screen } = await import('@testing-library/svelte');
  const { beginRound, startTurn } = await import('./logic/game');
  const base = createGame(
    [
      { id: 'A', name: 'Les Flamants', color: 'blindtest', playerIds: ['a', 'b'] },
      { id: 'B', name: 'Les Pingouins', color: 'hipster', playerIds: ['c', 'd'] },
    ],
    ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id })),
    [{ id: 'c0', text: 'Chat' }, { id: 'c1', text: 'Chien' }],
    { turnSeconds: 30, rounds: 1 },
  );
  // chrono terminé il y a 50 ms : l'intervalle de l'écran n'a pas encore vu la fin
  game.set(startTurn(beginRound(base), Date.now() - 30_050));
  fb.play.mockClear();
  render(Play);
  await fireEvent.click(screen.getByRole('button', { name: /Trouvé/ }));
  expect(fb.play).toHaveBeenCalledWith('end');
  expect(fb.play).not.toHaveBeenCalledWith('found');
  game.set(null);
});

/** Partie d'une manche, tour lancé il y a `ago` ms, avec `n` cartes en jeu. */
async function startedTurn(n: number, ago = 0) {
  const { beginRound, startTurn } = await import('./logic/game');
  const base = createGame(
    [
      { id: 'A', name: 'Les Flamants', color: 'blindtest', playerIds: ['a', 'b'] },
      { id: 'B', name: 'Les Pingouins', color: 'hipster', playerIds: ['c', 'd'] },
    ],
    ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id })),
    ['Chat', 'Chien', 'Loup'].slice(0, n).map((text, i) => ({ id: `c${i}`, text })),
    { turnSeconds: 30, rounds: 1 },
  );
  game.set(startTurn(beginRound(base), Date.now() - ago));
}

test('trouver la dernière carte ouvre le récap, puis termine la manche', async () => {
  const { fireEvent, screen } = await import('@testing-library/svelte');
  vi.useFakeTimers({ toFake: ['Date'] });
  await startedTurn(1);
  render(Play);
  vi.advanceTimersByTime(1000);
  await fireEvent.click(screen.getByRole('button', { name: /Trouvé/ }));
  expect(get(game)?.phase).toBe('turnRecap');
  vi.advanceTimersByTime(1000);
  await fireEvent.click(screen.getByRole('button', { name: 'Voir les scores' }));
  expect(get(game)?.phase).toBe('roundEnd');
  expect(get(game)?.scores.A).toEqual([1]);
  game.set(null);
});

test('à la fin du chrono, le signal de fin n’est joué qu’une fois', async () => {
  const { screen } = await import('@testing-library/svelte');
  await startedTurn(2, 29_950);
  fb.play.mockClear();
  render(Play);
  expect(await screen.findByText('Temps écoulé !')).toBeInTheDocument();
  expect(fb.play.mock.calls.filter(([sound]) => sound === 'end')).toHaveLength(1);
  game.set(null);
});

test('quitter l’écran en plein tour met la partie en pause', async () => {
  await startedTurn(2);
  const { unmount } = render(Play);
  unmount();
  expect(get(game)?.phase).toBe('turn');
  expect(get(game)?.turn?.endsAt).toBeNull();
  game.set(null);
});

/** Taps au même endroit de l'écran : le bouton du bas change de sens d'un écran à l'autre. */
async function tapper(name: string) {
  const { fireEvent, screen } = await import('@testing-library/svelte');
  await fireEvent.click(screen.getByRole('button', { name }));
}

test('un tap arrivé juste après la fin du chrono ne valide pas le récap', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
  await startedTurn(2, 29_950);
  render(Play);
  await vi.advanceTimersByTimeAsync(100);
  expect(get(game)?.phase).toBe('turnRecap');
  // « Trouvé ! » était visé : le doigt arrive après le changement d'écran, le temps de réagir
  await vi.advanceTimersByTimeAsync(500);
  await tapper('Équipe suivante');
  expect(get(game)?.phase).toBe('turnRecap');
  await vi.advanceTimersByTimeAsync(1000);
  await tapper('Équipe suivante');
  expect(get(game)?.phase).toBe('turnStart');
});

test('un double tap sur « Équipe suivante » ne lance pas le chrono de l’équipe suivante', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
  await startedTurn(2, 29_950);
  render(Play);
  await vi.advanceTimersByTimeAsync(2000);
  await tapper('Équipe suivante');
  await tapper('Lancer');
  expect(get(game)?.phase).toBe('turnStart');
  await vi.advanceTimersByTimeAsync(1000);
  await tapper('Lancer');
  expect(get(game)?.phase).toBe('turn');
});

test('un double tap en fin de manche ne saute ni les scores ni la règle suivante', async () => {
  const { beginRound, markFound, startTurn } = await import('./logic/game');
  vi.useFakeTimers({ toFake: ['Date'] });
  const base = createGame(
    [
      { id: 'A', name: 'Les Flamants', color: 'blindtest', playerIds: ['a', 'b'] },
      { id: 'B', name: 'Les Pingouins', color: 'hipster', playerIds: ['c', 'd'] },
    ],
    ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id })),
    [{ id: 'c0', text: 'Chat' }],
    { turnSeconds: 30, rounds: 2 },
  );
  game.set(markFound(startTurn(beginRound(base), Date.now()), Date.now()));
  render(Play);
  vi.advanceTimersByTime(1000);
  await tapper('Voir les scores');
  await tapper('Manche suivante');
  expect(get(game)?.phase).toBe('roundEnd');
  vi.advanceTimersByTime(1000);
  await tapper('Manche suivante');
  await tapper("C'est compris !");
  expect(get(game)?.phase).toBe('roundIntro');
  vi.advanceTimersByTime(1000);
  await tapper("C'est compris !");
  expect(get(game)?.phase).toBe('turnStart');
});
