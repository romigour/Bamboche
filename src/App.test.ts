import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { afterEach, expect, test, vi } from 'vitest';
import { createGame } from './games/timeup/logic/game';
import { createSheet } from './games/scores/logic/sheet';
import { currentSheet, finishSheet, scoreHistory } from './games/scores/session';
import { abandonGame, startGame } from './games/timeup/session';
import { getActiveGame } from './lib/activeGame';
import { navigate } from './lib/router';
import App from './App.svelte';

// La nuit du Loup-Garou coupe la voix en se démontant : pas de vrai lecteur audio ici.
vi.mock('./games/loupgarou/voice/narrator', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./games/loupgarou/voice/narrator')>()),
  createNarrator: () => ({ say: async () => {}, pause: async () => {}, stop: () => {} }),
}));

afterEach(() => vi.useRealTimers());

test('revenir à l’accueil pendant une partie propose de la reprendre, sans recharger', async () => {
  navigate('/');
  render(App);
  expect(screen.queryByText('Une partie est en cours')).toBeNull();
  startGame(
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
  await tick();
  navigate('/'); // bouton retour du téléphone
  await tick();
  expect(screen.getByText('Une partie est en cours')).toBeInTheDocument();
});

/** Partie de Time Up lancée, puis `path` ouvert (retour du téléphone, lien). */
async function partieEnCoursPuis(path: string) {
  navigate('/');
  render(App);
  startGame(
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
  await tick();
  navigate(path);
  await tick();
}

test.each(['/timeup', '/blindtest', '/undercover', '/loupgarou', '/animaux'])(
  'revenir sur la préparation %s pendant une partie propose de la reprendre au lieu de l’écraser',
  async (path) => {
    await partieEnCoursPuis(path);
    expect(screen.getByText('Une partie est en cours')).toBeInTheDocument();
    await fireEvent.click(screen.getByRole('button', { name: /Reprendre la partie/ }));
    expect(location.hash).toBe('#/timeup/partie');
    expect(screen.queryByText('Une partie est en cours')).toBeNull();
    abandonGame();
  },
);

test('Abandonner demande confirmation, et un double tap n’abandonne rien', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  await partieEnCoursPuis('/');
  await fireEvent.click(screen.getByRole('button', { name: 'Abandonner' }));
  expect(screen.getByText('Abandonner la partie ? Elle sera perdue.')).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: 'Oui, abandonner' }));
  expect(getActiveGame()).toEqual({ gameId: 'timeup' });
  vi.advanceTimersByTime(1000);
  await fireEvent.click(screen.getByRole('button', { name: 'Non, la garder' }));
  expect(screen.getByRole('button', { name: /Reprendre la partie/ })).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: 'Abandonner' }));
  vi.advanceTimersByTime(1000);
  await fireEvent.click(screen.getByRole('button', { name: 'Oui, abandonner' }));
  expect(getActiveGame()).toBeNull();
  expect(screen.queryByRole('dialog')).toBeNull();
});

test('une partie de Blindtest sauvegardée est proposée sur l’accueil', async () => {
  const { createBlindtest } = await import('./games/blindtest/logic/game');
  const { startBlindtest } = await import('./games/blindtest/session');
  const { playlistById } = await import('./games/blindtest/playlists');
  const ids = playlistById('hits-de-toujours')!.tracks.slice(0, 2).map((t) => t.id);
  navigate('/');
  render(App);
  startBlindtest(
    createBlindtest(
      [
        { id: 'A', name: 'Léa', color: 'blindtest', playerIds: ['a'] },
        { id: 'B', name: 'Hugo', color: 'hipster', playerIds: ['b'] },
      ],
      [
        { id: 'a', name: 'Léa' },
        { id: 'b', name: 'Hugo' },
      ],
      ids,
      'hits-de-toujours',
      { tracks: 2, listenSeconds: 20 },
    ),
  );
  await tick();
  navigate('/');
  await tick();
  expect(screen.getByText('Une partie est en cours')).toBeInTheDocument();
  expect(screen.getByText(/Blindtest · Extrait 1 \/ 2/)).toBeInTheDocument();
});

test('une partie de Loup-Garou sauvegardée est proposée sur l’accueil', async () => {
  const { game } = await import('./games/loupgarou/logic/fixtures');
  const { abandonLoupGarou, startLoupGarou } = await import('./games/loupgarou/session');
  const base = game({ a: 'loup', b: 'voyante', c: 'villageois', d: 'villageois', e: 'villageois' });
  navigate('/');
  render(App);
  startLoupGarou({ ...base, phase: 'night', night: { ...base.night, number: 2, steps: ['voyante', 'loups'], index: 0 } });
  await tick();
  expect(screen.getByRole('button', { name: 'Reprendre la nuit' })).toBeInTheDocument();
  navigate('/');
  await tick();
  expect(screen.getByText('Une partie est en cours')).toBeInTheDocument();
  expect(screen.getByText('Loup-Garou · Nuit 2')).toBeInTheDocument();
  expect(screen.getByText('5 joueurs en vie')).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: /Reprendre la partie/ }));
  expect(screen.getByRole('button', { name: 'Reprendre la nuit' })).toBeInTheDocument();
  abandonLoupGarou();
});

test('la carte Feuille de score ouvre le sous-menu', async () => {
  currentSheet.set(null);
  navigate('/');
  render(App);
  await fireEvent.click(screen.getByRole('button', { name: /Feuille de score/ }));
  expect(screen.getByText('Mille Sabords')).toBeInTheDocument();
});

test("une feuille en cours n'ouvre pas la reprise de l'accueil", async () => {
  currentSheet.set(createSheet('skyjo', [solo('a', 'Léa'), solo('b', 'Tom')], 100, 1000, 's1'));
  navigate('/');
  render(App);
  await tick();
  expect(screen.getByText('Partie en cours')).toBeInTheDocument();
  expect(screen.queryByText('Une partie est en cours')).toBeNull();
  currentSheet.set(null);
});

test('terminer la feuille mène au podium, sans retour au sous-menu', async () => {
  scoreHistory.set([]);
  currentSheet.set({
    ...createSheet('skyjo', [solo('a', 'Léa'), solo('b', 'Tom')], 100, 1000, 's9'),
    rounds: [[10, 20]],
  });
  navigate('/scores/partie');
  render(App);
  await tick();
  finishSheet(Date.now());
  await tick();
  await tick();
  expect(location.hash.startsWith('#/scores/resultat?id=')).toBe(true);
  expect(screen.getByText('Léa')).toBeInTheDocument();
  expect(screen.getByText('Tom')).toBeInTheDocument();
  scoreHistory.set([]);
});

function solo(id: string, name: string) {
  return { id, name, members: [name] };
}
