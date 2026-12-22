import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import NightPick from './NightPick.svelte';
import { expectNoVividFill } from './noVividFill';

/** Retour tactile des boutons (clic sonore, vibration) : jamais la nuit. */
const fb = vi.hoisted(() => ({ tap: vi.fn() }));
vi.mock('../../../../lib/feedback', async (importOriginal) => ({ ...(await importOriginal<typeof import('../../../../lib/feedback')>()), tap: fb.tap }));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  fb.tap.mockClear();
});
afterEach(() => vi.useRealTimers());

const candidates = [
  { id: 't', name: 'Tom' },
  { id: 'l', name: 'Léa' },
  { id: 'm', name: 'Max' },
];
const button = (name: string) => screen.getByRole('button', { name });
/** Tap après le temps mort. */
async function tap(name: string) {
  vi.advanceTimersByTime(1000);
  await fireEvent.click(button(name));
}

test('un tap au montage est ignoré, la confirmation ne se valide pas au double tap', async () => {
  const onconfirm = vi.fn();
  render(NightPick, { title: 'Qui veux-tu découvrir ?', candidates, onconfirm });
  await fireEvent.click(button('Tom'));
  expect(screen.queryByText('Tom ?')).toBeNull();
  await tap('Tom');
  expect(screen.getByText('Tom ?')).toBeInTheDocument();
  await fireEvent.click(button('Valider'));
  expect(onconfirm).not.toHaveBeenCalled();
  await tap('Valider');
  expect(onconfirm).toHaveBeenCalledOnce();
  expect(onconfirm).toHaveBeenCalledWith(['t']);
});

test('deux noms pour Cupidon', async () => {
  const onconfirm = vi.fn();
  render(NightPick, { title: 'Choisis les deux amoureux', candidates, count: 2, onconfirm });
  await tap('Tom');
  expect(button('Tom')).toHaveAttribute('aria-pressed', 'true');
  expect(screen.queryByText(/\?$/)).toBeNull();
  await tap('Léa');
  expect(screen.getByText('Tom et Léa ?')).toBeInTheDocument();
  await tap('Valider');
  expect(onconfirm).toHaveBeenCalledOnce();
  expect(onconfirm).toHaveBeenCalledWith(['t', 'l']);
});

test('un second tap sur un nom le retire', async () => {
  const onconfirm = vi.fn();
  render(NightPick, { title: 'Choisis les deux amoureux', candidates, count: 2, onconfirm });
  await tap('Tom');
  await tap('Tom');
  expect(button('Tom')).toHaveAttribute('aria-pressed', 'false');
  await tap('Léa');
  await tap('Max');
  expect(screen.getByText('Léa et Max ?')).toBeInTheDocument();
});

test('le titre est affiché sur la liste ; Changer revient à la liste avec un nouveau temps mort', async () => {
  const onconfirm = vi.fn();
  render(NightPick, { title: 'Qui veux-tu découvrir ?', candidates, onconfirm });
  expect(screen.getByText('Qui veux-tu découvrir ?')).toBeInTheDocument();
  await tap('Tom');
  await tap('Changer');
  expect(screen.queryByText('Tom ?')).toBeNull();
  await fireEvent.click(button('Léa'));
  expect(screen.queryByText('Léa ?')).toBeNull();
  await tap('Léa');
  expect(screen.getByText('Léa ?')).toBeInTheDocument();
  await tap('Valider');
  expect(onconfirm).toHaveBeenCalledWith(['l']);
});

test('extra : une touche sous la liste, gardée par le temps mort, sans confirmation', async () => {
  const onconfirm = vi.fn();
  const onpick = vi.fn();
  render(NightPick, { title: "Tuer quelqu'un ?", candidates, extra: { label: 'Personne', onpick }, onconfirm });
  await fireEvent.click(button('Personne'));
  expect(onpick).not.toHaveBeenCalled();
  await tap('Personne');
  expect(onpick).toHaveBeenCalledOnce();
  expect(onconfirm).not.toHaveBeenCalled();
});

test('jamais de bouton jaune ni d’aplat vif', async () => {
  const { container } = render(NightPick, {
    title: "Tuer quelqu'un ?",
    candidates,
    extra: { label: 'Personne', onpick: () => {} },
    onconfirm: () => {},
  });
  expectNoVividFill(container);
  await tap('Tom');
  expectNoVividFill(container);
});

test('aucun clic ni vibration : noms, Changer, Valider, choix en plus', async () => {
  const onpick = vi.fn();
  const a = render(NightPick, { title: 'Qui veux-tu découvrir ?', candidates, onconfirm: vi.fn() });
  await tap('Tom');
  await tap('Changer');
  await tap('Tom');
  await tap('Valider');
  a.unmount();
  render(NightPick, { title: "Tuer quelqu'un ?", candidates, extra: { label: 'Personne', onpick }, onconfirm: vi.fn() });
  await tap('Personne');
  expect(onpick).toHaveBeenCalledOnce();
  expect(fb.tap).not.toHaveBeenCalled();
});
