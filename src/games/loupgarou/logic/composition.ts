import { shuffle, type Rng } from '../../../lib/random';
import { ROLE_INFO, SPECIAL_ROLES, type Role, type SpecialRole } from './roles';

export interface Composition {
  wolves: number;
  specials: SpecialRole[];
}

export const MIN_PLAYERS = 5;
export const MAX_PLAYERS = 20;

export function suggestedWolves(n: number): number {
  if (n >= 18) return 4;
  if (n >= 12) return 3;
  if (n >= 8) return 2;
  return 1;
}

/** Borne haute du choix du nombre de loups : ils restent minoritaires. */
export function maxWolves(n: number): number {
  return Math.max(1, Math.floor((n - 1) / 2));
}

/** Rôles spéciaux dans l'ordre de SPECIAL_ROLES, sans doublons. */
function orderedSpecials(specials: readonly SpecialRole[]): SpecialRole[] {
  return SPECIAL_ROLES.filter((r) => specials.includes(r));
}

export function validateComposition(n: number, c: Composition): { ok: boolean; error: string | null } {
  const fail = (error: string) => ({ ok: false, error });
  if (n < MIN_PLAYERS) return fail(`Il faut au moins ${MIN_PLAYERS} joueurs.`);
  if (n > MAX_PLAYERS) return fail(`${MAX_PLAYERS} joueurs maximum.`);
  if (c.wolves < 1) return fail('Il faut au moins un loup.');
  if (2 * c.wolves >= n) return fail('Trop de loups : ils doivent être moins nombreux que les autres joueurs.');
  if (c.wolves + orderedSpecials(c.specials).length > n) return fail(`Trop de rôles pour ${n} joueurs : retires-en un.`);
  return { ok: true, error: null };
}

/** Un rôle par joueur ; la composition doit avoir été validée. */
export function dealRoles(playerIds: readonly string[], c: Composition, rng?: Rng): Record<string, Role> {
  const specials = orderedSpecials(c.specials);
  return Object.fromEntries(
    shuffle(playerIds, rng).map((id, i): [string, Role] => [
      id,
      i < c.wolves ? 'loup' : (specials[i - c.wolves] ?? 'villageois'),
    ]),
  );
}

export function compositionSummary(n: number, c: Composition): string {
  const specials = orderedSpecials(c.specials);
  const villagers = n - c.wolves - specials.length;
  const parts = [`${c.wolves} ${c.wolves > 1 ? 'loups' : 'loup'}`, ...specials.map((r) => ROLE_INFO[r].name)];
  if (villagers > 0) parts.push(`${villagers} villageois`);
  return parts.join(' · ');
}
