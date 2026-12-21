// Aide de test seulement : fabrique une partie aux rôles choisis.
import { SPECIAL_ROLES, type Role } from './roles';
import { createGame, type LgState } from './state';

/** Joueurs = clés de `roles` (nom = id), en plein débat après la première nuit. */
export function game(roles: Record<string, Role>, extra: Partial<LgState> = {}): LgState {
  const ids = Object.keys(roles);
  const base = createGame(
    ids.map((id) => ({ id, name: id })),
    {
      wolves: ids.filter((id) => roles[id] === 'loup').length,
      specials: SPECIAL_ROLES.filter((r) => Object.values(roles).includes(r)),
    },
  );
  return { ...base, roles: { ...roles }, phase: 'debate', night: { ...base.night, number: 1 }, ...extra };
}
