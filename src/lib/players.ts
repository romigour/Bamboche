import { get, writable } from 'svelte/store';
import { uid } from './id';
import { normalizeWord } from './normalize';
import { load, save } from './storage';

export interface Player {
  id: string;
  name: string;
}

/** Joueurs de la soirée (réglages globaux), persistés sous `players`. */
export const players = writable<Player[]>(load<Player[]>('players', []));
players.subscribe((list) => save('players', list));

export const NAME_TAKEN = 'Ce nom est déjà pris : ajoute une initiale.';

/** Forme comparée : « Léa » et « lea » se confondent ; un nom sans lettre (emoji) est comparé tel quel. */
const nameKey = (name: string) => normalizeWord(name) || name.trim();

/** Un autre joueur porte déjà ce nom : à l'écran, rien ne les distinguerait pendant un vote ou un tour. */
export function isNameTaken(name: string, exceptId?: string): boolean {
  const key = nameKey(name);
  return key !== '' && get(players).some((p) => p.id !== exceptId && nameKey(p.name) === key);
}

/** `null` si le nom est vide ou déjà pris. */
export function addPlayer(name: string): Player | null {
  const clean = name.trim();
  if (!clean || isNameTaken(clean)) return null;
  const p: Player = { id: uid('p'), name: clean };
  players.update((list) => [...list, p]);
  return p;
}

/** `false` si le nom est vide ou porté par un autre joueur. */
export function renamePlayer(id: string, name: string): boolean {
  const clean = name.trim();
  if (!clean || isNameTaken(clean, id)) return false;
  players.update((list) => list.map((p) => (p.id === id ? { ...p, name: clean } : p)));
  return true;
}

export function removePlayer(id: string): void {
  players.update((list) => list.filter((p) => p.id !== id));
}
