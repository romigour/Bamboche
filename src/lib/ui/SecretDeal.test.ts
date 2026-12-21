import { fireEvent, render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import SecretDeal from './SecretDeal.svelte';

beforeEach(() => vi.useFakeTimers({ toFake: ['Date'] }));
afterEach(() => vi.useRealTimers());

const props = {
  color: 'red',
  name: 'Léa',
  revealLabel: "C'est moi, voir mon rôle",
  secretTitle: 'Voyante',
  doneLabel: "J'ai retenu",
  onseen: () => {},
};
const voir = () => screen.getByRole('button', { name: "C'est moi, voir mon rôle" });

test('le secret est caché tant que le joueur ne touche pas', () => {
  render(SecretDeal, props);
  expect(screen.getByText('Léa')).toBeInTheDocument();
  expect(screen.queryByText('Voyante')).toBeNull();
});

test('après le temps mort, le tap montre le secret, puis onseen', async () => {
  const onseen = vi.fn();
  render(SecretDeal, { ...props, secretSubtitle: 'Tu vois une carte.', onseen });
  vi.advanceTimersByTime(1000);
  await fireEvent.click(voir());
  expect(screen.getByText('Voyante')).toBeInTheDocument();
  expect(screen.getByText('Tu vois une carte.')).toBeInTheDocument();
  expect(onseen).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1000);
  await fireEvent.click(screen.getByRole('button', { name: "J'ai retenu" }));
  expect(onseen).toHaveBeenCalledOnce();
});

test("le contenu secret en children n'apparaît qu'après le tap", async () => {
  const children = createRawSnippet(() => ({ render: () => '<span>Plage</span>' }));
  render(SecretDeal, { ...props, secretTitle: undefined, children });
  expect(screen.queryByText('Plage')).toBeNull();
  vi.advanceTimersByTime(1000);
  await fireEvent.click(voir());
  expect(screen.getByText('Plage')).toBeInTheDocument();
});

test('un tap juste au montage est ignoré', async () => {
  render(SecretDeal, props);
  await fireEvent.click(voir());
  expect(screen.queryByText('Voyante')).toBeNull();
  vi.advanceTimersByTime(1000);
  await fireEvent.click(voir());
  expect(screen.getByText('Voyante')).toBeInTheDocument();
});

test('Quitter : titre et sous-titre par défaut', async () => {
  const onquit = vi.fn();
  render(SecretDeal, { ...props, onquit });
  await fireEvent.click(screen.getByRole('button', { name: 'Quitter' }));
  expect(screen.getByText('Quitter la partie ?')).toBeInTheDocument();
  expect(screen.getByText('La partie sera perdue.')).toBeInTheDocument();
  await fireEvent.click(screen.getByRole('button', { name: 'Oui, quitter' }));
  expect(onquit).toHaveBeenCalledOnce();
});

test('Quitter : bouton rouge « Oui, quitter » par défaut', async () => {
  render(SecretDeal, { ...props, onquit: () => {} });
  await fireEvent.click(screen.getByRole('button', { name: 'Quitter' }));
  expect(screen.getByRole('button', { name: 'Oui, quitter' })).toHaveClass('v-ko');
});

test('Quitter : libellé et couleur du bouton donnés par le parent', async () => {
  const onquit = vi.fn();
  render(SecretDeal, {
    ...props,
    onquit,
    quitTitle: 'Revenir à la partie ?',
    quitSubtitle: 'Le rôle ne sera pas montré.',
    quitLabel: 'Oui, revenir',
    quitVariant: 'secondary',
  });
  await fireEvent.click(screen.getByRole('button', { name: 'Quitter' }));
  expect(screen.queryByRole('button', { name: 'Oui, quitter' })).toBeNull();
  const back = screen.getByRole('button', { name: 'Oui, revenir' });
  expect(back).toHaveClass('v-secondary');
  expect(back).not.toHaveClass('v-ko');
  await fireEvent.click(back);
  expect(onquit).toHaveBeenCalledOnce();
});

test('double tap sur « Non, on continue » : le secret reste caché', async () => {
  render(SecretDeal, { ...props, onquit: () => {} });
  vi.advanceTimersByTime(1000);
  await fireEvent.click(screen.getByRole('button', { name: 'Quitter' }));
  await fireEvent.click(screen.getByRole('button', { name: 'Non, on continue' }));
  await fireEvent.click(voir());
  expect(screen.queryByText('Voyante')).toBeNull();
  vi.advanceTimersByTime(1000);
  await fireEvent.click(voir());
  expect(screen.getByText('Voyante')).toBeInTheDocument();
});
