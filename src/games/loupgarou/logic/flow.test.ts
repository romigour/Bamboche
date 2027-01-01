import { describe, expect, test } from 'vitest';
import { seq } from '../../../lib/test-rng';
import { game } from './fixtures';
import type { Role } from './roles';
import { createGame, type LgState, type NightState, type NightStep } from './state';
import {
  ackDawn,
  ackEvent,
  ackReveal,
  chooseLovers,
  cupidonDone,
  currentStep,
  eliminate,
  endNight,
  hunterShoot,
  hunterTargets,
  loversDone,
  nightSteps,
  replay,
  seeRole,
  seerChoose,
  seerDone,
  seerTargets,
  skipVote,
  startNight,
  toDebate,
  toVote,
  witchDecide,
  witchTargets,
  wolfTargets,
  wolvesChoose,
} from './flow';

const five = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, name: id }));

const allRoles: Record<string, Role> = {
  l: 'loup',
  y: 'voyante',
  s: 'sorciere',
  h: 'chasseur',
  c: 'cupidon',
  f: 'petitefille',
  v: 'villageois',
  x: 'villageois',
};

const STEPS: NightStep[] = ['cupidon', 'amoureux', 'voyante', 'loups', 'sorciere'];

/** Partie en pleine nuit 1, à l'étape demandée. */
function atStep(step: NightStep, night: Partial<NightState> = {}): LgState {
  const base = game(allRoles);
  return { ...base, phase: 'night', night: { ...base.night, steps: STEPS, index: STEPS.indexOf(step), ...night } };
}

/** Nuit dont tous les appels sont passés : il ne reste que le jour à lever. */
function nightOver(roles: Record<string, Role>, night: Partial<NightState>, extra: Partial<LgState> = {}): LgState {
  const base = game(roles, extra);
  return { ...base, phase: 'night', night: { ...base.night, steps: ['loups'], index: 1, ...night } };
}

describe('distribution et début de nuit', () => {
  test('distribution : chacun son tour, puis avant la première nuit', () => {
    let s = createGame(five, { wolves: 1, specials: ['voyante'] }, seq(0.2));
    for (let i = 0; i < 4; i++) s = seeRole(s);
    expect(s.phase).toBe('deal');
    expect(s.dealIndex).toBe(4);
    s = seeRole(s);
    expect(s.phase).toBe('ready');
    expect(seeRole(s)).toBe(s);
  });

  test('nuit 1 complète, nuit 2 sans Cupidon', () => {
    const s = game(allRoles, { phase: 'ready', night: { ...game(allRoles).night, number: 0 } });
    expect(nightSteps(s, 1)).toEqual(['cupidon', 'amoureux', 'voyante', 'loups', 'sorciere']);
    expect(nightSteps(s, 2)).toEqual(['voyante', 'loups', 'sorciere']);
  });

  test('Voyante morte, Cupidon absent : pas appelés', () => {
    const s = game({ l: 'loup', y: 'voyante', s: 'sorciere', a: 'villageois', b: 'villageois' }, {
      dead: [{ id: 'y', cause: 'vote' }],
    });
    expect(nightSteps(s, 1)).toEqual(['loups', 'sorciere']);
  });

  test('Sorcière morte : pas appelée ; sans potion, elle l’est quand même', () => {
    const empty = game(allRoles, { potions: { life: false, death: false } });
    expect(nightSteps(empty, 2)).toContain('sorciere');
    const dead = game(allRoles, { dead: [{ id: 's', cause: 'vote' }] });
    expect(nightSteps(dead, 2)).toEqual(['voyante', 'loups']);
  });

  test('startNight remet les actions à zéro', () => {
    const base = game(allRoles);
    const s = game(allRoles, {
      phase: 'ready',
      night: {
        number: 1,
        steps: ['loups'],
        index: 1,
        seen: 'l',
        victim: 'v',
        saved: true,
        poisoned: 'x',
        protected: null,
        lastProtected: 'v',
        whiteVictim: 'l',
        raven: 'x',
      },
    });
    const t = startNight(s);
    expect(t.phase).toBe('night');
    expect(t.night).toEqual({
      number: 2,
      steps: ['voyante', 'loups', 'sorciere'],
      index: 0,
      seen: null,
      victim: null,
      saved: false,
      poisoned: null,
      protected: null,
      lastProtected: null,
      whiteVictim: null,
      raven: null,
    });
    expect(currentStep(t)).toBe('voyante');
    expect(startNight(base)).toBe(base);
  });

  test('currentStep : null quand tous les appels sont passés', () => {
    expect(currentStep(nightOver(allRoles, {}))).toBeNull();
  });
});

