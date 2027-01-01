import { writable } from 'svelte/store';
import { load, save } from '../../lib/storage';
import { DEFAULT_SPECIALS, SPECIAL_ROLES, type SpecialRole } from './logic/roles';

const KEY = 'loupgarou:roles';
const MAYOR_KEY = 'loupgarou:maire';

/** Valeurs inconnues écartées ; tout ce qui n'est pas un tableau vaut les rôles par défaut. */
function savedSpecials(): SpecialRole[] {
  const v = load<unknown>(KEY, null);
  return Array.isArray(v) ? SPECIAL_ROLES.filter((r) => v.includes(r)) : [...DEFAULT_SPECIALS];
}

/** Rôles spéciaux dans la partie, mémorisés. */
export const lgSpecials = writable<SpecialRole[]>(savedSpecials());
lgSpecials.subscribe((v) => save(KEY, v));

/** Option Maire, mémorisée. */
export const lgMayor = writable<boolean>(load<unknown>(MAYOR_KEY, false) === true);
lgMayor.subscribe((v) => save(MAYOR_KEY, v));
