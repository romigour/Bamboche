// Déroulé d'une partie. Chaque fonction renvoie `s` (même référence) si elle ne s'applique pas.
import type { Rng } from '../../../lib/random';
import { kill, winner } from './deaths';
import type { Role } from './roles';
import {
  alive,
  createGame,
  EMPTY_NIGHT,
  hasVote,
  isAlive,
  isWolf,
  type DeathCause,
  type LgState,
  type NightStep,
} from './state';

export function seeRole(s: LgState): LgState {
  if (s.phase !== 'deal') return s;
  const dealIndex = s.dealIndex + 1;
  return { ...s, dealIndex, phase: dealIndex < s.players.length ? 'deal' : 'ready' };
}

/** Appels de la nuit : un rôle absent, mort ou sans pouvoir n'est pas appelé. */
export function nightSteps(s: LgState, nightNumber: number): NightStep[] {
  const livingRole = (role: Role) => alive(s).some((id) => s.roles[id] === role);
  /** Rôle du village : il n'a plus de pouvoir une fois l'Ancien éliminé par le vote. */
  const villager = (role: Role) => !s.powersLost && livingRole(role);
  const steps: NightStep[] = [];
  if (nightNumber === 1) {
    if (s.composition.specials.includes('cupidon')) steps.push('cupidon', 'amoureux');
    if (livingRole('chienloup')) steps.push('chienloup');
  }
  if (villager('voyante')) steps.push('voyante');
  if (villager('salvateur')) steps.push('salvateur');
  steps.push('loups');
  // appelé même s'il est le dernier loup : se taire le dirait
  if (nightNumber % 2 === 0 && livingRole('loupblanc')) steps.push('loupblanc');
  if (villager('sorciere')) steps.push('sorciere');
  if (villager('corbeau')) steps.push('corbeau');
  return steps;
}

export function startNight(s: LgState): LgState {
  if (s.phase !== 'ready') return s;
  const number = s.night.number + 1;
  return {
    ...s,
    phase: 'night',
    night: { ...EMPTY_NIGHT, number, steps: nightSteps(s, number), lastProtected: s.night.protected },
  };
}

export function currentStep(s: LgState): NightStep | null {
  return s.night.steps[s.night.index] ?? null;
}

function atStep(s: LgState, step: NightStep): boolean {
  return s.phase === 'night' && currentStep(s) === step;
}

function nextStep(s: LgState): LgState {
  return { ...s, night: { ...s.night, index: s.night.index + 1 } };
}

export function chooseLovers(s: LgState, a: string, b: string): LgState {
  if (!atStep(s, 'cupidon') || a === b || !isAlive(s, a) || !isAlive(s, b)) return s;
  return { ...s, lovers: [a, b] };
}

export function cupidonDone(s: LgState): LgState {
  return atStep(s, 'cupidon') && s.lovers !== null ? nextStep(s) : s;
}

export function loversDone(s: LgState): LgState {
  return atStep(s, 'amoureux') ? nextStep(s) : s;
}

export function dogWolfChoose(s: LgState, camp: 'village' | 'loups'): LgState {
  return atStep(s, 'chienloup') ? nextStep({ ...s, dogWolf: camp }) : s;
}

export function seerTargets(s: LgState): string[] {
  return alive(s).filter((id) => s.roles[id] !== 'voyante');
}

export function seerChoose(s: LgState, id: string): LgState {
  // un seul rôle vu par nuit : le choix validé ne change plus
  if (!atStep(s, 'voyante') || s.night.seen !== null || !seerTargets(s).includes(id)) return s;
  return { ...s, night: { ...s.night, seen: id } };
}

export function seerDone(s: LgState): LgState {
  return atStep(s, 'voyante') && s.night.seen !== null ? nextStep(s) : s;
}

/** Le Salvateur peut se protéger, mais pas protéger le même joueur deux nuits de suite. */
export function guardTargets(s: LgState): string[] {
  return alive(s).filter((id) => id !== s.night.lastProtected);
}

export function guardChoose(s: LgState, id: string): LgState {
  if (!atStep(s, 'salvateur') || !guardTargets(s).includes(id)) return s;
  return nextStep({ ...s, night: { ...s.night, protected: id } });
}

export function wolfTargets(s: LgState): string[] {
  return alive(s).filter((id) => !isWolf(s, id));
}

export function wolvesChoose(s: LgState, id: string): LgState {
  if (!atStep(s, 'loups') || !wolfTargets(s).includes(id)) return s;
  return nextStep({ ...s, night: { ...s.night, victim: id } });
}

/** Il ne reste que des loups, Loup blanc compris : personne à dévorer. */
export function wolvesPass(s: LgState): LgState {
  return atStep(s, 'loups') && wolfTargets(s).length === 0 ? nextStep(s) : s;
}

export function whiteWolfTargets(s: LgState): string[] {
  return alive(s).filter((id) => isWolf(s, id) && s.roles[id] !== 'loupblanc');
}

/** `null` : personne cette nuit. */
export function whiteWolfChoose(s: LgState, id: string | null): LgState {
  if (!atStep(s, 'loupblanc') || (id !== null && !whiteWolfTargets(s).includes(id))) return s;
  return nextStep({ ...s, night: { ...s.night, whiteVictim: id } });
}

export function witchTargets(s: LgState): string[] {
  return alive(s).filter((id) => s.roles[id] !== 'sorciere');
}

export function witchDecide(s: LgState, d: { save: boolean; poison: string | null }): LgState {
  if (!atStep(s, 'sorciere')) return s;
  const saved = d.save && s.potions.life && s.night.victim !== null;
  const poisoned = d.poison !== null && s.potions.death && witchTargets(s).includes(d.poison) ? d.poison : null;
  return nextStep({
    ...s,
    potions: { life: s.potions.life && !saved, death: s.potions.death && poisoned === null },
    night: { ...s.night, saved, poisoned },
  });
}

