// Déroulé d'une partie. Chaque fonction renvoie `s` (même référence) si elle ne s'applique pas.
import type { Rng } from '../../../lib/random';
import { kill, winner } from './deaths';
import { alive, createGame, isAlive, type DeathCause, type LgState, type NightStep } from './state';

export function seeRole(s: LgState): LgState {
  if (s.phase !== 'deal') return s;
  const dealIndex = s.dealIndex + 1;
  return { ...s, dealIndex, phase: dealIndex < s.players.length ? 'deal' : 'ready' };
}

/** Appels de la nuit : un rôle absent ou mort n'est pas appelé. */
export function nightSteps(s: LgState, nightNumber: number): NightStep[] {
  const livingRole = (role: string) => alive(s).some((id) => s.roles[id] === role);
  const steps: NightStep[] = [];
  if (nightNumber === 1 && s.composition.specials.includes('cupidon')) steps.push('cupidon', 'amoureux');
  if (livingRole('voyante')) steps.push('voyante');
  steps.push('loups');
  if (livingRole('sorciere')) steps.push('sorciere');
  return steps;
}

export function startNight(s: LgState): LgState {
  if (s.phase !== 'ready') return s;
  const number = s.night.number + 1;
  return {
    ...s,
    phase: 'night',
    night: { number, steps: nightSteps(s, number), index: 0, seen: null, victim: null, saved: false, poisoned: null },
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

export function wolfTargets(s: LgState): string[] {
  return alive(s).filter((id) => s.roles[id] !== 'loup');
}

export function wolvesChoose(s: LgState, id: string): LgState {
  if (!atStep(s, 'loups') || !wolfTargets(s).includes(id)) return s;
  return nextStep({ ...s, night: { ...s.night, victim: id } });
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

export function endNight(s: LgState): LgState {
  if (s.phase !== 'night' || s.night.index !== s.night.steps.length) return s;
  const { victim, saved, poisoned } = s.night;
  const deaths: { id: string; cause: DeathCause }[] = [];
  if (victim !== null && !saved) deaths.push({ id: victim, cause: 'loups' });
  if (poisoned !== null) deaths.push({ id: poisoned, cause: 'poison' });
  const next = kill(s, deaths);
  // les morts de chagrin ne sont pas annoncées ici : elles passent par les événements
  const killed = next.dead.slice(s.dead.length);
  const dawn = s.players
    .map((p) => p.id)
    .filter((id) => killed.some((k) => k.id === id && deaths.some((d) => d.id === id && d.cause === k.cause)));
  return { ...next, dawn, after: 'debate', phase: 'dawn' };
}

/** Suite commune : conséquences en attente, puis fin de partie, sinon `after`. */
function proceed(s: LgState): LgState {
  if (s.events.length > 0) return { ...s, phase: 'event' };
  const won = winner(s);
  return won !== null ? { ...s, phase: 'end', winner: won } : { ...s, phase: s.after };
}

export function ackDawn(s: LgState): LgState {
  return s.phase === 'dawn' ? proceed(s) : s;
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
  return proceed({ ...s, events: waiting });
}

export function toVote(s: LgState): LgState {
  return s.phase === 'debate' ? { ...s, phase: 'vote' } : s;
}

export function toDebate(s: LgState): LgState {
  return s.phase === 'vote' ? { ...s, phase: 'debate' } : s;
}

export function eliminate(s: LgState, id: string): LgState {
  if (s.phase !== 'vote' || !isAlive(s, id)) return s;
  return { ...kill(s, [{ id, cause: 'vote' }]), eliminated: id, after: 'ready', phase: 'reveal' };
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
