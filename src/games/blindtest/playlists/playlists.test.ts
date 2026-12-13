import { expect, test } from 'vitest';
import { blindtest } from '../module';
import type { Track } from '../types';
import { playlistById, playlists } from './index';

const maxTracks = Math.max(
  ...(blindtest.settings.find((s) => s.key === 'tracks') as { options: number[] }).options,
);

test('la playlist « Hits de toujours » est intégrée et complète', () => {
  const p = playlistById('hits-de-toujours')!;
  expect(p.name).toBe('Hits de toujours');
  expect(p.tracks.length).toBeGreaterThanOrEqual(300);
});

test('les playlists intégrées sont dans l’ordre d’affichage prévu', () => {
  expect(playlists.map((p) => p.id)).toEqual(['hits-de-toujours', 'hitster-francais', 'annees-80-90-fr', 'annees-2000-fr', 'rap-fr', 'disney']);
});

test.each([
  ['hitster-francais', '100 % français', 'Les tubes français de toutes les époques'],
  ['annees-80-90-fr', 'Années 80-90 FR', 'La variété française des années 80 et 90'],
  ['annees-2000-fr', 'Années 2000 FR', 'La variété française des années 2000'],
  ['rap-fr', 'Rap FR', 'Le best-of du rap français, de 1990 à 2025'],
  ['disney', 'Disney', 'Les chansons des films Disney en VF'],
])('la playlist « %s » porte le bon nom et la bonne description', (id, name, description) => {
  const p = playlistById(id)!;
  expect(p.name).toBe(name);
  expect(p.description).toBe(description);
});

test.each(playlists.map((p) => [p.id, p] as const))('la playlist « %s » est jouable', (_id, p) => {
  expect(p.tracks.length).toBeGreaterThanOrEqual(maxTracks);
  expect(new Set(p.tracks.map((t) => t.id)).size).toBe(p.tracks.length);
  for (const t of p.tracks) {
    expect(t.preview.startsWith('https://')).toBe(true);
    expect(t.displayTitle.trim()).not.toBe('');
  }
});

test('les ids de playlists sont uniques', () => {
  expect(new Set(playlists.map((p) => p.id)).size).toBe(playlists.length);
});

const shownYear = (t: Track) => t.annee_corrigee ?? t.year;

test.each([
  ['annees-80-90-fr', 1980, 1999, [] as string[]],
  ['annees-2000-fr', 2000, 2009, [] as string[]],
  ['rap-fr', 1990, 2025, ['Trouve l’arme']], // sorti en 2026, ajouté au best-of
])('les années affichées de « %s » restent dans la période annoncée', (id, from, to, exceptions) => {
  const outside = playlistById(id)!
    .tracks.filter((t) => !exceptions.some((e) => t.displayTitle.startsWith(e)))
    .filter((t) => shownYear(t)! < from || shownYear(t)! > to)
    .map((t) => `${t.displayTitle} (${shownYear(t)})`);
  expect(outside).toEqual([]);
});

test.each(playlists.map((p) => [p.id, p] as const))('« %s » : une année corrigée est plus ancienne que celle de Spotify', (_id, p) => {
  for (const t of p.tracks.filter((t) => t.annee_corrigee !== undefined)) {
    expect(t.annee_corrigee).toBeLessThan(t.year!);
  }
});

test.each(playlists.map((p) => [p.id, p] as const))('« %s » : pas deux fois le même enregistrement (ISRC)', (_id, p) => {
  // même ISRC et même titre : Spotify partage parfois un ISRC entre deux morceaux différents
  const isrcs = p.tracks.filter((t) => t.isrc).map((t) => `${t.isrc}|${t.displayTitle.toLowerCase()}`);
  expect(isrcs.length - new Set(isrcs).size).toBe(0);
});

test.each(playlists.map((p) => [p.id, p] as const))('« %s » : pas de « feat. » dans le titre affiché', (_id, p) => {
  expect(p.tracks.filter((t) => /\bfeat\./i.test(t.displayTitle)).map((t) => t.displayTitle)).toEqual([]);
});

test.each([
  ['Seine Saint-Denis Style', 1998],
  ["L'ombre sur la mesure", 2002],
  ['Une époque formidable', 2005],
  ['Belsunce Breakdown', 2000],
  ['Dans la sono', 1997],
  ['Angela', 1999],
  ['Je danse le Mia', 1993],
  ['Pose ton Gun', 1998],
  ['La colombe', 2004],
  ['Animalement votre', 1999],
  ['Toubab', 2005],
])('« rap-fr » : « %s » garde son année d’origine (%i)', (title, year) => {
  const t = playlistById('rap-fr')!.tracks.find((x) => x.displayTitle.startsWith(title))!;
  expect(shownYear(t)).toBe(year);
});

const norm = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');

test('« annees-80-90-fr » : au plus 150 titres', () => {
  expect(playlistById('annees-80-90-fr')!.tracks.length).toBeLessThanOrEqual(150);
});

test('« annees-80-90-fr » : pas deux fois la même chanson du même artiste', () => {
  const keys = playlistById('annees-80-90-fr')!.tracks.map((t) => `${norm(t.displayTitle)}|${norm(t.artists[0])}`);
  expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
});

test.each(playlists.map((p) => [p.id, p] as const))('« %s » : pas de mention de remaster ou de version dans le titre affiché', (_id, p) => {
  expect(p.tracks.filter((t) => /\s-\s(remast|version)/i.test(t.displayTitle)).map((t) => t.displayTitle)).toEqual([]);
});

test('« disney » : titres affichés sous la forme « Titre (Film) »', () => {
  for (const t of playlistById('disney')!.tracks) {
    expect(t.displayTitle).toMatch(/^[^(]+ \([^)]+\)$/);
    expect(t.displayTitle).not.toMatch(/De "|From "|Bande Originale|Soundtrack/);
  }
});

test.each([
  ['Belle (La Belle et la Bête)', 1991],
  ['Libérée, délivrée (La Reine des Neiges)', 2013],
  ['Heigh-Ho ! (Blanche-Neige et les Sept Nains)', 1937],
  ['Hakuna Matata (Le Roi Lion)', 1994],
])('« disney » : « %s » affiche l’année du film (%i)', (title, year) => {
  expect(shownYear(playlistById('disney')!.tracks.find((t) => t.displayTitle === title)!)).toBe(year);
});

test('« disney » : ni medley ni version anglaise', () => {
  const titles = playlistById('disney')!.tracks.map((t) => t.displayTitle);
  expect(titles.filter((t) => t.includes('/') || t.startsWith('Friend Like Me'))).toEqual([]);
});