export function ravenTargets(s: LgState): string[] {
  return alive(s).filter((id) => s.roles[id] !== 'corbeau');
}

/** `null` : personne n'est accusé. */
export function ravenChoose(s: LgState, id: string | null): LgState {
  if (!atStep(s, 'corbeau') || (id !== null && !ravenTargets(s).includes(id))) return s;
  return nextStep({ ...s, night: { ...s.night, raven: id } });
}

export function endNight(s: LgState): LgState {
  if (s.phase !== 'night' || s.night.index !== s.night.steps.length) return s;
  const { victim, saved, poisoned, whiteVictim } = s.night;
  const deaths: { id: string; cause: DeathCause }[] = [];
  const attacked = victim !== null && !saved && victim !== s.night.protected;
  const elderSurvives = attacked && s.roles[victim] === 'ancien' && !s.elderHit;
  if (attacked && !elderSurvives) deaths.push({ id: victim, cause: 'loups' });
  if (whiteVictim !== null && whiteVictim !== s.night.protected) deaths.push({ id: whiteVictim, cause: 'loupblanc' });
  if (poisoned !== null) deaths.push({ id: poisoned, cause: 'poison' });
  const next = kill({ ...s, elderHit: s.elderHit || elderSurvives }, deaths);
  // les morts de chagrin ne sont pas annoncées ici : elles passent par les événements
  const killed = next.dead.slice(s.dead.length);
  const dawn = s.players
    .map((p) => p.id)
    .filter((id) => killed.some((k) => k.id === id && deaths.some((d) => d.id === id && d.cause === k.cause)));
  return { ...next, dawn, after: 'debate', phase: 'dawn' };
}

/** Suite commune : conséquences en attente, fin de partie, succession ou élection du Maire, sinon `after`. */
function proceed(s: LgState): LgState {
  if (s.events.length > 0) return { ...s, phase: 'event' };
  const won = winner(s);
  if (won !== null) return { ...s, phase: 'end', winner: won };
  if (s.mayor !== null && !hasVote(s, s.mayor)) {
    return { ...s, phase: 'event', events: [{ kind: 'succession', id: s.mayor }] };
  }
  if (s.composition.mayor && s.mayor === null && s.after === 'debate') return { ...s, phase: 'election' };
  return { ...s, phase: s.after };
}

export function ackDawn(s: LgState): LgState {
  return s.phase === 'dawn' ? proceed(s) : s;
}

/** Qui peut être Maire : ceux qui votent. */
export function mayorTargets(s: LgState): string[] {
  return alive(s).filter((id) => hasVote(s, id));
}

export function electMayor(s: LgState, id: string): LgState {
  if (s.phase !== 'election' || !mayorTargets(s).includes(id)) return s;
  return proceed({ ...s, mayor: id });
}

export function nameSuccessor(s: LgState, id: string): LgState {
  if (s.phase !== 'event' || s.events[0]?.kind !== 'succession' || !mayorTargets(s).includes(id)) return s;
  return proceed({ ...s, mayor: id, events: s.events.slice(1) });
}

export function hunterTargets(s: LgState): string[] {
  return alive(s);
}

export function hunterShoot(s: LgState, id: string): LgState {
  const [current, ...waiting] = s.events;
  if (s.phase !== 'event' || current?.kind !== 'chasseur' || !hunterTargets(s).includes(id)) return s;
  const shot = kill({ ...s, events: [] }, [{ id, cause: 'chasseur' }]);
  return { ...shot, events: [{ kind: 'tir', id }, ...shot.events, ...waiting] };
}

export function ackEvent(s: LgState): LgState {
  const [current, ...waiting] = s.events;
  if (s.phase !== 'event' || current === undefined) return s;
  // le tir du Chasseur est obligatoire tant qu'il reste quelqu'un à emporter
  if (current.kind === 'chasseur' && hunterTargets(s).length > 0) return s;
  if (current.kind === 'succession') return s;
  return proceed({ ...s, events: waiting });
}

export function toVote(s: LgState): LgState {
  return s.phase === 'debate' ? { ...s, phase: 'vote' } : s;
}

export function toDebate(s: LgState): LgState {
  return s.phase === 'vote' ? { ...s, phase: 'debate' } : s;
}

/** L'Idiot du village démasqué n'est plus proposé, tant que le village a ses pouvoirs. */
export function voteTargets(s: LgState): string[] {
  return alive(s).filter((id) => s.powersLost || hasVote(s, id));
}

export function eliminate(s: LgState, id: string): LgState {
  if (s.phase !== 'vote' || !voteTargets(s).includes(id)) return s;
  const shown: LgState = { ...s, eliminated: id, after: 'ready', phase: 'reveal' };
  if (s.roles[id] === 'idiot' && !s.powersLost) return { ...shown, idiotSpared: true };
  // les pouvoirs se perdent avant les conséquences : un Chasseur mort de chagrin n'emporte personne
  return kill({ ...shown, powersLost: s.powersLost || s.roles[id] === 'ancien' }, [{ id, cause: 'vote' }]);
}

export function skipVote(s: LgState): LgState {
  return s.phase === 'vote' ? proceed({ ...s, eliminated: null, after: 'ready' }) : s;
}

export function ackReveal(s: LgState): LgState {
  return s.phase === 'reveal' ? proceed(s) : s;
}

export function replay(s: LgState, rng?: Rng): LgState {
  return s.phase === 'end' ? createGame(s.players, s.composition, rng) : s;
}