describe('les appels de la nuit', () => {
  test('Cupidon : deux joueurs différents, puis C’est fait', () => {
    const s = atStep('cupidon');
    expect(chooseLovers(s, 'a', 'a')).toBe(s);
    expect(chooseLovers(s, 'v', 'v')).toBe(s);
    expect(chooseLovers(s, 'v', 'inconnu')).toBe(s);
    expect(cupidonDone(s)).toBe(s);
    const chosen = chooseLovers(s, 'c', 'v'); // Cupidon peut se choisir
    expect(chosen.lovers).toEqual(['c', 'v']);
    expect(chosen.night.index).toBe(0);
    const done = cupidonDone(chosen);
    expect(done.night.index).toBe(1);
    expect(currentStep(done)).toBe('amoureux');
    expect(loversDone(done).night.index).toBe(2);
    expect(loversDone(s)).toBe(s);
  });

  test('la Voyante ne peut pas se choisir', () => {
    const s = atStep('voyante');
    expect(seerTargets(s)).toEqual(['l', 's', 'h', 'c', 'f', 'v', 'x']);
    expect(seerChoose(s, 'y')).toBe(s);
    expect(seerDone(s)).toBe(s);
    const seen = seerChoose(s, 'l');
    expect(seen.night.seen).toBe('l');
    expect(seen.night.index).toBe(s.night.index);
    expect(seerDone(seen).night.index).toBe(s.night.index + 1);
  });

  test('la Voyante ne voit qu’un rôle par nuit', () => {
    const seen = seerChoose(atStep('voyante'), 'l');
    expect(seerChoose(seen, 'v')).toBe(seen);
  });

  test('les loups ne peuvent pas désigner un loup', () => {
    const base = atStep('loups');
    const s: LgState = { ...base, dead: [{ id: 'x', cause: 'vote' }] };
    expect(wolfTargets(s)).toEqual(['y', 's', 'h', 'c', 'f', 'v']);
    expect(wolvesChoose(s, 'l')).toBe(s);
    expect(wolvesChoose(s, 'x')).toBe(s);
    const t = wolvesChoose(s, 'v');
    expect(t.night.victim).toBe('v');
    expect(t.night.index).toBe(s.night.index + 1);
    expect(t.dead).toEqual(s.dead); // personne ne meurt avant le matin
  });

  test('Sorcière : rien n’est consommé avant sa décision, puis potions consommées', () => {
    const s = atStep('sorciere', { victim: 'v' });
    expect(s.potions).toEqual({ life: true, death: true });
    const t = witchDecide(s, { save: true, poison: 'x' });
    expect(t.potions).toEqual({ life: false, death: false });
    expect(t.night.saved).toBe(true);
    expect(t.night.poisoned).toBe('x');
    expect(currentStep(t)).toBeNull();
    expect(witchDecide(t, { save: false, poison: null })).toBe(t);
  });

  test('Sorcière qui ne fait rien : potions gardées', () => {
    const t = witchDecide(atStep('sorciere', { victim: 'v' }), { save: false, poison: null });
    expect(t.potions).toEqual({ life: true, death: true });
    expect(t.night.index).toBe(STEPS.length);
  });

  test('Sorcière sans potion de vie : « sauver » ignoré ; ne peut pas s’empoisonner', () => {
    const s = { ...atStep('sorciere', { victim: 'v' }), potions: { life: false, death: true } };
    expect(witchDecide(s, { save: true, poison: null }).night.saved).toBe(false);
    const self = witchDecide(s, { save: false, poison: 's' });
    expect(self.night.poisoned).toBeNull();
    expect(self.potions.death).toBe(true);
    expect(witchTargets(s)).not.toContain('s');
  });

  test('Sorcière : poison ignoré sans potion de mort ou sur un mort, « sauver » sans victime', () => {
    const noDeath = { ...atStep('sorciere', { victim: 'v' }), potions: { life: true, death: false } };
    expect(witchDecide(noDeath, { save: false, poison: 'x' }).night.poisoned).toBeNull();
    const dead: LgState = { ...atStep('sorciere'), dead: [{ id: 'x', cause: 'vote' }] };
    const t = witchDecide(dead, { save: true, poison: 'x' });
    expect(t.night.poisoned).toBeNull();
    expect(t.night.saved).toBe(false);
    expect(t.potions).toEqual({ life: true, death: true });
  });

  test('la Sorcière peut se sauver elle-même', () => {
    const t = witchDecide(atStep('sorciere', { victim: 's' }), { save: true, poison: null });
    expect(t.night.saved).toBe(true);
    expect(endNight(t).dawn).toEqual([]);
  });

  test('un appel hors de son étape ou hors de la nuit ne fait rien', () => {
    const s = atStep('loups');
    expect(chooseLovers(s, 'a', 'v')).toBe(s);
    expect(cupidonDone(s)).toBe(s);
    expect(loversDone(s)).toBe(s);
    expect(seerChoose(s, 'v')).toBe(s);
    expect(seerDone(s)).toBe(s);
    expect(witchDecide(s, { save: false, poison: null })).toBe(s);
    expect(endNight(s)).toBe(s);
    const day: LgState = { ...s, phase: 'debate' };
    expect(wolvesChoose(day, 'v')).toBe(day);
    expect(endNight(day)).toBe(day);
  });
});

