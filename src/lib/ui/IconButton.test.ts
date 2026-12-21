import { fireEvent, render, screen } from '@testing-library/svelte';
import { beforeEach, expect, test, vi } from 'vitest';
import IconButton from './IconButton.svelte';

const fb = vi.hoisted(() => ({ tap: vi.fn() }));
vi.mock('../feedback', async (importOriginal) => ({ ...(await importOriginal<typeof import('../feedback')>()), tap: fb.tap }));

beforeEach(() => fb.tap.mockClear());

test('un clic appelle onclick avec le retour tactile', async () => {
  const onclick = vi.fn();
  render(IconButton, { icon: 'pause', label: 'Pause', onclick });
  await fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
  expect(onclick).toHaveBeenCalledOnce();
  expect(fb.tap).toHaveBeenCalledOnce();
});

test('quiet : onclick sans clic sonore ni vibration', async () => {
  const onclick = vi.fn();
  render(IconButton, { icon: 'pause', label: 'Pause', quiet: true, onclick });
  await fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
  expect(onclick).toHaveBeenCalledOnce();
  expect(fb.tap).not.toHaveBeenCalled();
});
