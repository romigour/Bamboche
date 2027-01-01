import type { Rng } from '../../../lib/random';
import { dealRoles, type Composition } from './composition';
import type { Role } from './roles';

export type Winner = 'village' | 'loups' | 'loupblanc' | 'amoureux' | 'personne';
export type NightStep =
  | 'cupidon' | 'amoureux' | 'chienloup'
  | 'voyante' | 'salvateur' | 'loups' | 'loupblanc' | 'sorciere' | 'corbeau';
export type DeathCause = 'loups' | 'loupblanc' | 'poison' | 'vote' | 'chagrin' | 'chasseur';
export type Phase = 'deal' | 'ready' | 'night' | 'dawn' | 'event' | 'election' | 'debate' | 'vote' | 'reveal' | 'end';
/** `succession` : le Maire (`id`) ne peut plus voter, il désigne qui le remplace. */
export type LgEvent = { kind: 'chagrin' | 'chasseur' | 'tir' | 'succession'; id: string };
/** Camps à la fin : le Loup blanc est seul contre tous. */
export type Camp = 'village' | 'loups' | 'seul';

export interface NightState {
  number: number; // 0 avant la première nuit
  steps: NightStep[]; // appels de cette nuit, calculés à son début
  index: number; // étape en cours ; === steps.length : il ne reste que « le jour se lève »
  seen: string | null; // cible validée de la Voyante
  victim: string | null; // victime validée des loups
  saved: boolean; // potion de vie utilisée cette nuit
  poisoned: string | null; // potion de mort utilisée cette nuit
  protected: string | null; // joueur protégé par le Salvateur
  lastProtected: string | null; // celui de la nuit d'avant : pas deux fois de suite
  whiteVictim: string | null; // loup dévoré par le Loup blanc
  raven: string | null; // joueur accusé par le Corbeau, pour le vote du lendemain
}

/** Nuit vierge, avant tout appel. */
export const EMPTY_NIGHT: Readonly<NightState> = {
  number: 0,
  steps: [],
  index: 0,
  seen: null,
  victim: null,
  saved: false,
  poisoned: null,
  protected: null,
  lastProtected: null,
  whiteVictim: null,
  raven: null,
};

export interface LgState {
  version: 1;
  players: { id: string; name: string }[]; // copie figée, ordre de la liste
  composition: Composition;
  roles: Record<string, Role>;
  lovers: [string, string] | null;
  dead: { id: string; cause: DeathCause }[]; // ordre des morts ; la cause n'est jamais affichée en cours de partie
  potions: { life: boolean; death: boolean };
  dogWolf: 'village' | 'loups' | null; // camp choisi par le Chien-loup
  elderHit: boolean; // l'Ancien a déjà survécu à une attaque
  powersLost: boolean; // l'Ancien a été éliminé par le vote
  idiotSpared: boolean; // l'Idiot du village est démasqué : en vie, mais sans voix
  mayor: string | null; // null tant que le Maire n'est pas élu, ou sans l'option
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
    composition: { wolves: c.wolves, specials: [...c.specials], mayor: c.mayor ?? false },
    roles: dealRoles(players.map((p) => p.id), c, rng),
    lovers: null,
    dead: [],
    potions: { life: true, death: true },
    dogWolf: null,
    elderHit: false,
    powersLost: false,
    idiotSpared: false,
    mayor: null,
    phase: 'deal',
    dealIndex: 0,
    night: { ...EMPTY_NIGHT },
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

/** Camp d'un joueur ; un Chien-loup qui n'a pas encore choisi compte avec le village. */
export function campOf(s: LgState, id: string): Camp {
  const role = s.roles[id];
  if (role === 'loupblanc') return 'seul';
  if (role === 'loup') return 'loups';
  return role === 'chienloup' ? (s.dogWolf ?? 'village') : 'village';
}

/** Se réveille avec les loups (Loup blanc compris). */
export function isWolf(s: LgState, id: string): boolean {
  return campOf(s, id) !== 'village';
}

/** En vie, et pas l'Idiot du village démasqué. */
export function hasVote(s: LgState, id: string): boolean {
  return isAlive(s, id) && !(s.idiotSpared && s.roles[id] === 'idiot');
}

/** Couple de deux camps différents : il a sa propre victoire. */
export function isMixedCouple(s: LgState): boolean {
  return s.lovers !== null && campOf(s, s.lovers[0]) !== campOf(s, s.lovers[1]);
}
