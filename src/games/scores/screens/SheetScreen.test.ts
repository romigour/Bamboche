import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { route } from '../../../lib/router';
import { createSheet, type Participant } from '../logic/sheet';
import { currentSheet, scoreHistory } from '../session';
import SheetScreen from './SheetScreen.svelte';

const solo = (id: string, name: string): Participant => ({ id, name, members: [name] });
const skyjo = () =>
  createSheet('skyjo', [solo('a', 'Léa'), solo('b', 'Tom'), solo('c', 'Inès')], 100, 1000, 's1');
const belote = () =>
  createSheet(
    'belote',
    [
      { id: 'a', name: 'Léa & Tom', members: ['Léa', 'Tom'] },
      { id: 'b', name: 'Inès & Max', members: ['Inès', 'Max'] },
    ],
    1000,
    1000,
    's2',
  );

async function type(...keys: string[]) {
  for (const k of keys) await fireEvent.click(screen.getAllByRole('button', { name: k }).at(-1)!); // le pavé suit le tableau
}
const suivant = () => fireEvent.click(screen.getByRole('button', { name: 'Suivant' }));
/** Un « Suivant » posé, bien après le geste précédent. */
const next = async () => {
  vi.advanceTimersByTime(1000);
  await suivant();
  vi.advanceTimersByTime(1000);
};
const pending = () => get(currentSheet)!.pending;
const noter = (nom: string) => fireEvent.click(screen.getByRole('button', { name: `Noter ${nom}` }));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  currentSheet.set(null);
  scoreHistory.set([]);
  location.hash = '#/scores/partie';
});
afterEach(() => vi.useRealTimers());

