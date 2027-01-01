import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import Vote from './Vote.svelte';

beforeEach(() => vi.useFakeTimers({ toFake: ['Date'] }));
afterEach(() => vi.useRealTimers());

const candidates = [
  { id: 'i', name: 'Inès' },
  { id: 't', name: 'Tom' },
];

function setup() {
  const p = { candidates, onconfirm: vi.fn(), onnone: vi.fn(), onback: vi.fn(), onpause: vi.fn() };
  render(Vote, p);
  return p;
}

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const wait = () => vi.advanceTimersByTime(1000);

test('Personne aujourd’hui', async () => {
  const p = setup();
  expect(screen.getByText('Qui est éliminé ?')).toBeInTheDocument();
  wait();
  await click("Personne aujourd'hui");
  await click("Personne aujourd'hui");
  expect(p.onnone).toHaveBeenCalledOnce();
  expect(p.onconfirm).not.toHaveBeenCalled();
});

test('éliminer après confirmation', async () => {
  const p = setup();
  wait();
  await click('Tom');
  expect(screen.getByText('Éliminer Tom ?')).toBeInTheDocument();
  wait();
  await click('Oui');
  await click('Oui');
  expect(p.onconfirm).toHaveBeenCalledOnce();
  expect(p.onconfirm).toHaveBeenCalledWith('t');
});

test('un tap juste après l’ouverture est ignoré', async () => {
  const p = setup();
  await click('Tom');
  await click("Personne aujourd'hui");
  expect(screen.queryByText('Éliminer Tom ?')).toBeNull();
  expect(p.onnone).not.toHaveBeenCalled();
});

test('« Oui » ignoré juste après l’ouverture de la confirmation', async () => {
  const p = setup();
  wait();
  await click('Tom');
  await click('Oui');
  expect(p.onconfirm).not.toHaveBeenCalled();
});

test('« Non » revient à la liste, avec un nouveau temps mort', async () => {
  const p = setup();
  wait();
  await click('Tom');
  wait();
  await click('Non');
  await click('Inès');
  expect(screen.queryByText('Éliminer Inès ?')).toBeNull();
  expect(p.onconfirm).not.toHaveBeenCalled();
});

test('Pause et Retour', async () => {
  const p = setup();
  wait();
  await click('Pause');
  await click('Retour');
  expect(p.onpause).toHaveBeenCalledOnce();
  expect(p.onback).toHaveBeenCalledOnce();
});

test('« Retour » ignoré juste après l’ouverture', async () => {
  const p = setup();
  await click('Retour');
  expect(p.onback).not.toHaveBeenCalled();
});

test('les rappels du jour sont au-dessus des noms', () => {
  render(Vote, { candidates, notes: ['Maire : Tom.'], onconfirm: () => {}, onnone: () => {}, onback: () => {}, onpause: () => {} });
  expect(screen.getByText('Maire : Tom.')).toBeInTheDocument();
});
