import type { Rng } from '../../../lib/random';
import { dealRoles, type Composition } from './composition';
import type { Role } from './roles';

export type Winner = 'village' | 'loups' | 'amoureux' | 'personne';
export type NightStep = 'cupidon' | 'amoureux' | 'voyante' | 'loups' | 'sorciere';
export type DeathCause = 'loups' | 'poison' | 'vote' | 'chagrin' | 'chasseur';
export type Phase = 'deal' | 'ready' | 'night' | 'dawn' | 'event' | 'debate' | 'vote' | 'reveal' | 'end';
export type LgEvent = { kind: 'chagrin'; id: string } | { kind: 'chasseur'; id: string } | { kind: 'tir'; id: string };

export interface NightState {
  number: number; // 0 avant la première nuit
  steps: NightStep[]; // appels de cette nuit, calculés à son début
  index: number; // étape en cours ; === steps.length : il ne reste que « le jour se lève »
  seen: string | null; // cible validée de la Voyante
  victim: string | null; // victime validée des loups
  saved: boolean; // potion de vie utilisée cette nuit
  poisoned: string | null; // potion de mort utilisée cette nuit
}

export interface LgState {
  version: 1;
  players: { id: string; name: string }[]; // copie figée, ordre de la liste
  composition: Composition;
  roles: Record<string, Role>;
  lovers: [string, string] | null;
  dead: { id: string; cause: DeathCause }[]; // ordre des morts ; la cause n'est jamais affichée en cours de partie
  potions: { life: boolean; death: boolean };
  phase: Phase;
  dealIndex: number;
  night: NightState;
  dawn: string[]; // morts annoncés au matin, dans l'ordre de la liste des joueurs
  events: LgEvent[]; // conséquences à montrer ; la première est en cours
  eliminated: string | null;
  after: 'debate' | 'ready'; // où aller quand les conséquences sont épuisées et que personne n'a gagné
  winner: Winner | null;
}

/** Nouvelle partie, rôles distribués ; la composition doit avoir été validée. */
export function createGame(players: readonly { id: string; name: string }[], c: Composition, rng?: Rng): LgState {
  return {
    version: 1,
    players: players.map(({ id, name }) => ({ id, name })),
    composition: { wolves: c.wolves, specials: [...c.specials] },
    roles: dealRoles(players.map((p) => p.id), c, rng),
    lovers: null,
    dead: [],
    potions: { life: true, death: true },
    phase: 'deal',
    dealIndex: 0,
    night: { number: 0, steps: [], index: 0, seen: null, victim: null, saved: false, poisoned: null },
    dawn: [],
    events: [],
    eliminated: null,
    after: 'debate',
    winner: null,
  };
}

export function isAlive(s: LgState, id: string): boolean {
  return s.players.some((p) => p.id === id) && !s.dead.some((d) => d.id === id);
}

/** Ids des vivants, dans l'ordre de la liste. */
export function alive(s: LgState): string[] {
  return s.players.map((p) => p.id).filter((id) => isAlive(s, id));
}

export function nameOf(s: LgState, id: string): string {
  return s.players.find((p) => p.id === id)?.name ?? id;
}

/** L'autre amoureux (vivant ou non), ou null si `id` n'est pas amoureux. */
export function partnerOf(s: LgState, id: string): string | null {
  if (!s.lovers) return null;
  const [a, b] = s.lovers;
  if (id === a) return b;
  if (id === b) return a;
  return null;
}

/** Couple formé d'un loup et d'un non-loup : il a sa propre victoire. */
export function isMixedCouple(s: LgState): boolean {
  return s.lovers !== null && s.lovers.filter((id) => s.roles[id] === 'loup').length === 1;
}
