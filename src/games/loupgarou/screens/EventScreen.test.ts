import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { ComponentProps } from 'svelte';
import EventScreen from './EventScreen.svelte';

beforeEach(() => vi.useFakeTimers({ toFake: ['Date'] }));
afterEach(() => vi.useRealTimers());

const targets = [
  { id: 'm', name: 'Max' },
  { id: 'z', name: 'Zoé' },
];

type Props = ComponentProps<typeof EventScreen>;

function props(over: Partial<Props> = {}) {
  return {
    event: { kind: 'chasseur', id: 't' } as Props['event'],
    name: 'Tom',
    role: 'chasseur' as Props['role'],
    partnerName: null as Props['partnerName'],
    targets,
    onack: vi.fn(),
    onshoot: vi.fn(),
    ...over,
  };
}

function setup(p: Props) {
  return render(EventScreen, p);
}

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const wait = () => vi.advanceTimersByTime(1000);

test('chagrin', async () => {
  const p = props({ event: { kind: 'chagrin', id: 'l' }, name: 'Léa', role: 'voyante', partnerName: 'Tom' });
  setup(p);
  expect(screen.getByText('Léa meurt de chagrin')).toBeInTheDocument();
  expect(screen.getByText("L'amour liait Léa et Tom.")).toBeInTheDocument();
  expect(screen.getByText('Léa : Voyante')).toBeInTheDocument();
  wait();
  await click('Continuer');
  expect(p.onack).toHaveBeenCalledOnce();
});

test('tir', async () => {
  const p = props({ event: { kind: 'tir', id: 't' }, role: 'loup' });
  setup(p);
  expect(screen.getByText('Le Chasseur emporte Tom')).toBeInTheDocument();
  expect(screen.getByText('Tom : Loup-garou')).toBeInTheDocument();
  wait();
  await click('Continuer');
  await click('Continuer');
  expect(p.onack).toHaveBeenCalledOnce();
});

test('Chasseur : choisir, confirmer, onshoot', async () => {
  const p = props();
  setup(p);
  expect(screen.getByText('Tom était le Chasseur')).toBeInTheDocument();
  expect(screen.getByText('Qui emportes-tu avec toi ?')).toBeInTheDocument();
  wait();
  await click('Max');
  expect(screen.getByText('Emporter Max ?')).toBeInTheDocument();
  wait();
  await click('Oui');
  await click('Oui');
  expect(p.onshoot).toHaveBeenCalledOnce();
  expect(p.onshoot).toHaveBeenCalledWith('m');
  expect(p.onack).not.toHaveBeenCalled();
});

test('Chasseur : un tap venu de l’écran précédent ne choisit ni ne confirme', async () => {
  const p = props();
  setup(p);
  await click('Max');
  expect(screen.queryByText('Emporter Max ?')).toBeNull();
  wait();
  await click('Max');
  await click('Oui');
  expect(p.onshoot).not.toHaveBeenCalled();
});

test('Chasseur : « Non » revient à la grille, avec un nouveau temps mort', async () => {
  const p = props();
  setup(p);
  wait();
  await click('Max');
  wait();
  await click('Non');
  await click('Zoé');
  expect(screen.queryByText('Emporter Zoé ?')).toBeNull();
  wait();
  await click('Zoé');
  expect(screen.getByText('Emporter Zoé ?')).toBeInTheDocument();
  expect(p.onshoot).not.toHaveBeenCalled();
});

test('Chasseur sans cible : Continuer → onack', async () => {
  const p = props({ targets: [] });
  setup(p);
  expect(screen.getByText("Il n'y a plus personne à emporter.")).toBeInTheDocument();
  wait();
  await click('Continuer');
  expect(p.onack).toHaveBeenCalledOnce();
  expect(p.onshoot).not.toHaveBeenCalled();
});

test('nouvel événement sur le même écran : nouveau temps mort, boutons à nouveau actifs', async () => {
  const p = props({ event: { kind: 'chagrin', id: 'l' }, name: 'Léa', partnerName: 'Tom' });
  const { rerender } = setup(p);
  wait();
  await click('Continuer');
  await rerender({ ...p, event: { kind: 'chasseur', id: 't' }, name: 'Tom' });
  await click('Max');
  expect(screen.queryByText('Emporter Max ?')).toBeNull();
  wait();
  await click('Max');
  wait();
  await click('Oui');
  expect(p.onshoot).toHaveBeenCalledWith('m');
  await rerender({ ...p, event: { kind: 'tir', id: 'm' }, name: 'Max', role: 'loup' });
  await click('Continuer');
  expect(p.onack).toHaveBeenCalledOnce();
  wait();
  await click('Continuer');
  expect(p.onack).toHaveBeenCalledTimes(2);
});

test('succession : le Maire nomme qui le remplace', async () => {
  const p = { ...props({ event: { kind: 'succession', id: 't' } }), onsuccessor: vi.fn() };
  setup(p);
  expect(screen.getByText('Tom était Maire')).toBeInTheDocument();
  expect(screen.getByText('Qui nommes-tu pour te remplacer ?')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Continuer' })).toBeNull();
  wait();
  await click('Max');
  expect(screen.getByText('Nommer Max ?')).toBeInTheDocument();
  wait();
  await click('Oui');
  expect(p.onsuccessor).toHaveBeenCalledWith('m');
  expect(p.onshoot).not.toHaveBeenCalled();
  expect(p.onack).not.toHaveBeenCalled();
});
