import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import WitchStep from './WitchStep.svelte';

beforeEach(() => vi.useFakeTimers({ toFake: ['Date'] }));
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
function setup(over: { victimName?: string | null; life?: boolean; death?: boolean } = {}) {
  const ondone = vi.fn();
  const view = render(WitchStep, { victimName: 'Tom', life: true, death: true, candidates, ondone, ...over });
  return { ondone, ...view };
}

test('sans potion : « Tu n’as plus de potion », OK → ondone({ save: false, poison: null })', async () => {
  const { ondone } = setup({ life: false, death: false });
  expect(screen.getByText('Les loups ont choisi Tom.')).toBeInTheDocument();
  expect(screen.getByText("Tu n'as plus de potion")).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Sauver' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Léa' })).toBeNull();
  await fireEvent.click(button('OK'));
  expect(ondone).not.toHaveBeenCalled();
  await tap('OK');
  expect(ondone).toHaveBeenCalledOnce();
  expect(ondone).toHaveBeenCalledWith({ save: false, poison: null });
});

test('sauver puis personne', async () => {
  const { ondone } = setup();
  // la victime est dite une fois : dans la question, sans « Les loups ont choisi » au-dessus
  expect(screen.getByText('Sauver Tom ?')).toBeInTheDocument();
  expect(screen.queryByText(/Les loups ont choisi/)).toBeNull();
  await tap('Sauver');
  // rien n'est décidé avant la toute fin
  expect(ondone).not.toHaveBeenCalled();
  expect(screen.getByText("Tuer quelqu'un ?")).toBeInTheDocument();
  expect(screen.queryByText(/Les loups ont choisi/)).toBeNull();
  await tap('Personne');
  expect(ondone).toHaveBeenCalledOnce();
  expect(ondone).toHaveBeenCalledWith({ save: true, poison: null });
});

test('ne pas sauver, tuer Max', async () => {
  const { ondone } = setup();
  await tap('Non');
  await tap('Max');
  expect(screen.getByText('Max ?')).toBeInTheDocument();
  await tap('Valider');
  expect(ondone).toHaveBeenCalledOnce();
  expect(ondone).toHaveBeenCalledWith({ save: false, poison: 'm' });
});

test('un double tap sur « Sauver » ne traverse pas vers la liste', async () => {
  const { ondone } = setup();
  await tap('Sauver');
  await fireEvent.click(button('Personne'));
  expect(ondone).not.toHaveBeenCalled();
  await tap('Personne');
  expect(ondone).toHaveBeenCalledOnce();
});

test('un tap au montage est ignoré', async () => {
  setup();
  await fireEvent.click(button('Sauver'));
  expect(screen.getByText('Sauver Tom ?')).toBeInTheDocument();
});

test('sans potion de vie : la victime, puis directement le choix du poison', async () => {
  const { ondone } = setup({ life: false });
  expect(screen.getByText('Les loups ont choisi Tom.')).toBeInTheDocument();
  expect(screen.queryByText('Sauver Tom ?')).toBeNull();
  expect(screen.getByText("Tuer quelqu'un ?")).toBeInTheDocument();
  await tap('Léa');
  await tap('Valider');
  expect(ondone).toHaveBeenCalledWith({ save: false, poison: 'l' });
});

test('sans potion de mort : Sauver termine le tour', async () => {
  const { ondone } = setup({ death: false });
  await tap('Sauver');
  expect(ondone).toHaveBeenCalledOnce();
  expect(ondone).toHaveBeenCalledWith({ save: true, poison: null });
});

test('sans victime : ni phrase sur la victime ni « Sauver … ? »', async () => {
  const { ondone } = setup({ victimName: null });
  expect(screen.queryByText(/Les loups ont choisi/)).toBeNull();
  expect(screen.queryByText(/^Sauver .* \?$/)).toBeNull();
  await tap('Personne');
  expect(ondone).toHaveBeenCalledWith({ save: false, poison: null });
});

test('jamais de bouton jaune', async () => {
  const { container } = setup();
  expect(container.querySelector('.v-pop')).toBeNull();
  await tap('Non');
  expect(container.querySelector('.v-pop')).toBeNull();
  await tap('Max');
  expect(container.querySelector('.v-pop')).toBeNull();
});
