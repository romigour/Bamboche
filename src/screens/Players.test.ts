import { fireEvent, render, screen } from '@testing-library/svelte';
import { tick } from 'svelte';
import { get } from 'svelte/store';
import { beforeEach, expect, test, vi } from 'vitest';
import { soundOn } from '../lib/feedback';
import { players } from '../lib/players';
import { initUpdater, resetUpdaterForTests, type RegisterFn } from '../lib/update';
import Players from './Players.svelte';

type Opts = Parameters<RegisterFn>[0];
let opts: Opts;

/** Simule un service worker enregistré, sans nouvelle version sur le serveur. */
function registerFakeSW() {
  const reg = { update: vi.fn(async () => {}), installing: null, waiting: null };
  initUpdater((o) => {
    opts = o;
    return async () => {};
  });
  opts.onRegisteredSW?.('sw.js', reg as unknown as ServiceWorkerRegistration);
}

beforeEach(() => resetUpdaterForTests());

test('sans service worker : bouton désactivé et « Indisponible »', () => {
  render(Players, { onback: () => {} });
  expect(screen.getByRole('button', { name: 'Rechercher une mise à jour' })).toBeDisabled();
  expect(screen.getByText('Indisponible')).toBeInTheDocument();
});

test('affiche la version quand aucun message', () => {
  registerFakeSW();
  render(Players, { onback: () => {} });
  expect(screen.getByRole('button', { name: 'Rechercher une mise à jour' })).toBeEnabled();
  expect(screen.getByText('Version 0.0.0-test · 15/11/2026 · abc1234')).toBeInTheDocument();
});

test('appui → « Bamboche est à jour »', async () => {
  registerFakeSW();
  render(Players, { onback: () => {} });
  await fireEvent.click(screen.getByRole('button', { name: 'Rechercher une mise à jour' }));
  expect(await screen.findByText('Bamboche est à jour')).toBeInTheDocument();
});

test('version téléchargée → libellé « Installer la mise à jour »', async () => {
  registerFakeSW();
  render(Players, { onback: () => {} });
  opts.onNeedRefresh?.();
  await tick();
  expect(screen.getByRole('button', { name: 'Installer la mise à jour' })).toBeInTheDocument();
});

test('toute la ligne est le bouton, le message en est la description', () => {
  render(Players, { onback: () => {} });
  const btn = screen.getByRole('button', { name: 'Rechercher une mise à jour' });
  expect(btn).toHaveAccessibleDescription('Indisponible');
  expect(btn.querySelector('svg')).not.toBeNull(); // l'icône fait partie de la zone tactile
});

test('activer les sons confirme par une vibration, les couper reste silencieux', async () => {
  const vib = vi.fn();
  Object.defineProperty(navigator, 'vibrate', { value: vib, configurable: true });
  soundOn.set(false);
  render(Players, { onback: () => {} });
  const sw = screen.getByRole('switch', { name: 'Sons et vibrations' });
  await fireEvent.click(sw);
  expect(get(soundOn)).toBe(true);
  expect(vib).toHaveBeenCalledOnce();
  vib.mockClear();
  await fireEvent.click(sw);
  expect(get(soundOn)).toBe(false);
  expect(vib).not.toHaveBeenCalled();
});

test('ajouter un nom déjà pris l’explique et garde la saisie, jusqu’à ce qu’on la change', async () => {
  players.set([{ id: 'a', name: 'Léa' }]);
  render(Players, { onback: () => {} });
  const champ = screen.getByLabelText('Nom du joueur');
  await fireEvent.input(champ, { target: { value: 'lea' } });
  expect(screen.queryByRole('alert')).toBeNull(); // rien tant qu'on tape
  await fireEvent.click(screen.getByRole('button', { name: 'Ajouter' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Ce nom est déjà pris : ajoute une initiale.');
  expect(champ).toHaveValue('lea');
  await fireEvent.input(champ, { target: { value: 'Léa M.' } });
  expect(screen.queryByRole('alert')).toBeNull();
  await fireEvent.click(screen.getByRole('button', { name: 'Ajouter' }));
  expect(get(players).map((p) => p.name)).toEqual(['Léa', 'Léa M.']);
  players.set([]);
});

test('renommer avec le nom d’un autre joueur l’explique et ne change rien', async () => {
  players.set([{ id: 'a', name: 'Léa' }, { id: 'b', name: 'Tom' }]);
  render(Players, { onback: () => {} });
  await fireEvent.click(screen.getByRole('button', { name: 'Renommer Tom' }));
  await fireEvent.input(screen.getByLabelText('Nouveau nom'), { target: { value: 'Léa' } });
  await fireEvent.click(screen.getByRole('button', { name: 'Valider le nom' }));
  expect(screen.getByRole('alert')).toHaveTextContent('Ce nom est déjà pris : ajoute une initiale.');
  expect(get(players).map((p) => p.name)).toEqual(['Léa', 'Tom']);
  players.set([]);
});
