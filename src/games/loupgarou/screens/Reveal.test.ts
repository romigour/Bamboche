import { render, screen } from '@testing-library/svelte';
import { expect, test } from 'vitest';
import Reveal from './Reveal.svelte';

const oncontinue = () => {};

test('un éliminé ordinaire', () => {
  render(Reveal, { name: 'Tom', role: 'voyante', oncontinue });
  expect(screen.getByText('Tom était…')).toBeInTheDocument();
  expect(screen.getByText('Voyante')).toBeInTheDocument();
  expect(screen.queryByText(/pouvoirs|épargne/)).toBeNull();
});

test('l’Idiot du village épargné est toujours en vie', () => {
  render(Reveal, { name: 'Tom', role: 'idiot', spared: true, oncontinue });
  expect(screen.getByText('Tom est…')).toBeInTheDocument();
  expect(screen.getByText("Le village l'épargne : Tom reste en vie, mais ne vote plus.")).toBeInTheDocument();
});

test('l’Idiot du village sans pouvoir meurt comme les autres', () => {
  render(Reveal, { name: 'Tom', role: 'idiot', oncontinue });
  expect(screen.getByText('Tom était…')).toBeInTheDocument();
  expect(screen.queryByText(/épargne/)).toBeNull();
});

test('l’Ancien : les villageois perdent leurs pouvoirs', () => {
  render(Reveal, { name: 'Tom', role: 'ancien', oncontinue });
  expect(screen.getByText('Les villageois perdent leurs pouvoirs.')).toBeInTheDocument();
});
