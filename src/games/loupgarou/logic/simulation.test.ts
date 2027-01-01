// Parties entières jouées au hasard : aucune combinaison de rôles ne bloque le déroulé.
import { expect, test } from 'vitest';
import { suggestedWolves, maxWolves, validateComposition, type Composition } from './composition';
import * as f from './flow';
import { SPECIAL_ROLES } from './roles';
import { alive, createGame, hasVote, isAlive, type LgState } from './state';

/** Tirage reproductible (mulberry32). */
function rngOf(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Un coup permis, au hasard ; le vote élimine toujours quelqu'un, pour que la partie finisse. */
function move(s: LgState, rng: () => number): LgState {
  const pick = <T>(list: T[]): T => {
    expect(list.length, `${s.phase} / ${f.currentStep(s)} : rien à choisir`).toBeGreaterThan(0);
    return list[Math.floor(rng() * list.length)];
  };
  switch (s.phase) {
    case 'deal':
      return f.seeRole(s);
    case 'ready':
      return f.startNight(s);
    case 'dawn':
      return f.ackDawn(s);
    case 'election':
      return f.electMayor(s, pick(f.mayorTargets(s)));
    case 'debate':
      return f.toVote(s);
    case 'vote':
      return f.eliminate(s, pick(f.voteTargets(s)));
    case 'reveal':
      return f.ackReveal(s);
    case 'event': {
      const { kind } = s.events[0];
      if (kind === 'succession') return f.nameSuccessor(s, pick(f.mayorTargets(s)));
      if (kind === 'chasseur' && f.hunterTargets(s).length > 0) return f.hunterShoot(s, pick(f.hunterTargets(s)));
      return f.ackEvent(s);
    }
    case 'night':
      switch (f.currentStep(s)) {
        case null:
          return f.endNight(s);
        case 'cupidon': {
          const a = pick(alive(s));
          return s.lovers === null ? f.chooseLovers(s, a, pick(alive(s).filter((id) => id !== a))) : f.cupidonDone(s);
        }
        case 'amoureux':
          return f.loversDone(s);
        case 'chienloup':
          return f.dogWolfChoose(s, pick(['village', 'loups']));
        case 'voyante':
          return s.night.seen === null ? f.seerChoose(s, pick(f.seerTargets(s))) : f.seerDone(s);
        case 'salvateur':
          return f.guardChoose(s, pick(f.guardTargets(s)));
        case 'loups':
          return f.wolfTargets(s).length === 0 ? f.wolvesPass(s) : f.wolvesChoose(s, pick(f.wolfTargets(s)));
        case 'loupblanc':
          return f.whiteWolfChoose(s, pick([null, ...f.whiteWolfTargets(s)]));
        case 'sorciere':
          return f.witchDecide(s, { save: rng() < 0.5, poison: pick([null, ...f.witchTargets(s)]) });
        case 'corbeau':
          return f.ravenChoose(s, pick([null, ...f.ravenTargets(s)]));
      }
  }
  throw new Error(`phase sans coup : ${s.phase}`);
}

test('400 parties au hasard vont toutes jusqu’à une fin', () => {
  const winners = new Set<string>();
  for (let seed = 1; seed <= 400; seed++) {
    const rng = rngOf(seed);
    const n = 5 + (seed % 16);
    const specials = SPECIAL_ROLES.filter(() => rng() < 0.6);
    let c: Composition = { wolves: Math.min(suggestedWolves(n), maxWolves(n, specials)), specials, mayor: seed % 2 === 0 };
    while (!validateComposition(n, c).ok) c = { ...c, specials: c.specials.slice(1) };
    let s = createGame(Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `J${i}` })), c, rng);
    for (let moves = 0; s.phase !== 'end'; moves++) {
      expect(moves, `partie ${seed} sans fin`).toBeLessThan(1000);
      const next = move(s, rng);
      expect(next, `partie ${seed} bloquée : ${s.phase} / ${f.currentStep(s)}`).not.toBe(s);
      s = next;
      if (s.phase === 'debate' || s.phase === 'vote') {
        // une partie en cours a toujours un Maire qui vote, et au moins deux joueurs
        expect(s.mayor !== null && hasVote(s, s.mayor)).toBe(c.mayor);
        expect(alive(s).length).toBeGreaterThan(1);
      }
    }
    if (s.winner === 'loupblanc') expect(s.players.some((p) => s.roles[p.id] === 'loupblanc' && isAlive(s, p.id))).toBe(true);
    winners.add(s.winner!);
  }
  // la victoire des amoureux est trop rare au hasard pour être exigée ici (voir deaths.test.ts)
  for (const w of ['loupblanc', 'loups', 'village']) expect(winners).toContain(w);
});