describe('SheetScreen', () => {
  it('taper 1, 2, Suivant remplit Léa et passe à Tom', async () => {
    currentSheet.set(skyjo());
    render(SheetScreen);
    await type('1', '2');
    await next();
    expect(pending()[0]).toBe(12);
    expect(pending()[1]).toBeNull();
  });

  it('toucher une cellule passée puis Suivant garde sa valeur', async () => {
    currentSheet.set({ ...skyjo(), rounds: [[10, 20, 30]] });
    render(SheetScreen);
    await fireEvent.click(screen.getByRole('button', { name: /20/ }));
    await next();
    expect(get(currentSheet)!.rounds[0]).toEqual([10, 20, 30]);
  });

  it('Suivant sur vide vaut 0', async () => {
    currentSheet.set(skyjo());
    render(SheetScreen);
    await next();
    expect(pending()[0]).toBe(0);
  });

  it('un double tap sur Suivant ne met pas 0 au joueur suivant', async () => {
    currentSheet.set(skyjo());
    render(SheetScreen);
    await type('3', '5');
    await suivant();
    await suivant();
    expect(pending()).toEqual([35, null, null]);
  });

  it('un double tap sur « C’est parti » ne met pas 0 au premier joueur', async () => {
    currentSheet.set(skyjo());
    render(SheetScreen);
    await suivant();
    expect(pending()).toEqual([null, null, null]);
  });

  it('une saisie rapide, chiffre puis Suivant, passe sans attendre', async () => {
    currentSheet.set(skyjo());
    render(SheetScreen);
    await type('3');
    await suivant();
    await type('4');
    await suivant();
    expect(pending()).toEqual([3, 4, null]);
  });

  it('Belote : un double tap sur Suivant ne valide pas la proposition à la place de l’équipe', async () => {
    currentSheet.set(belote());
    render(SheetScreen);
    await type('9', '0');
    await suivant();
    await suivant();
    expect(pending()).toEqual([90, null]);
  });

  it('un double tap sur le dernier Suivant laisse le message de fin affiché', async () => {
    currentSheet.set({ ...skyjo(), pending: [1, 1, null] });
    render(SheetScreen);
    await type('1', '0', '0');
    await suivant();
    await fireEvent.click(screen.getByRole('button', { name: 'Continuer la feuille' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Voir le classement' }));
    expect(screen.getByText('Inès a atteint 100 !')).toBeInTheDocument();
    expect(get(currentSheet)).not.toBeNull();
  });

  it('un double tap sur « Continuer la feuille » ne met pas 0 au premier joueur', async () => {
    currentSheet.set({ ...skyjo(), pending: [1, 1, null] });
    render(SheetScreen);
    await type('1', '0', '0');
    await next();
    await fireEvent.click(screen.getByRole('button', { name: 'Continuer la feuille' }));
    await suivant();
    expect(pending()).toEqual([null, null, null]);
  });

  it('toucher une cellule passée puis taper corrige la valeur', async () => {
    currentSheet.set({ ...skyjo(), rounds: [[10, 20, 30]] });
    render(SheetScreen);
    await fireEvent.click(screen.getByRole('button', { name: /20/ }));
    await type('7');
    await next();
    expect(get(currentSheet)!.rounds[0]).toEqual([10, 7, 30]);
  });

  it('la fin atteinte propose le classement', async () => {
    currentSheet.set({ ...skyjo(), rounds: [[5, 5, 5]], pending: [1, 1, null] });
    render(SheetScreen);
    await type('1', '0', '0');
    await next();
    expect(screen.getByText('Inès a atteint 100 !')).toBeInTheDocument();
    await fireEvent.click(screen.getByRole('button', { name: 'Continuer la feuille' }));
    expect(screen.queryByText('Inès a atteint 100 !')).not.toBeInTheDocument();
    await next();
    await next();
    await next();
    expect(screen.getByText('Inès a atteint 100 !')).toBeInTheDocument();
  });

  it('Voir le classement enregistre la partie', async () => {
    currentSheet.set({ ...skyjo(), pending: [1, 1, null] });
    render(SheetScreen);
    await type('1', '0', '0');
    await next();
    await fireEvent.click(screen.getByRole('button', { name: 'Voir le classement' }));
    expect(get(scoreHistory)).toHaveLength(1);
    expect(get(currentSheet)).toBeNull();
  });

  it('Belote : 162 − x est proposé et accepté par Suivant', async () => {
    currentSheet.set(belote());
    render(SheetScreen);
    await type('1', '0', '0');
    await next();
    await next();
    expect(get(currentSheet)!.rounds[0]).toEqual([100, 62]);
  });

  it('Belote : taper un chiffre remplace la proposition', async () => {
    currentSheet.set(belote());
    render(SheetScreen);
    await type('1', '0', '0');
    await next();
    await type('5');
    await next();
    expect(get(currentSheet)!.rounds[0]).toEqual([100, 5]);
  });

  it('Terminer est désactivé sans manche complète', async () => {
    currentSheet.set(skyjo());
    render(SheetScreen);
    await fireEvent.click(screen.getByRole('button', { name: 'Options' }));
    expect(screen.getByRole('button', { name: 'Terminer la partie' })).toBeDisabled();
  });

  it('Terminer avertit que la manche en cours ne sera pas comptée', async () => {
    currentSheet.set({ ...skyjo(), rounds: [[1, 2, 3]], pending: [4, null, null] });
    render(SheetScreen);
    await fireEvent.click(screen.getByRole('button', { name: 'Options' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Terminer la partie' }));
    expect(screen.getByText(/La manche en cours ne sera pas comptée/)).toBeInTheDocument();
    vi.advanceTimersByTime(1000);
    await fireEvent.click(screen.getByRole('button', { name: 'Oui, terminer' }));
    expect(get(scoreHistory)[0].rounds).toEqual([[1, 2, 3]]);
  });

  it('Modifier la fin de partie met à jour la feuille', async () => {
    currentSheet.set(skyjo());
    render(SheetScreen);
    await fireEvent.click(screen.getByRole('button', { name: 'Options' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Plus' }));
    expect(get(currentSheet)!.endValue).toBe(110);
  });

  it('Supprimer la dernière manche retire la manche', async () => {
    currentSheet.set({ ...skyjo(), rounds: [[1, 2, 3]] });
    render(SheetScreen);
    await fireEvent.click(screen.getByRole('button', { name: 'Options' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Supprimer la dernière manche' }));
    expect(get(currentSheet)!.rounds).toEqual([]);
  });

  it.each([
    ['Abandonner la partie', 'Oui, abandonner'],
    ['Terminer la partie', 'Oui, terminer'],
  ])('un double tap sur « %s » s’arrête à la confirmation', async (bouton, oui) => {
    currentSheet.set({ ...skyjo(), rounds: [[1, 2, 3]] });
    render(SheetScreen);
    vi.advanceTimersByTime(1000);
    await fireEvent.click(screen.getByRole('button', { name: 'Options' }));
    await fireEvent.click(screen.getByRole('button', { name: bouton }));
    await fireEvent.click(screen.getByRole('button', { name: oui }));
    expect(get(currentSheet)?.rounds).toEqual([[1, 2, 3]]);
    expect(screen.getByRole('button', { name: oui })).toBeInTheDocument();
  });

  it('Abandonner vide la feuille et revient au sous-menu', async () => {
    currentSheet.set({ ...skyjo(), rounds: [[1, 2, 3]] });
    render(SheetScreen);
    await fireEvent.click(screen.getByRole('button', { name: 'Options' }));
    await fireEvent.click(screen.getByRole('button', { name: 'Abandonner la partie' }));
    expect(screen.getByText('Abandonner la partie ? Rien ne sera enregistré.')).toBeInTheDocument();
    vi.advanceTimersByTime(1000);
    await fireEvent.click(screen.getByRole('button', { name: 'Oui, abandonner' }));
    expect(get(currentSheet)).toBeNull();
    expect(get(route).path).toBe('/scores');
  });

  it('noter Tom avant Léa, puis les autres avec Suivant', async () => {
    currentSheet.set(skyjo());
    render(SheetScreen);
    await noter('Tom');
    await type('8');
    await next();
    expect(pending()).toEqual([null, 8, null]);
    await type('2', '0');
    await next();
    await type('1', '2');
    await next();
    expect(get(currentSheet)!.rounds).toEqual([[12, 8, 20]]);
  });

  it('toucher des cases vides sans rien taper ne note rien', async () => {
    currentSheet.set(skyjo());
    render(SheetScreen);
    await noter('Tom');
    await noter('Inès');
    expect(pending()).toEqual([null, null, null]);
  });

  it('Belote : commencer par la deuxième équipe propose le complément à la première', async () => {
    currentSheet.set(belote());
    render(SheetScreen);
    await noter('Inès & Max');
    await type('6', '2');
    await next();
    await next();
    expect(get(currentSheet)!.rounds[0]).toEqual([100, 62]);
  });

  it('toucher une autre case enregistre le nombre tapé', async () => {
    currentSheet.set(skyjo());
    render(SheetScreen);
    await type('1', '2');
    await noter('Inès');
    expect(pending()).toEqual([12, null, null]);
    await type('5');
    await next();
    expect(pending()).toEqual([12, null, 5]);
  });

  it('un « - » seul n’est pas enregistré en changeant de case', async () => {
    currentSheet.set(skyjo());
    render(SheetScreen);
    await type('Changer le signe');
    await noter('Tom');
    expect(pending()).toEqual([null, null, null]);
  });

  it.each([
    ['tapée', ['7'], 7],
    ['laissée telle quelle', [], 20],
    ['effacée', ['Effacer'], 20],
  ])('une correction %s, puis une autre case touchée', async (_cas, touches, attendu) => {
    currentSheet.set({ ...skyjo(), rounds: [[10, 20, 30]] });
    render(SheetScreen);
    await fireEvent.click(screen.getByRole('button', { name: '20' }));
    await type(...touches);
    await noter('Tom');
    expect(get(currentSheet)!.rounds).toEqual([[10, attendu, 30]]);
    expect(pending()).toEqual([null, null, null]);
  });

  it('Belote : la proposition n’est pas notée si on touche une autre case', async () => {
    currentSheet.set({ ...belote(), pending: [90, null] });
    render(SheetScreen);
    await fireEvent.click(screen.getByRole('button', { name: '90' }));
    expect(pending()).toEqual([90, null]);
  });

  it('toucher une autre case peut finir la manche : message de fin, puis correction de la case touchée', async () => {
    currentSheet.set({ ...skyjo(), pending: [null, 44, 100] });
    render(SheetScreen);
    await type('5');
    await fireEvent.click(screen.getByRole('button', { name: '44' }));
    expect(get(currentSheet)!.rounds).toEqual([[5, 44, 100]]);
    // un double tap ne valide pas le message de fin
    await fireEvent.click(screen.getByRole('button', { name: 'Voir le classement' }));
    expect(screen.getByText('Inès a atteint 100 !')).toBeInTheDocument();
    vi.advanceTimersByTime(1000);
    await fireEvent.click(screen.getByRole('button', { name: 'Continuer la feuille' }));
    await type('7');
    await next();
    expect(get(currentSheet)!.rounds).toEqual([[5, 7, 100]]);
  });

  it.each([[['Effacer']], [['Effacer', 'Changer le signe']]])(
    'un score mis chez la mauvaise personne s’efface : %s, puis la bonne case',
    async (touches) => {
      currentSheet.set({ ...skyjo(), pending: [null, 20, null] });
      render(SheetScreen);
      await fireEvent.click(screen.getByRole('button', { name: '20' }));
      await type(...touches);
      await noter('Inès');
      expect(pending()).toEqual([null, null, null]);
      await type('2', '0');
      await next();
      expect(pending()).toEqual([null, null, 20]);
    },
  );
});