describe('le matin', () => {
  test('aube : victime sauvée → personne', () => {
    const t = endNight(nightOver(allRoles, { victim: 'v', saved: true }));
    expect(t.dawn).toEqual([]);
    expect(t.dead).toEqual([]);
    expect(t.phase).toBe('dawn');
    expect(ackDawn(t).phase).toBe('debate');
  });

  test('aube : deux morts dans l’ordre de la liste, jamais avec la cause', () => {
    const roles: Record<string, Role> = {
      a: 'loup',
      b: 'villageois',
      c: 'sorciere',
      d: 'villageois',
      e: 'villageois',
      f: 'villageois',
    };
    const t = endNight(nightOver(roles, { victim: 'e', poisoned: 'b' }));
    expect(t.dawn).toEqual(['b', 'e']);
    expect(t.dead).toEqual([
      { id: 'e', cause: 'loups' },
      { id: 'b', cause: 'poison' },
    ]);
    expect(t.after).toBe('debate');
  });

  test('victime aussi empoisonnée : annoncée une seule fois', () => {
    const t = endNight(nightOver(allRoles, { victim: 'v', poisoned: 'v' }));
    expect(t.dawn).toEqual(['v']);
  });

  test('un amoureux dévoré, l’autre empoisonné : le second meurt de chagrin, après l’annonce', () => {
    const t = endNight(nightOver(allRoles, { victim: 'v', poisoned: 'x' }, { lovers: ['v', 'x'] }));
    expect(t.dawn).toEqual(['v']);
    expect(t.dead).toEqual([
      { id: 'v', cause: 'loups' },
      { id: 'x', cause: 'chagrin' },
    ]);
    const u = ackDawn(t);
    expect(u.phase).toBe('event');
    expect(u.events[0]).toEqual({ kind: 'chagrin', id: 'x' });
    expect(ackEvent(u).phase).toBe('debate');
  });

  test('Chasseur tué la nuit : il tire après l’annonce', () => {
    const t = endNight(nightOver(allRoles, { victim: 'h' }));
    expect(t.dawn).toEqual(['h']);
    const u = ackDawn(t);
    expect(u.phase).toBe('event');
    expect(u.events).toEqual([{ kind: 'chasseur', id: 'h' }]);
    expect(ackEvent(u)).toBe(u);
    expect(hunterShoot(u, 'h')).toBe(u);
    const shot = hunterShoot(u, 'x');
    expect(shot.events).toEqual([{ kind: 'tir', id: 'x' }]);
    expect(shot.dead).toContainEqual({ id: 'x', cause: 'chasseur' });
    expect(hunterShoot(shot, 'v')).toBe(shot);
    expect(ackEvent(shot).phase).toBe('debate');
  });

  test('le tir et ses suites passent avant les événements qui attendaient', () => {
    const base = game(allRoles, {
      phase: 'event',
      lovers: ['v', 'x'],
      dead: [{ id: 'h', cause: 'loups' }],
      events: [
        { kind: 'chasseur', id: 'h' },
        { kind: 'chagrin', id: 'f' },
      ],
    });
    expect(hunterShoot(base, 'v').events).toEqual([
      { kind: 'tir', id: 'v' },
      { kind: 'chagrin', id: 'x' },
      { kind: 'chagrin', id: 'f' },
    ]);
  });

  test('Chasseur sans personne à emporter : on peut continuer', () => {
    const s = game({ h: 'chasseur', l: 'loup' }, {
      phase: 'event',
      dead: [
        { id: 'h', cause: 'loups' },
        { id: 'l', cause: 'poison' },
      ],
      events: [{ kind: 'chasseur', id: 'h' }],
    });
    expect(hunterTargets(s)).toEqual([]);
    const t = ackEvent(s);
    expect(t.phase).toBe('end');
    expect(t.winner).toBe('personne');
  });
});

