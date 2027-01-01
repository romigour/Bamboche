import { alive, isAlive, isMixedCouple, isWolf, partnerOf, type DeathCause, type LgState, type Winner } from './state';

/** Applique les morts dans l'ordre donné, avec le chagrin des amoureux et le tir du Chasseur à venir. */
export function kill(s: LgState, deaths: { id: string; cause: DeathCause }[]): LgState {
  const next: LgState = { ...s, dead: [...s.dead], events: [...s.events] };

  function die(id: string, cause: DeathCause): void {
    if (!isAlive(next, id)) return;
    next.dead.push({ id, cause });
    const partner = partnerOf(next, id);
    if (partner !== null && isAlive(next, partner)) {
      next.events.push({ kind: 'chagrin', id: partner });
      die(partner, 'chagrin');
    }
    if (next.roles[id] === 'chasseur' && !next.powersLost) next.events.push({ kind: 'chasseur', id });
  }

  for (const { id, cause } of deaths) die(id, cause);
  return next;
}

/** Camp vainqueur (spec du 2027-01-01, §3.4), ou null si la partie continue. L'ordre des tests compte. */
export function winner(s: LgState): Winner | null {
  const living = alive(s);
  if (living.length === 0) return 'personne';

  const mixed = isMixedCouple(s);
  const inCouple = (id: string) => partnerOf(s, id) !== null;
  if (mixed && living.length === 2 && living.every(inCouple)) return 'amoureux';

  const wolves = living.filter((id) => isWolf(s, id));
  if (wolves.length === 0) return 'village';

  /** Ce camp ne peut plus être mis en minorité au vote. La voix double d'un Maire qui n'en est pas
      (ou qui vient de mourir, et peut nommer quelqu'un d'autre) demande un joueur de plus. */
  const controls = (side: string[]) => {
    const others = living.length - side.length;
    const mayorAgainst = s.mayor !== null && !side.includes(s.mayor);
    return others === 0 || side.length >= others + (mayorAgainst ? 1 : 0);
  };

  // tant que le Loup blanc est en vie, les loups n'ont pas gagné : il joue contre eux aussi
  const white = wolves.filter((id) => s.roles[id] === 'loupblanc');
  if (white.length > 0) return controls(white) ? 'loupblanc' : null;

  // le loup d'un couple mixte joue pour son couple : il compte parmi « les autres »
  const pack = mixed ? wolves.filter((id) => !inCouple(id)) : wolves;
  return controls(pack) ? 'loups' : null;
}
