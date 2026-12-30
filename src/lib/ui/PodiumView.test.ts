import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, expect, test, vi } from 'vitest';
import PodiumView from './PodiumView.svelte';

afterEach(() => vi.useRealTimers());

test('deux premiers ex æquo : égalité en tête', () => {
  render(PodiumView, {
    ranking: [
      { id: 'a', name: 'Léa', color: 'blindtest', total: 7, rank: 1 },
      { id: 'b', name: 'Hugo', color: 'hipster', total: 7, rank: 1 },
      { id: 'c', name: 'Tom', color: 'ok', total: 3, rank: 3 },
    ],
    onreplay: vi.fn(),
    onhome: vi.fn(),
  });
  expect(screen.getByText('Égalité parfaite en tête !')).toBeInTheDocument();
  expect(screen.getByText('Léa et Hugo !')).toBeInTheDocument();
});

test('un double tap sur « Voir le podium » ne quitte pas et ne relance pas la partie', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  const onreplay = vi.fn();
  const onhome = vi.fn();
  render(PodiumView, { ranking: [{ id: 'a', name: 'Léa', color: 'blindtest', total: 7, rank: 1 }], onreplay, onhome });
  const accueil = screen.getByRole('button', { name: "Retour à l'accueil" });
  const rejouer = screen.getByRole('button', { name: 'Rejouer' });
  await fireEvent.click(accueil);
  await fireEvent.click(rejouer);
  expect(onhome).not.toHaveBeenCalled();
  expect(onreplay).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1000);
  await fireEvent.click(accueil);
  expect(onhome).toHaveBeenCalledOnce();
});
