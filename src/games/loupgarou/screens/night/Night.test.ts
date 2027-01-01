import { fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { game } from '../../logic/fixtures';
import { ROLE_INFO } from '../../logic/roles';
import type { LgState, NightState, NightStep } from '../../logic/state';
import { GAP_MS, LOVERS_MS } from '../../voice/cues';
import { VoiceError, type Narrator, type VoiceErrorKind } from '../../voice/narrator';
import type { PhraseId } from '../../voice/phrases';
import Night from './Night.svelte';
import { expectNoVividFill } from './noVividFill';

/** Retour tactile des boutons (clic sonore, vibration) : jamais la nuit. */
const fb = vi.hoisted(() => ({ tap: vi.fn() }));
vi.mock('../../../../lib/feedback', async (importOriginal) => ({ ...(await importOriginal<typeof import('../../../../lib/feedback')>()), tap: fb.tap }));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  fb.tap.mockClear();
});
afterEach(() => vi.useRealTimers());

/** Laisse la boucle de nuit avancer jusqu'à sa prochaine attente. */
const flush = () => new Promise<void>((r) => setTimeout(r, 0));

const PLAYERS = [
  { id: 'c', name: 'Hugo' },
  { id: 'v', name: 'Inès' },
  { id: 't', name: 'Tom' },
  { id: 'z', name: 'Zoé' },
  { id: 'l', name: 'Léa' },
  { id: 'm', name: 'Max' },
];
const NAMES = PLAYERS.map((p) => p.name);
const ROLE_NAMES = Object.values(ROLE_INFO).map((r) => r.name);

/** Nuit 1 en cours aux étapes données (Hugo Cupidon, Inès Voyante, Tom et Zoé loups, Léa villageoise, Max Sorcière). */
function nightState(steps: NightStep[], night: Partial<NightState> = {}, extra: Partial<LgState> = {}): LgState {
  const base = game({ c: 'cupidon', v: 'voyante', t: 'loup', z: 'loup', l: 'villageois', m: 'sorciere' }, { players: PLAYERS });
  return { ...base, phase: 'night', night: { ...base.night, number: 1, steps, index: 0, ...night }, ...extra };
}

/** Faux narrateur : chaque say/pause attend que le test la termine (finish) ou la fasse échouer (failNext). */
function fakeNarrator() {
  const calls: PhraseId[] = [];
  const pauses: number[] = [];
  let current: { resolve: () => void; reject: (e: unknown) => void } | null = null;
  const next = () =>
    new Promise<void>((resolve, reject) => {
      current = { resolve, reject };
    });
  const take = () => {
    const c = current;
    current = null;
    if (!c) throw new Error('aucune phrase en cours');
    return c;
  };
  const narrator = {
    say: vi.fn((id: PhraseId) => {
      calls.push(id);
      return next();
    }),
    pause: vi.fn((ms: number) => {
      pauses.push(ms);
      return next();
    }),
    stop: vi.fn(() => {
      const c = current;
      current = null;
      c?.reject(new VoiceError('arrete'));
    }),
  } satisfies Narrator;
  return {
    narrator,
    calls,
    pauses,
    /** Termine la phrase (ou la pause) en cours. */
    async finish() {
      take().resolve();
      await flush();
    },
    /** Fait échouer la phrase en cours. */
    async failNext(kind: VoiceErrorKind) {
      take().reject(new VoiceError(kind));
      await flush();
    },
    /** Fait échouer la phrase en cours sur une erreur quelconque (un bogue). */
    async failWith(e: unknown) {
      take().reject(e);
      await flush();
    },
  };
}
type Fake = ReturnType<typeof fakeNarrator>;

/** Harnais : applique `onapply` et refait le rendu, comme le fera Play. */
function setup(s0: LgState, opening: (f: Fake) => Promise<void> | null = () => Promise.resolve()) {
  const fake = fakeNarrator();
  const applied = vi.fn();
  const onpause = vi.fn();
  let s = s0;
  const view = render(Night, {
    s,
    narrator: fake.narrator,
    opening: opening(fake),
    onpause,
    onapply: (f: (x: LgState) => LgState) => {
      applied(f);
      s = f(s);
      view.rerender({ s });
    },
  });
  return { ...fake, ...view, applied, onpause, state: () => s };
}

