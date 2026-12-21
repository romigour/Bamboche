import { fireEvent, render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { expect, test, vi } from 'vitest';
import BigButton from './BigButton.svelte';

const fb = vi.hoisted(() => ({ tap: vi.fn() }));
vi.mock('../feedback', async (importOriginal) => ({ ...(await importOriginal<typeof import('../feedback')>()), tap: fb.tap }));

const label = (text: string) => createRawSnippet(() => ({ render: () => `<span>${text}</span>` }));

test('un clic appelle onclick', async () => {
  const onclick = vi.fn();
  render(BigButton, { variant: 'pop', onclick, children: label('Lancer') });
  await fireEvent.click(screen.getByRole('button', { name: 'Lancer' }));
  expect(onclick).toHaveBeenCalledOnce();
});

test('désactivé : attribut disabled et onclick non appelé', async () => {
  const onclick = vi.fn();
  render(BigButton, { variant: 'pop', disabled: true, onclick, children: label('Continuer') });
  const btn = screen.getByRole('button', { name: 'Continuer' });
  expect(btn).toBeDisabled();
  await fireEvent.click(btn);
  expect(onclick).not.toHaveBeenCalled();
});

test('un clic fait le retour tactile (clic sonore, vibration)', async () => {
  fb.tap.mockClear();
  render(BigButton, { variant: 'pop', children: label('Lancer') });
  await fireEvent.click(screen.getByRole('button', { name: 'Lancer' }));
  expect(fb.tap).toHaveBeenCalledOnce();
});

test('quiet : onclick sans clic sonore ni vibration', async () => {
  fb.tap.mockClear();
  const onclick = vi.fn();
  render(BigButton, { variant: 'secondary', quiet: true, onclick, children: label('Valider') });
  await fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
  expect(onclick).toHaveBeenCalledOnce();
  expect(fb.tap).not.toHaveBeenCalled();
});
