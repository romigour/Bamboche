import { fireEvent, render, screen } from '@testing-library/svelte';
import type { ComponentProps } from 'svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import Ready from './Ready.svelte';

beforeEach(() => vi.useFakeTimers({ toFake: ['Date'] }));
afterEach(() => vi.useRealTimers());

function setup(over: Partial<ComponentProps<typeof Ready>> = {}) {
  const p = { first: true, testing: 'idle' as const, ontest: vi.fn(), onlaunch: vi.fn(), onpause: vi.fn(), ...over };
  render(Ready, p);
  return p;
}

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const wait = () => vi.advanceTimersByTime(1000);

test('première nuit : Tester le son et Lancer la nuit', async () => {
  const p = setup();
  expect(screen.getByText('Posez le téléphone au milieu')).toBeInTheDocument();
  expect(screen.getByText("Montez le son : c'est la voix qui mène la nuit.")).toBeInTheDocument();
  wait();
  await click('Tester le son');
  await click('Lancer la nuit');
  expect(p.ontest).toHaveBeenCalledOnce();
  expect(p.onlaunch).toHaveBeenCalledOnce();
});

test('nuits suivantes : seulement Lancer la nuit', () => {
  setup({ first: false });
  expect(screen.getByText('La nuit va tomber')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Lancer la nuit' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Tester le son' })).toBeNull();
});

test('pendant le test, « Tester le son » est désactivé', () => {
  setup({ testing: 'playing' });
  expect(screen.getByRole('button', { name: 'Tester le son' })).toBeDisabled();
});

test('son bloqué au test', () => {
  setup({ testing: 'bloque' });
  expect(screen.getByText('Le son ne marche pas : vérifie le volume et réessaie.')).toBeInTheDocument();
});

test('un tap juste après l’ouverture est ignoré, sauf Pause', async () => {
  const p = setup();
  await click('Tester le son');
  await click('Lancer la nuit');
  await click('Pause');
  expect(p.ontest).not.toHaveBeenCalled();
  expect(p.onlaunch).not.toHaveBeenCalled();
  expect(p.onpause).toHaveBeenCalledOnce();
});
