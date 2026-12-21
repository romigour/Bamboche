import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import Dawn from './Dawn.svelte';

beforeEach(() => vi.useFakeTimers({ toFake: ['Date'] }));
afterEach(() => vi.useRealTimers());

test('personne', () => {
  render(Dawn, { deaths: [], oncontinue: () => {} });
  expect(screen.getByText('Le village se réveille')).toBeInTheDocument();
  expect(screen.getByText("Personne n'est mort cette nuit")).toBeInTheDocument();
});

test('un mort', () => {
  render(Dawn, { deaths: [{ id: 'e', name: 'Tom', role: 'voyante' }], oncontinue: () => {} });
  expect(screen.getByText('Cette nuit, le village a perdu Tom')).toBeInTheDocument();
  expect(screen.getByText('Tom : Voyante')).toBeInTheDocument();
});

test('deux morts, dans l’ordre reçu, avec leur rôle', () => {
  render(Dawn, {
    deaths: [
      { id: 'b', name: 'Léa', role: 'voyante' },
      { id: 'e', name: 'Tom', role: 'villageois' },
    ],
    oncontinue: () => {},
  });
  expect(screen.getByText('Cette nuit, le village a perdu Léa et Tom')).toBeInTheDocument();
  expect(screen.getByText('Léa : Voyante')).toBeInTheDocument();
  expect(screen.getByText('Tom : Villageois')).toBeInTheDocument();
});

test('trois morts', () => {
  render(Dawn, {
    deaths: [
      { id: 'b', name: 'Léa', role: 'voyante' },
      { id: 'e', name: 'Tom', role: 'villageois' },
      { id: 'm', name: 'Max', role: 'loup' },
    ],
    oncontinue: () => {},
  });
  expect(screen.getByText('Cette nuit, le village a perdu Léa, Tom et Max')).toBeInTheDocument();
});

test('« Continuer » : ignoré juste après l’ouverture, accepté ensuite', async () => {
  const oncontinue = vi.fn();
  render(Dawn, { deaths: [], oncontinue });
  await fireEvent.click(screen.getByRole('button', { name: 'Continuer' }));
  expect(oncontinue).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1000);
  await fireEvent.click(screen.getByRole('button', { name: 'Continuer' }));
  expect(oncontinue).toHaveBeenCalledOnce();
});
