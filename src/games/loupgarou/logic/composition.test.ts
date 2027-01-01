import { describe, expect, test } from 'vitest';
import { seq } from '../../../lib/test-rng';
import { compositionSummary, dealRoles, freeSeats, maxWolves, suggestedWolves, validateComposition } from './composition';
import { DEFAULT_SPECIALS, SPECIAL_ROLES, type Role, type SpecialRole } from './roles';

describe('composition', () => {
  test.each([[5, 1], [7, 1], [8, 2], [11, 2], [12, 3], [17, 3], [18, 4], [20, 4]])('suggestedWolves(%i) = %i', (n, w) =>
    expect(suggestedWolves(n)).toBe(w));
  test.each([[5, 2], [6, 2], [7, 3], [20, 9]])('maxWolves(%i) = %i', (n, w) => expect(maxWolves(n)).toBe(w));
  test('nombre de joueurs', () => {
    expect(validateComposition(4, { wolves: 1, specials: [] })).toEqual({ ok: false, error: 'Il faut au moins 5 joueurs.' });
    expect(validateComposition(21, { wolves: 4, specials: [] }).error).toBe('20 joueurs maximum.');
  });
  test('au moins un loup', () => expect(validateComposition(6, { wolves: 0, specials: [] }).error).toBe('Il faut au moins un loup.'));
  test('loups strictement moins nombreux que les autres', () => {
    expect(validateComposition(6, { wolves: 3, specials: [] }).error).toBe('Trop de loups : ils doivent être moins nombreux que les autres joueurs.');
    expect(validateComposition(7, { wolves: 3, specials: [] })).toEqual({ ok: true, error: null });
  });
  test('trop de rôles', () => {
    expect(validateComposition(5, { wolves: 1, specials: [...DEFAULT_SPECIALS] }).error).toBe('Trop de rôles pour 5 joueurs : retires-en un.');
    expect(validateComposition(6, { wolves: 1, specials: [...DEFAULT_SPECIALS] }).ok).toBe(true);
    expect(validateComposition(10, { wolves: 1, specials: [...SPECIAL_ROLES] }).error).toBe('Trop de rôles pour 10 joueurs : retires-en 2.');
  });
  test('le Loup blanc et le Chien-loup comptent avec les loups', () => {
    expect(validateComposition(6, { wolves: 2, specials: ['loupblanc'] }).error).toBe('Trop de loups : compte aussi le Loup blanc.');
    expect(validateComposition(8, { wolves: 2, specials: ['loupblanc', 'chienloup'] }).error).toBe('Trop de loups : compte aussi le Chien-loup et le Loup blanc.');
    expect(validateComposition(9, { wolves: 2, specials: ['loupblanc', 'chienloup'] }).ok).toBe(true);
    expect(maxWolves(9, ['loupblanc', 'chienloup', 'voyante'])).toBe(2);
    expect(maxWolves(5, ['loupblanc', 'chienloup'])).toBe(1);
  });
  test('places restantes : négatif quand il y a trop de rôles', () => {
    expect(freeSeats(8, { wolves: 2, specials: ['voyante', 'voyante', 'ancien'] })).toBe(4);
    expect(freeSeats(5, { wolves: 1, specials: [...DEFAULT_SPECIALS] })).toBe(-1);
    expect(freeSeats(6, { wolves: 1, specials: [], mayor: true })).toBe(5);
  });
  test('doublons de rôles ignorés', () => {
    const specials: SpecialRole[] = ['voyante', 'voyante', 'voyante', 'voyante', 'voyante'];
    expect(validateComposition(5, { wolves: 1, specials }).ok).toBe(true);
    expect(compositionSummary(5, { wolves: 1, specials })).toBe('1 loup · Voyante · 3 villageois');
  });
  test('dealRoles : un rôle par joueur, les bons effectifs', () => {
    const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const roles = dealRoles(ids, { wolves: 2, specials: ['voyante', 'chasseur'] }, seq(0.3, 0.7, 0.1));
    expect(Object.keys(roles).sort()).toEqual(ids);
    const count = (r: Role) => Object.values(roles).filter((x) => x === r).length;
    expect([count('loup'), count('voyante'), count('chasseur'), count('villageois'), count('sorciere')]).toEqual([2, 1, 1, 4, 0]);
  });
  test('dealRoles dépend du tirage', () => {
    const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
    const c = { wolves: 1, specials: ['voyante'] as SpecialRole[] };
    expect(dealRoles(ids, c, seq(0.1))).not.toEqual(dealRoles(ids, c, seq(0.9)));
  });
  test('compositionSummary', () => {
    expect(compositionSummary(8, { wolves: 2, specials: ['petitefille', 'voyante', 'sorciere', 'chasseur', 'cupidon'] }))
      .toBe('2 loups · Voyante · Sorcière · Chasseur · Cupidon · Petite fille · 1 villageois');
    expect(compositionSummary(5, { wolves: 1, specials: ['voyante'] })).toBe('1 loup · Voyante · 3 villageois');
    expect(compositionSummary(7, { wolves: 2, specials: [...DEFAULT_SPECIALS] })).toBe('2 loups · Voyante · Sorcière · Chasseur · Cupidon · Petite fille');
    expect(compositionSummary(8, { wolves: 1, specials: ['loupblanc', 'salvateur'], mayor: true }))
      .toBe('1 loup · Salvateur · Loup blanc · 5 villageois · avec un Maire');
  });
});
