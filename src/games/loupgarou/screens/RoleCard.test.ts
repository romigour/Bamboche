import { render, screen } from '@testing-library/svelte';
import { expect, test } from 'vitest';
import RoleCard from './RoleCard.svelte';

test('le camp, sans ligne de couple sans partenaire', () => {
  render(RoleCard, { role: 'loup' });
  expect(screen.getByText('Camp : Loups')).toBeInTheDocument();
  expect(screen.queryByText(/L'amour te lie/)).toBeNull();
});

test('avec un partenaire : la ligne de couple', () => {
  render(RoleCard, { role: 'voyante', partnerName: 'Inès' });
  expect(screen.getByText('Camp : Village')).toBeInTheDocument();
  expect(
    screen.getByText(
      "L'amour te lie à Inès. Si l'un de vous meurt, l'autre aussi. Si vous êtes les deux derniers en vie, vous gagnez ensemble.",
    ),
  ).toBeInTheDocument();
});
