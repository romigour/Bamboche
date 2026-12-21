import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import PauseSheet from './PauseSheet.svelte';

/** Retour tactile des boutons (clic sonore, vibration) : jamais la nuit. */
const fb = vi.hoisted(() => ({ tap: vi.fn() }));
vi.mock('../../../lib/feedback', async (importOriginal) => ({ ...(await importOriginal<typeof import('../../../lib/feedback')>()), tap: fb.tap }));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  fb.tap.mockClear();
});
afterEach(() => vi.useRealTimers());

const candidates = [
  { id: 'p1', name: 'Léa' },
  { id: 'p2', name: 'Tom' },
];

function setup(night: boolean) {
  const fns = { onresume: vi.fn(), onreveal: vi.fn(), onquit: vi.fn() };
  render(PauseSheet, { night, candidates, ...fns });
  return fns;
}

async function click(name: string | RegExp) {
  vi.advanceTimersByTime(1000);
  await fireEvent.click(screen.getByRole('button', { name }));
}

test('la nuit : pas de « Revoir mon rôle »', async () => {
  const { onresume } = setup(true);
  expect(screen.queryByRole('button', { name: 'Revoir mon rôle' })).toBeNull();
  expect(screen.queryByText('Léa')).toBeNull();
  expect(screen.getByRole('button', { name: 'Quitter la partie' })).toBeInTheDocument();
  await click(/Reprendre/);
  expect(onresume).toHaveBeenCalledOnce();
});

test('la nuit : aucun bouton jaune ni rouge, même pour confirmer la sortie', async () => {
  setup(true);
  expect(document.querySelector('.v-pop, .v-ko')).toBeNull();
  await click('Quitter la partie');
  expect(screen.getByRole('button', { name: 'Oui, quitter' })).toBeInTheDocument();
  expect(document.querySelector('.v-pop, .v-ko')).toBeNull();
});

test('le jour : Revoir mon rôle → choisir son nom → onreveal', async () => {
  const { onreveal } = setup(false);
  expect(screen.queryByRole('button', { name: 'Léa' })).toBeNull();
  await click('Revoir mon rôle');
  expect(screen.getByRole('button', { name: 'Léa' })).toBeInTheDocument();
  await click('Tom');
  expect(onreveal).toHaveBeenCalledWith('p2');
});

test('Quitter demande confirmation', async () => {
  const { onquit } = setup(false);
  await click('Quitter la partie');
  expect(screen.getByText('Quitter la partie ? Elle sera perdue.')).toBeInTheDocument();
  expect(onquit).not.toHaveBeenCalled();
  await click('Non, on continue');
  expect(screen.queryByText('Quitter la partie ? Elle sera perdue.')).toBeNull();
  await click('Quitter la partie');
  await click('Oui, quitter');
  expect(onquit).toHaveBeenCalledOnce();
});

test('un double tap sur « Quitter la partie » ne confirme pas la sortie', async () => {
  const { onquit } = setup(false);
  await click('Quitter la partie');
  await fireEvent.click(screen.getByRole('button', { name: 'Oui, quitter' }));
  expect(onquit).not.toHaveBeenCalled();
});

test('la nuit : aucun clic ni vibration', async () => {
  const { onresume, onquit } = setup(true);
  await click(/Reprendre/);
  await click('Quitter la partie');
  await click('Non, on continue');
  await click('Quitter la partie');
  await click('Oui, quitter');
  expect(onresume).toHaveBeenCalledOnce();
  expect(onquit).toHaveBeenCalledOnce();
  expect(fb.tap).not.toHaveBeenCalled();
});

test('le jour : les boutons gardent leur clic', async () => {
  setup(false);
  await click(/Reprendre/);
  expect(fb.tap).toHaveBeenCalledOnce();
});
