import { fireEvent, render, screen, within } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { expect, test, vi } from 'vitest';
import { players } from '../../../lib/players';
import { DEFAULT_SPECIALS } from '../logic/roles';
import LoupGarouApp from '../LoupGarouApp.svelte';
import { abandonLoupGarou, lgGame } from '../session';
import { lgMayor, lgSpecials } from '../setup';
import { VOICE_CREDIT } from '../voice/phrases';
import Setup from './Setup.svelte';

const setPlayers = (n: number) => players.set(Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `J${i}` })));
const lancer = () => screen.getByRole('button', { name: /Lancer/ });

test('8 joueurs : 2 loups proposés, tous les rôles, Lancer actif', async () => {
  setPlayers(8);
  lgSpecials.set([...DEFAULT_SPECIALS]);
  const onstart = vi.fn();
  render(Setup, { onstart, onback: () => {} });
  expect(screen.getByText('2 loups · Voyante · Sorcière · Chasseur · Cupidon · Petite fille · 1 villageois')).toBeInTheDocument();
  await fireEvent.click(lancer());
  expect(onstart).toHaveBeenCalledWith(2);
});

test('5 joueurs avec tous les rôles : message, puis retirer la Petite fille débloque', async () => {
  setPlayers(5);
  lgSpecials.set([...DEFAULT_SPECIALS]);
  render(Setup, { onstart: () => {}, onback: () => {} });
  expect(screen.getByText('Trop de rôles pour 5 joueurs : retires-en un.')).toBeInTheDocument();
  expect(lancer()).toBeDisabled();
  await fireEvent.click(screen.getByRole('switch', { name: 'Petite fille' }));
  expect(lancer()).toBeEnabled();
  expect(get(lgSpecials)).not.toContain('petitefille');
});

test('4 joueurs : il en faut 5', () => {
  setPlayers(4);
  lgSpecials.set([...DEFAULT_SPECIALS]);
  render(Setup, { onstart: () => {}, onback: () => {} });
  expect(screen.getByText('Il faut au moins 5 joueurs.')).toBeInTheDocument();
  expect(lancer()).toBeDisabled();
});

test('un rôle réactivé reprend sa place dans l’ordre des rôles', async () => {
  setPlayers(8);
  lgSpecials.set([...DEFAULT_SPECIALS]);
  render(Setup, { onstart: () => {}, onback: () => {} });
  const voyante = screen.getByRole('switch', { name: 'Voyante' });
  await fireEvent.click(voyante);
  expect(voyante).toHaveAttribute('aria-checked', 'false');
  await fireEvent.click(voyante);
  expect(get(lgSpecials)).toEqual([...DEFAULT_SPECIALS]);
});

test('le nombre de loups choisi est transmis et reste dans les bornes si les joueurs changent', async () => {
  setPlayers(8);
  lgSpecials.set([]);
  const onstart = vi.fn();
  render(Setup, { onstart, onback: () => {} });
  const plus = screen.getByRole('button', { name: 'Un loup de plus' });
  await fireEvent.click(plus);
  expect(plus).toBeDisabled(); // 8 joueurs : 3 loups au plus
  await fireEvent.click(lancer());
  expect(onstart).toHaveBeenLastCalledWith(3);

  setPlayers(5);
  await Promise.resolve();
  await fireEvent.click(lancer());
  expect(onstart).toHaveBeenLastCalledWith(2);
});

test('le crédit de la voix reste affiché quand la composition est invalide', () => {
  setPlayers(4);
  render(Setup, { onstart: () => {}, onback: () => {} });
  expect(screen.getByText(VOICE_CREDIT!)).toBeInTheDocument();
});

test('Lancer démarre une partie avec les joueurs, les loups et les rôles choisis', async () => {
  abandonLoupGarou();
  setPlayers(8);
  lgSpecials.set(['voyante', 'sorciere']);
  render(LoupGarouApp, { onhome: () => {} });
  await fireEvent.click(lancer());
  expect(get(lgGame)?.composition).toEqual({ wolves: 2, specials: ['voyante', 'sorciere'], mayor: false });
  expect(get(lgGame)?.players).toHaveLength(8);
  abandonLoupGarou();
});

test('« Configurer les joueurs » ouvre la liste des joueurs, avec retour à la préparation', async () => {
  setPlayers(3);
  render(Setup, { onstart: () => {}, onback: () => {} });
  await fireEvent.click(screen.getByRole('button', { name: /Configurer les joueurs/ }));
  const [path, qs] = location.hash.slice(1).split('?');
  expect(path).toBe('/joueurs');
  expect(new URLSearchParams(qs).get('retour')).toBe('/loupgarou');
  location.hash = '';
});

test('les rôles sont rangés par camp, avec les places restantes', async () => {
  setPlayers(8);
  lgSpecials.set(['voyante']);
  render(Setup, { onstart: () => {}, onback: () => {} });
  const village = screen.getByRole('group', { name: 'Village' });
  const wolves = screen.getByRole('group', { name: 'Loups et solitaires' });
  const names = (el: HTMLElement) => within(el).getAllByRole('switch').map((x) => x.querySelector('.label')!.textContent);
  expect(names(village)).toEqual(['Voyante', 'Sorcière', 'Chasseur', 'Cupidon', 'Petite fille', 'Salvateur', 'Ancien', 'Idiot du village', 'Corbeau']);
  expect(names(wolves)).toEqual(['Chien-loup', 'Loup blanc']);
  expect(screen.getByText('Il reste 5 places')).toBeInTheDocument();
  for (const name of ['Salvateur', 'Ancien', 'Corbeau', 'Chasseur']) await fireEvent.click(screen.getByRole('switch', { name }));
  expect(screen.getByText('Il reste 1 place')).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('switch', { name: 'Cupidon' }));
  expect(screen.getByText('Toutes les places sont prises')).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('switch', { name: 'Sorcière' }));
  expect(screen.getByText('1 rôle de trop')).toBeInTheDocument();
  expect(lancer()).toBeDisabled();
});

test('le Loup blanc compte parmi les loups : le nombre de loups proposé s’ajuste', async () => {
  setPlayers(6);
  lgSpecials.set([]);
  const onstart = vi.fn();
  render(Setup, { onstart, onback: () => {} });
  await fireEvent.click(screen.getByRole('button', { name: 'Un loup de plus' }));
  await fireEvent.click(screen.getByRole('switch', { name: 'Loup blanc' }));
  await fireEvent.click(lancer());
  expect(onstart).toHaveBeenCalledWith(1);
});

test('option Maire : elle ne prend pas de place, et la partie la garde', async () => {
  abandonLoupGarou();
  setPlayers(8);
  lgSpecials.set([]);
  lgMayor.set(false);
  render(LoupGarouApp, { onhome: () => {} });
  expect(screen.getByText('Il reste 6 places')).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('switch', { name: 'Maire' }));
  expect(screen.getByText('Il reste 6 places')).toBeInTheDocument();
  expect(screen.getByText('2 loups · 6 villageois · avec un Maire')).toBeInTheDocument();
  await fireEvent.click(lancer());
  expect(get(lgGame)?.composition).toEqual({ wolves: 2, specials: [], mayor: true });
  abandonLoupGarou();
  lgMayor.set(false);
});
