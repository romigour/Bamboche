import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import Election from './Election.svelte';

beforeEach(() => vi.useFakeTimers({ toFake: ['Date'] }));
afterEach(() => vi.useRealTimers());

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

test('choisir, confirmer, une seule fois', async () => {
  const p = { candidates: [{ id: 'i', name: 'Inès' }, { id: 't', name: 'Tom' }], onelect: vi.fn(), onpause: vi.fn() };
  render(Election, p);
  expect(screen.getByRole('heading', { name: 'Élisez le Maire' })).toBeInTheDocument();
  await click('Tom'); // double tap venu de l'écran précédent
  expect(screen.queryByText('Élire Tom ?')).toBeNull();
  vi.advanceTimersByTime(1000);
  await click('Tom');
  expect(screen.getByText('Élire Tom ?')).toBeInTheDocument();
  vi.advanceTimersByTime(1000);
  await click('Oui');
  await click('Oui');
  expect(p.onelect).toHaveBeenCalledOnce();
  expect(p.onelect).toHaveBeenCalledWith('t');
  await click('Pause');
  expect(p.onpause).toHaveBeenCalledOnce();
});
