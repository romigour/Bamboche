import { writable } from 'svelte/store';
import { load, save } from '../../lib/storage';
import { SPECIAL_ROLES, type SpecialRole } from './logic/roles';

const KEY = 'loupgarou:roles';

/** Valeurs inconnues écartées ; tout ce qui n'est pas un tableau vaut les rôles par défaut. */
function savedSpecials(): SpecialRole[] {
  const v = load<unknown>(KEY, null);
  return Array.isArray(v) ? SPECIAL_ROLES.filter((r) => v.includes(r)) : [...SPECIAL_ROLES];
}

/** Rôles spéciaux dans la partie, mémorisés. */
export const lgSpecials = writable<SpecialRole[]>(savedSpecials());
lgSpecials.subscribe((v) => save(KEY, v));