const button = (name: string) => screen.getByRole('button', { name });
/** Tap après le temps mort, puis laisse la boucle avancer. */
async function tap(name: string) {
  vi.advanceTimersByTime(1000);
  await fireEvent.click(button(name));
  await flush();
}
/** Écran noir : aucun nom ni rôle, seul le bouton pause reste. */
function expectBlack() {
  const text = document.body.textContent ?? '';
  for (const n of [...NAMES, ...ROLE_NAMES]) expect(text).not.toContain(n);
  expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label') ?? b.textContent)).toEqual(['Pause']);
}

test('pendant la phrase de réveil, l’écran est noir : aucun nom', async () => {
  const t = setup(nightState(['voyante', 'loups']));
  await flush();
  expect(t.calls).toEqual(['voyante-reveil']);
  expectBlack();
});

test('la Voyante choisit, voit le rôle, puis écran noir avant « rendors-toi »', async () => {
  const t = setup(nightState(['voyante', 'loups']));
  await flush();
  await t.finish();
  for (const n of ['Hugo', 'Tom', 'Zoé', 'Léa', 'Max']) expect(button(n)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Inès' })).toBeNull();
  await tap('Tom');
  expect(screen.getByText('Tom ?')).toBeInTheDocument();
  await tap('Valider');
  expect(t.state().night.seen).toBe('t');
  expect(screen.getByText('Tom est')).toBeInTheDocument();
  expect(screen.getByText('Loup-garou')).toBeInTheDocument();
  vi.advanceTimersByTime(1000);
  await fireEvent.click(button("J'ai vu"));
  expect(screen.queryByText('Loup-garou')).toBeNull();
  expectBlack();
  await flush();
  expect(t.calls).toEqual(['voyante-reveil', 'voyante-dort']);
  expect(t.state().night.index).toBe(1);
  expectBlack();
  await t.finish();
  expect(t.pauses).toEqual([GAP_MS]);
  expectBlack();
  await t.finish();
  expect(t.calls.at(-1)).toBe('loups-reveil-1');
});

test('un double tap sur « Valider » ne traverse pas vers « J’ai vu »', async () => {
  const t = setup(nightState(['voyante', 'loups']));
  await flush();
  await t.finish();
  await tap('Tom');
  await tap('Valider');
  await fireEvent.click(button("J'ai vu"));
  await flush();
  expect(screen.getByText('Loup-garou')).toBeInTheDocument();
  expect(t.state().night.index).toBe(0);
  expect(t.calls).toEqual(['voyante-reveil']);
});

test('les loups ne voient pas les loups dans la liste', async () => {
  const t = setup(nightState(['voyante', 'loups'], { index: 1 }));
  await flush();
  expect(t.calls).toEqual(['loups-reveil-1']);
  await t.finish();
  for (const n of ['Hugo', 'Inès', 'Léa', 'Max']) expect(button(n)).toBeInTheDocument();
  for (const n of ['Tom', 'Zoé']) expect(screen.queryByRole('button', { name: n })).toBeNull();
  await tap('Léa');
  await tap('Valider');
  expectBlack();
  expect(t.state().night).toMatchObject({ victim: 'l', index: 2 });
  expect(t.calls).toEqual(['loups-reveil-1', 'loups-dort']);
});

test('Cupidon : deux amoureux, « va toucher les épaules », puis C’est fait', async () => {
  const t = setup(nightState(['cupidon', 'amoureux', 'loups']));
  await flush();
  expect(t.calls).toEqual(['cupidon-reveil']);
  await t.finish();
  for (const n of NAMES) expect(button(n)).toBeInTheDocument();
  await tap('Tom');
  await tap('Léa');
  expect(screen.getByText('Tom et Léa ?')).toBeInTheDocument();
  await tap('Valider');
  expect(t.state().lovers).toEqual(['t', 'l']);
  expect(t.state().night.index).toBe(0);
  expect(t.calls).toEqual(['cupidon-reveil', 'cupidon-epaules']);
  expectBlack();
  await t.finish();
  expect(button("C'est fait")).toBeInTheDocument();
  // seul Cupidon est réveillé : il revoit les deux noms, et aucun autre
  expect(screen.getByText("Touche l'épaule de Tom et Léa, puis reviens.")).toBeInTheDocument();
  for (const n of ['Hugo', 'Inès', 'Zoé', 'Max']) expect(document.body.textContent).not.toContain(n);
  await fireEvent.click(button("C'est fait"));
  expect(t.state().night.index).toBe(0);
  await tap("C'est fait");
  expectBlack();
  expect(t.state().night.index).toBe(1);
  expect(t.calls).toEqual(['cupidon-reveil', 'cupidon-epaules', 'cupidon-dort']);
});

test('amoureux : pause de 8 s sans rien à l’écran, puis étape suivante', async () => {
  const t = setup(nightState(['cupidon', 'amoureux', 'voyante'], { index: 1 }, { lovers: ['t', 'l'] }));
  await flush();
  expect(t.calls).toEqual(['amoureux-reveil']);
  await t.finish();
  expect(t.narrator.pause).toHaveBeenCalledWith(LOVERS_MS);
  expect(t.applied).not.toHaveBeenCalled();
  expectBlack();
  await t.finish();
  expect(t.state().night.index).toBe(2);
  expect(t.calls).toEqual(['amoureux-reveil', 'amoureux-dort']);
  expectBlack();
  await t.finish();
  expect(t.pauses).toEqual([LOVERS_MS, GAP_MS]);
  await t.finish();
  expect(t.calls.at(-1)).toBe('voyante-reveil');
});

test('Sorcière : la victime des loups, rien d’enregistré avant la fin, puis écran noir', async () => {
  const t = setup(nightState(['loups', 'sorciere'], { index: 1, victim: 'l' }));
  await flush();
  expect(t.calls).toEqual(['sorciere-reveil']);
  expectBlack();
  await t.finish();
  expect(screen.getByText('Sauver Léa ?')).toBeInTheDocument();
  await tap('Sauver');
  expect(t.applied).not.toHaveBeenCalled();
  expect(screen.queryByRole('button', { name: 'Max' })).toBeNull(); // la Sorcière ne s'empoisonne pas
  await tap('Personne');
  expectBlack();
  expect(t.state().potions).toEqual({ life: false, death: true });
  expect(t.state().night).toMatchObject({ saved: true, poisoned: null, index: 2 });
  expect(t.calls).toEqual(['sorciere-reveil', 'sorciere-dort']);
});

test('fin de nuit : « le jour se lève » puis aube', async () => {
  const s = nightState(['loups'], { index: 1, victim: 'l' });
  expect(s.night.index).toBe(s.night.steps.length);
  const t = setup(s);
  await flush();
  expect(t.calls).toEqual(['jour']);
  expect(t.state().phase).toBe('night');
  await t.finish();
  expect(t.state().phase).toBe('dawn');
  expect(t.state().dawn).toEqual(['l']);
  expect(t.applied).toHaveBeenCalledOnce();
});

test('reprise : porte « Reprendre la nuit », aucune info, « nuit-reprend » lancée pendant le tap', async () => {
  const t = setup(nightState(['voyante', 'loups']), () => null);
  expect(screen.getByText('La nuit reprend. Fermez tous les yeux.')).toBeInTheDocument();
  for (const n of [...NAMES, ...ROLE_NAMES]) expect(document.body.textContent).not.toContain(n);
  expect(t.calls).toEqual([]);
  vi.advanceTimersByTime(1000);
  const clicked = fireEvent.click(button('Reprendre la nuit'));
  expect(t.calls).toEqual(['nuit-reprend']);
  await clicked;
  await flush();
  expectBlack();
  expect(t.calls).toEqual(['nuit-reprend']);
  await t.finish();
  expect(t.calls).toEqual(['nuit-reprend', 'voyante-reveil']);
  expectBlack();
});

test('reprise : un tap juste à l’ouverture de la porte est ignoré', async () => {
  const t = setup(nightState(['voyante', 'loups']), () => null);
  await fireEvent.click(button('Reprendre la nuit'));
  expect(t.calls).toEqual([]);
});

test('reprise après le choix de la Voyante : la vision ne revient qu’après « voyante-reveil »', async () => {
  const t = setup(nightState(['voyante', 'loups'], { seen: 't' }), () => null);
  for (const n of [...NAMES, ...ROLE_NAMES]) expect(document.body.textContent).not.toContain(n);
  await tap('Reprendre la nuit');
  expectBlack();
  await t.finish();
  expect(t.calls).toEqual(['nuit-reprend', 'voyante-reveil']);
  expectBlack();
  await t.finish();
  expect(screen.getByText('Tom est')).toBeInTheDocument();
  expect(screen.getByText('Loup-garou')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Léa' })).toBeNull();
  await tap("J'ai vu");
  expectBlack();
  expect(t.state().night).toMatchObject({ seen: 't', index: 1 });
  expect(t.calls.at(-1)).toBe('voyante-dort');
});

test('reprise de Cupidon, amoureux déjà choisis : pas de nouveau choix, épaules puis C’est fait', async () => {
  const t = setup(nightState(['cupidon', 'amoureux'], {}, { lovers: ['t', 'l'] }), () => null);
  await tap('Reprendre la nuit');
  await t.finish();
  expect(t.calls).toEqual(['nuit-reprend', 'cupidon-reveil']);
  await t.finish();
  expect(t.calls).toEqual(['nuit-reprend', 'cupidon-reveil', 'cupidon-epaules']);
  expectBlack();
  await t.finish();
  // Cupidon a pu oublier son choix : les noms reviennent avec la consigne
  expect(screen.getByText("Touche l'épaule de Tom et Léa, puis reviens.")).toBeInTheDocument();
  await tap("C'est fait");
  expect(t.state().lovers).toEqual(['t', 'l']);
  expect(t.state().night.index).toBe(1);
  expect(t.calls.at(-1)).toBe('cupidon-dort');
});

test('son bloqué : « Le son ne marche pas » puis Réessayer relance', async () => {
  const t = setup(nightState(['voyante', 'loups']));
  await flush();
  await t.failNext('bloque');
  expect(screen.getByText('Le son ne marche pas')).toBeInTheDocument();
  for (const n of NAMES) expect(document.body.textContent).not.toContain(n);
  vi.advanceTimersByTime(1000);
  const clicked = fireEvent.click(button('Réessayer'));
  expect(t.calls).toEqual(['voyante-reveil', 'nuit-reprend']);
  await clicked;
  await flush();
  expectBlack();
  await t.finish();
  expect(t.calls).toEqual(['voyante-reveil', 'nuit-reprend', 'voyante-reveil']);
});

test('phrase qui ne finit pas pendant « rendors-toi » : Réessayer reprend à l’étape suivante', async () => {
  const t = setup(nightState(['voyante', 'loups']));
  await flush();
  await t.finish();
  await tap('Tom');
  await tap('Valider');
  await tap("J'ai vu");
  expect(t.calls.at(-1)).toBe('voyante-dort');
  await t.failNext('introuvable');
  expect(screen.getByText('Le son ne marche pas')).toBeInTheDocument();
  await tap('Réessayer');
  expect(t.calls.at(-1)).toBe('nuit-reprend');
  await t.finish();
  expect(t.calls.at(-1)).toBe('loups-reveil-1');
  expect(t.state().night).toMatchObject({ seen: 't', index: 1 });
});

test('échec de « le jour se lève » : Réessayer le redit puis passe à l’aube', async () => {
  const t = setup(nightState(['loups'], { index: 1, victim: 'l' }));
  await flush();
  await t.failNext('introuvable');
  expect(t.applied).not.toHaveBeenCalled();
  await tap('Réessayer');
  await t.finish();
  expect(t.calls).toEqual(['jour', 'nuit-reprend', 'jour']);
  await t.finish();
  expect(t.state().phase).toBe('dawn');
});

test('« la nuit tombe » qui échoue : même écran, Réessayer relance la nuit', async () => {
  const t = setup(nightState(['voyante', 'loups']), (f) => f.narrator.say('nuit-tombe'));
  await flush();
  await t.failNext('bloque');
  expect(screen.getByText('Le son ne marche pas')).toBeInTheDocument();
  await tap('Réessayer');
  await t.finish();
  expect(t.calls).toEqual(['nuit-tombe', 'nuit-reprend', 'voyante-reveil']);
});

test('un double tap sur « Réessayer » ne relance qu’une fois', async () => {
  const t = setup(nightState(['voyante', 'loups']));
  await flush();
  await t.failNext('bloque');
  vi.advanceTimersByTime(1000);
  const again = button('Réessayer');
  // deux taps avant que l'écran ne soit redessiné
  again.click();
  again.click();
  await flush();
  expect(t.calls).toEqual(['voyante-reveil', 'nuit-reprend']);
});

test('erreur inattendue : notée dans la console, « Le son ne marche pas », et Réessayer rejoue l’étape', async () => {
  const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const t = setup(nightState(['voyante', 'loups']));
    await flush();
    const bug = new Error('bogue');
    await t.failWith(bug);
    expect(logged).toHaveBeenCalledWith(bug);
    expect(screen.getByText('Le son ne marche pas')).toBeInTheDocument();
    for (const n of NAMES) expect(document.body.textContent).not.toContain(n);
    // une erreur levée tout de suite par le narrateur mène au même écran
    const thrown = new TypeError('levée');
    t.narrator.say.mockImplementationOnce(() => {
      throw thrown;
    });
    await tap('Réessayer');
    expect(logged).toHaveBeenCalledWith(thrown);
    expect(screen.getByText('Le son ne marche pas')).toBeInTheDocument();
    await tap('Réessayer');
    await t.finish(); // nuit-reprend
    expect(t.calls.at(-1)).toBe('voyante-reveil');
    expectBlack();
  } finally {
    logged.mockRestore();
  }
});

test('voix arrêtée (pause) : rien ne s’affiche', async () => {
  const t = setup(nightState(['voyante', 'loups']));
  await flush();
  await t.failNext('arrete');
  expect(screen.queryByText('Le son ne marche pas')).toBeNull();
  expectBlack();
  expect(t.calls).toEqual(['voyante-reveil']);
});

test('démontage pendant une phrase : la voix est coupée et la boucle s’arrête', async () => {
  const t = setup(nightState(['voyante', 'loups']));
  await flush();
  await t.finish();
  await tap('Tom');
  await tap('Valider');
  await tap("J'ai vu");
  expect(t.calls).toEqual(['voyante-reveil', 'voyante-dort']);
  expect(t.applied).toHaveBeenCalledTimes(2);
  t.unmount();
  expect(t.narrator.stop).toHaveBeenCalledOnce();
  await flush();
  expect(t.calls).toEqual(['voyante-reveil', 'voyante-dort']);
  expect(t.narrator.pause).not.toHaveBeenCalled();
  expect(t.applied).toHaveBeenCalledTimes(2);
});

test('« le jour se lève » finie au moment du démontage : la nuit n’est pas terminée après coup', async () => {
  const t = setup(nightState(['loups'], { index: 1, victim: 'l' }));
  await flush();
  const ended = t.finish(); // la fin de phrase est déjà partie…
  t.unmount(); // …quand la nuit est démontée
  await ended;
  expect(t.applied).not.toHaveBeenCalled();
  expect(t.calls).toEqual(['jour']);
});

test('silence fini au moment du démontage : l’appel suivant n’est pas lancé', async () => {
  const t = setup(nightState(['voyante', 'loups'], { index: 1 }));
  await flush();
  await t.finish();
  await tap('Léa');
  await tap('Valider');
  await t.finish(); // loups-dort
  expect(t.pauses).toEqual([GAP_MS]);
  const ended = t.finish();
  t.unmount();
  await ended;
  expect(t.calls).toEqual(['loups-reveil-1', 'loups-dort']);
});

test('démontage pendant « la nuit tombe » : rien n’est dit ensuite', async () => {
  const t = setup(nightState(['voyante', 'loups']), (f) => f.narrator.say('nuit-tombe'));
  t.unmount();
  await flush();
  expect(t.calls).toEqual(['nuit-tombe']);
  expect(t.applied).not.toHaveBeenCalled();
});

test('le bouton pause reste accessible', async () => {
  const t = setup(nightState(['voyante', 'loups']));
  await flush();
  await fireEvent.click(button('Pause'));
  expect(t.onpause).toHaveBeenCalledOnce();
});

test('aucun bouton jaune ni aplat vif la nuit', async () => {
  const t = setup(nightState(['cupidon', 'amoureux', 'voyante', 'loups', 'sorciere']), () => null);
  const noPop = () => expectNoVividFill(t.container);
  noPop(); // porte
  await tap('Reprendre la nuit');
  noPop(); // noir
  await t.failNext('bloque');
  noPop(); // son bloqué
  await tap('Réessayer');
  await t.finish(); // nuit-reprend
  await t.finish(); // cupidon-reveil
  noPop(); // choix des amoureux
  await tap('Tom');
  await tap('Léa');
  noPop(); // confirmation
  await tap('Valider');
  await t.finish(); // cupidon-epaules
  noPop(); // C'est fait
  await tap("C'est fait");
  await t.finish(); // cupidon-dort
  await t.finish(); // pause
  await t.finish(); // amoureux-reveil
  await t.finish(); // 8 s
  await t.finish(); // amoureux-dort
  await t.finish(); // pause
  await t.finish(); // voyante-reveil
  await tap('Max');
  await tap('Valider');
  expect(screen.getByText('Sorcière')).toBeInTheDocument();
  noPop(); // vision
  await tap("J'ai vu");
  await t.finish(); // voyante-dort
  await t.finish(); // pause
  await t.finish(); // loups-reveil-1
  noPop(); // choix des loups
  await tap('Hugo');
  await tap('Valider');
  await t.finish(); // loups-dort
  await t.finish(); // pause
  await t.finish(); // sorciere-reveil
  expect(screen.getByText('Sauver Hugo ?')).toBeInTheDocument();
  noPop(); // Sorcière
  await tap('Non');
  noPop(); // poison
  await tap('Inès');
  await tap('Valider');
  await t.finish(); // sorciere-dort
  await t.finish(); // pause
  expect(t.calls.at(-1)).toBe('jour');
  await t.finish();
  expect(t.state().phase).toBe('dawn');
  expect(t.state().dawn).toEqual(['c', 'v']);
});

test('aucun clic ni vibration de toute la nuit : on n’entend que la voix', async () => {
  const t = setup(nightState(['cupidon', 'amoureux', 'voyante', 'loups', 'sorciere']), () => null);
  await tap('Reprendre la nuit'); // porte
  await t.failNext('bloque');
  await tap('Réessayer'); // son bloqué
  await t.finish(); // nuit-reprend
  await t.finish(); // cupidon-reveil
  await tap('Tom');
  await tap('Léa');
  await tap('Changer');
  await tap('Tom');
  await tap('Léa');
  await tap('Valider');
  await t.finish(); // cupidon-epaules
  await tap("C'est fait");
  await t.finish(); // cupidon-dort
  await t.finish(); // pause
  await t.finish(); // amoureux-reveil
  await t.finish(); // 8 s
  await t.finish(); // amoureux-dort
  await t.finish(); // pause
  await t.finish(); // voyante-reveil
  await tap('Max');
  await tap('Valider');
  await tap("J'ai vu");
  await t.finish(); // voyante-dort
  await t.finish(); // pause
  await t.finish(); // loups-reveil-1
  await tap('Hugo');
  await tap('Valider');
  await t.finish(); // loups-dort
  await t.finish(); // pause
  await t.finish(); // sorciere-reveil
  await tap('Sauver');
  await tap('Personne');
  expect(t.state().night).toMatchObject({ saved: true, poisoned: null, index: 5 });
  await tap('Pause');
  expect(t.onpause).toHaveBeenCalledOnce();
  expect(fb.tap).not.toHaveBeenCalled();
});

/** Hugo Salvateur, Inès Chien-loup, Tom loup, Zoé Loup blanc, Léa Corbeau, Max villageois. */
const NEW_ROLES: LgState['roles'] = {
  c: 'salvateur',
  v: 'chienloup',
  t: 'loup',
  z: 'loupblanc',
  l: 'corbeau',
  m: 'villageois',
};
const newRoles = (step: NightStep, night: Partial<NightState> = {}, extra: Partial<LgState> = {}) =>
  nightState([step, 'sorciere'], night, { roles: NEW_ROLES, ...extra });
/** Ouvre la nuit sur une étape et finit sa phrase de réveil. */
async function wake(s: LgState) {
  const t = setup(s);
  await flush();
  expectBlack();
  await t.finish();
  return t;
}

test('Salvateur : le joueur protégé la veille n’est pas proposé, puis écran noir', async () => {
  const t = await wake(newRoles('salvateur', { lastProtected: 'm' }));
  expect(screen.getByText('Qui veux-tu protéger ?')).toBeInTheDocument();
  expect(button('Hugo')).toBeInTheDocument(); // lui-même
  expect(screen.queryByRole('button', { name: 'Max' })).toBeNull();
  await tap('Léa');
  await tap('Valider');
  expectBlack();
  expect(t.state().night).toMatchObject({ protected: 'l', index: 1 });
  expect(t.calls).toEqual(['salvateur-reveil', 'salvateur-dort']);
});

test('Chien-loup : il choisit son camp, avec confirmation, sans aucun nom à l’écran', async () => {
  const t = await wake(newRoles('chienloup'));
  expect(screen.getByText('Quel camp choisis-tu ?')).toBeInTheDocument();
  for (const n of NAMES) expect(document.body.textContent).not.toContain(n);
  await tap('Les loups');
  expect(screen.getByText('Les loups ?')).toBeInTheDocument();
  expect(t.state().dogWolf).toBeNull();
  await tap('Valider');
  expectBlack();
  expect(t.state()).toMatchObject({ dogWolf: 'loups', night: { index: 1 } });
  expect(t.calls).toEqual(['chienloup-reveil', 'chienloup-dort']);
});

test('Loup blanc : seuls les autres loups sont proposés', async () => {
  const t = await wake(newRoles('loupblanc', { number: 2 }, { dogWolf: 'loups' }));
  expect(screen.getByText('Dévorer un loup ?')).toBeInTheDocument();
  for (const n of ['Tom', 'Inès']) expect(button(n)).toBeInTheDocument();
  for (const n of ['Zoé', 'Hugo', 'Léa', 'Max']) expect(screen.queryByRole('button', { name: n })).toBeNull();
  await tap('Tom');
  await tap('Valider');
  expectBlack();
  expect(t.state().night).toMatchObject({ whiteVictim: 't', index: 1 });
});

test('Loup blanc : « Personne »', async () => {
  const t = await wake(newRoles('loupblanc', { number: 2 }));
  await tap('Personne');
  expectBlack();
  expect(t.state().night).toMatchObject({ whiteVictim: null, index: 1 });
});

test('Loup blanc, dernier loup : rien à choisir, mais il est quand même appelé', async () => {
  const t = await wake(newRoles('loupblanc', { number: 2 }, { dead: [{ id: 't', cause: 'vote' }] }));
  expect(screen.getByText("Il n'y a plus d'autre loup")).toBeInTheDocument();
  await tap('OK');
  expectBlack();
  expect(t.state().night).toMatchObject({ whiteVictim: null, index: 1 });
  expect(t.calls).toEqual(['loupblanc-reveil', 'loupblanc-dort']);
});

test('Corbeau : il accuse un joueur, ou personne', async () => {
  const t = await wake(newRoles('corbeau'));
  expect(screen.getByText('Qui accuses-tu ?')).toBeInTheDocument();
  expect(button('Personne')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Léa' })).toBeNull();
  await tap('Max');
  await tap('Valider');
  expectBlack();
  expect(t.state().night).toMatchObject({ raven: 'm', index: 1 });
});

test('les loups sans personne à dévorer : OK, puis la nuit continue', async () => {
  const dead = ['c', 'v', 'l', 'm'].map((id) => ({ id, cause: 'vote' as const }));
  const t = await wake(newRoles('loups', { number: 3 }, { dead }));
  expect(screen.getByText("Il n'y a plus personne à dévorer")).toBeInTheDocument();
  await tap('OK');
  expectBlack();
  expect(t.state().night).toMatchObject({ victim: null, index: 1 });
});

test('nouveaux rôles : aucun aplat vif, aucun clic ni vibration', async () => {
  const t = setup(nightState(['chienloup', 'salvateur', 'loups', 'loupblanc', 'corbeau'], { number: 2 }, { roles: NEW_ROLES }));
  const noPop = () => expectNoVividFill(t.container);
  await flush();
  for (const [first, ...rest] of [
    ['Les loups', 'Valider'],
    ['Max', 'Valider'],
    ['Hugo', 'Valider'],
    ['Personne'],
    ['Max', 'Valider'],
  ]) {
    await t.finish(); // réveil
    noPop();
    await tap(first);
    noPop();
    for (const name of rest) await tap(name);
    await t.finish(); // sommeil
    await t.finish(); // pause
  }
  expect(t.calls.at(-1)).toBe('jour');
  expect(fb.tap).not.toHaveBeenCalled();
});