describe('le jour', () => {
  test('vote : aller et retour avec le débat', () => {
    const s = game(allRoles);
    const v = toVote(s);
    expect(v.phase).toBe('vote');
    expect(toDebate(v).phase).toBe('debate');
    expect(toDebate(s)).toBe(s);
    expect(toVote(v)).toBe(v);
    expect(eliminate(s, 'v')).toBe(s);
    expect(skipVote(s)).toBe(s);
    expect(ackDawn(s)).toBe(s);
    expect(ackEvent(s)).toBe(s);
    expect(ackReveal(s)).toBe(s);
  });

  test('vote : éliminé, rôle révélé, puis la nuit suivante', () => {
    const s = toVote(game(allRoles));
    expect(eliminate(s, 'inconnu')).toBe(s);
    const t = eliminate(s, 'v');
    expect(t.phase).toBe('reveal');
    expect(t.eliminated).toBe('v');
    expect(t.dead).toEqual([{ id: 'v', cause: 'vote' }]);
    expect(ackReveal(t).phase).toBe('ready');
    const again: LgState = { ...t, phase: 'vote' };
    expect(eliminate(again, 'v')).toBe(again);
  });

  test('Chasseur éliminé : la révélation, puis son tir, puis la nuit', () => {
    const t = ackReveal(eliminate(toVote(game(allRoles)), 'h'));
    expect(t.phase).toBe('event');
    expect(ackEvent(hunterShoot(t, 'x')).phase).toBe('ready');
  });

  test('Personne aujourd’hui → nuit suivante', () => {
    const t = skipVote(toVote(game(allRoles)));
    expect(t.phase).toBe('ready');
    expect(t.dead).toEqual([]);
  });

  test('fin de partie dès que le dernier loup meurt', () => {
    const t = ackReveal(eliminate(toVote(game(allRoles)), 'l'));
    expect(t.phase).toBe('end');
    expect(t.winner).toBe('village');
  });

  test('Rejouer : mêmes joueurs, même composition, nouvelle distribution', () => {
    const s = game(allRoles, { phase: 'end', winner: 'village', dead: [{ id: 'l', cause: 'vote' }] });
    const t = replay(s, seq(0.3));
    expect(t.phase).toBe('deal');
    expect(t.dealIndex).toBe(0);
    expect(t.players).toEqual(s.players);
    expect(t.composition).toEqual(s.composition);
    expect(t.dead).toEqual([]);
    expect(t.winner).toBeNull();
    const playing = game(allRoles);
    expect(replay(playing)).toBe(playing);
  });
});
