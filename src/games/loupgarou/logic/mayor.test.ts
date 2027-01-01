import { describe, expect, test } from 'vitest';
import { winner } from './deaths';
import { game } from './fixtures';
import {
  ackDawn,
  ackEvent,
  ackReveal,
  electMayor,
  eliminate,
  hunterShoot,
  mayorTargets,
  nameSuccessor,
  replay,
  skipVote,
  toVote,
} from './flow';
import type { Role } from './roles';
import type { LgState } from './state';

const roles: Record<string, Role> = {
  l: 'loup',
  h: 'chasseur',
  i: 'idiot',
  v: 'villageois',
  w: 'villageois',
  x: 'villageois',
};
/** Partie avec l'option Maire. */
function withMayor(extra: Partial<LgState> = {}): LgState {
  const s = game(roles, extra);
  return { ...s, composition: { ...s.composition, mayor: true } };
}

describe('élection', () => {
  test('le premier matin mène à l’élection, puis au débat', () => {
    const s = ackDawn(withMayor({ phase: 'dawn' }));
    expect(s.phase).toBe('election');
    expect(electMayor(s, 'inconnu')).toBe(s);
    const t = electMayor(s, 'l'); // un loup peut être élu
    expect(t).toMatchObject({ phase: 'debate', mayor: 'l' });
    expect(electMayor(t, 'v')).toBe(t);
  });
  test('un mort de la nuit ne peut pas être élu', () => {
    const s = ackDawn(withMayor({ phase: 'dawn', dead: [{ id: 'v', cause: 'loups' }] }));
    expect(mayorTargets(s)).toEqual(['l', 'h', 'i', 'w', 'x']);
    expect(electMayor(s, 'v')).toBe(s);
  });
  test('pas d’élection sans l’option, ni une fois le Maire élu', () => {
    expect(ackDawn(game(roles, { phase: 'dawn' })).phase).toBe('debate');
    expect(ackDawn(withMayor({ phase: 'dawn', mayor: 'v' })).phase).toBe('debate');
  });
  test('pas d’élection si la partie est finie dès le matin', () => {
    expect(ackDawn(withMayor({ phase: 'dawn', dead: [{ id: 'l', cause: 'poison' }] })).phase).toBe('end');
  });
});

describe('succession', () => {
  test('le Maire éliminé désigne son successeur, puis la nuit', () => {
    const s = ackReveal(eliminate(toVote(withMayor({ mayor: 'v' })), 'v'));
    expect(s.phase).toBe('event');
    expect(s.events).toEqual([{ kind: 'succession', id: 'v' }]);
    expect(ackEvent(s)).toBe(s); // obligatoire
    expect(nameSuccessor(s, 'v')).toBe(s);
    expect(nameSuccessor(s, 'w')).toMatchObject({ phase: 'ready', mayor: 'w', events: [] });
  });
  test('le Maire mort la nuit : succession, puis débat sans nouvelle élection', () => {
    const s = ackDawn(withMayor({ phase: 'dawn', mayor: 'v', dead: [{ id: 'v', cause: 'loups' }] }));
    expect(s.events[0]).toEqual({ kind: 'succession', id: 'v' });
    expect(nameSuccessor(s, 'x').phase).toBe('debate');
  });
  test('Maire et Chasseur : il tire d’abord, et ne peut pas nommer sa victime', () => {
    const s = ackReveal(eliminate(toVote(withMayor({ mayor: 'h' })), 'h'));
    expect(s.events[0].kind).toBe('chasseur');
    expect(nameSuccessor(s, 'w')).toBe(s);
    const t = ackEvent(hunterShoot(s, 'v'));
    expect(t.events).toEqual([{ kind: 'succession', id: 'h' }]);
    expect(mayorTargets(t)).toEqual(['l', 'i', 'w', 'x']);
  });
  test('pas de succession quand la partie est finie', () => {
    expect(ackReveal(eliminate(toVote(withMayor({ mayor: 'l' })), 'l'))).toMatchObject({ phase: 'end', winner: 'village' });
  });
  test('l’Idiot du village épargné ne vote plus : il transmet son titre et ne peut plus le recevoir', () => {
    const s = ackReveal(eliminate(toVote(withMayor({ mayor: 'i' })), 'i'));
    expect(s.events).toEqual([{ kind: 'succession', id: 'i' }]);
    expect(mayorTargets(s)).not.toContain('i');
    expect(nameSuccessor(s, 'w').mayor).toBe('w');
  });
  test('« Personne aujourd’hui » ne change pas le Maire', () => {
    expect(skipVote(toVote(withMayor({ mayor: 'v' })))).toMatchObject({ phase: 'ready', mayor: 'v' });
  });
});

describe('fin de partie : la voix double compte', () => {
  const four: Record<string, Role> = { l: 'loup', m: 'loup', v: 'villageois', w: 'villageois' };
  test('égalité, Maire villageois : la partie continue', () => expect(winner(game(four, { mayor: 'v' }))).toBeNull());
  test('égalité, Maire loup : les loups gagnent', () => expect(winner(game(four, { mayor: 'l' }))).toBe('loups'));
  test('égalité, Maire mort : son successeur peut tout changer', () => {
    const s = game({ ...four, x: 'villageois' }, { mayor: 'x', dead: [{ id: 'x', cause: 'vote' }] });
    expect(winner(s)).toBeNull();
  });
  test('un loup de plus que les autres : les loups gagnent, même sans le Maire', () => {
    expect(winner(game({ l: 'loup', m: 'loup', v: 'villageois' }, { mayor: 'v' }))).toBe('loups');
  });
  test('plus personne face aux loups : ils gagnent, même si le Maire vient de mourir', () => {
    expect(winner(game({ l: 'loup', v: 'villageois' }, { mayor: 'v', dead: [{ id: 'v', cause: 'loups' }] }))).toBe('loups');
  });
  test('le Loup blanc face au Maire : la partie continue', () => {
    expect(winner(game({ b: 'loupblanc', v: 'villageois' }, { mayor: 'v' }))).toBeNull();
    expect(winner(game({ b: 'loupblanc', v: 'villageois' }, { mayor: 'b' }))).toBe('loupblanc');
  });
});

test('Rejouer garde l’option, pas le Maire', () => {
  const t = replay(withMayor({ phase: 'end', winner: 'village', mayor: 'v' }));
  expect(t.composition.mayor).toBe(true);
  expect(t.mayor).toBeNull();
});
