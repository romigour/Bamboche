import { fireEvent, render, screen } from '@testing-library/svelte';
import { get } from 'svelte/store';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { navigate, route } from '../../lib/router';
import { load } from '../../lib/storage';
import { startNight } from './logic/flow';
import { ROLE_INFO } from './logic/roles';
import { createGame, type LgState } from './logic/state';
import Play from './Play.svelte';
import { lgGame } from './session';
import { VoiceError } from './voice/narrator';
import { phraseUrl, type PhraseId } from './voice/phrases';
import { resetVoiceForTests } from './voice/preload';

/** Faux narrateur : say et pause se résolvent tout de suite. */
const narrator = vi.hoisted(() => ({
  say: vi.fn((_id: string) => Promise.resolve()),
  pause: vi.fn((_ms: number) => Promise.resolve()),
  stop: vi.fn(),
}));
/** Fonction d'URL que Play donne à son narrateur. */
const narratorUrl = vi.hoisted(() => ({ fn: null as ((id: PhraseId) => string) | null }));
vi.mock('./voice/narrator', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./voice/narrator')>()),
  createNarrator: (_player: unknown, url: (id: PhraseId) => string) => {
    narratorUrl.fn = url;
    return narrator;
  },
}));
const wl = vi.hoisted(() => ({ keepAwake: vi.fn(async () => {}), releaseAwake: vi.fn(async () => {}) }));
vi.mock('../../lib/wakelock', () => wl);

const PLAYERS = [
  { id: 'p1', name: 'Léa' },
  { id: 'p2', name: 'Hugo' },
  { id: 'p3', name: 'Tom' },
  { id: 'p4', name: 'Inès' },
  { id: 'p5', name: 'Max' },
  { id: 'p6', name: 'Zoé' },
];
const NAMES = PLAYERS.map((p) => p.name);

/** Distribution qui commence : Léa Voyante, Hugo loup, Tom Sorcière, Inès Cupidon, Max villageois, Zoé Chasseur. */
const s0: LgState = {
  ...createGame(PLAYERS, { wolves: 1, specials: ['voyante', 'sorciere', 'cupidon', 'chasseur'] }),
  roles: { p1: 'voyante', p2: 'loup', p3: 'sorciere', p4: 'cupidon', p5: 'villageois', p6: 'chasseur' },
};
/** Tout le monde a vu son rôle, avant la première nuit. */
const ready: LgState = { ...s0, phase: 'ready', dealIndex: PLAYERS.length };
/** Jour 1 en cours. */
const day = (extra: Partial<LgState>): LgState => ({ ...ready, night: { ...ready.night, number: 1 }, ...extra });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.clearAllMocks();
  narrator.say.mockImplementation(() => Promise.resolve());
  resetVoiceForTests();
  // pas de réseau : la voix ne se charge pas, sauf dans le test qui la charge
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('hors ligne'))));
  navigate('/loupgarou/partie');
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  lgGame.set(null);
  navigate('/');
});

/** Tap après le temps mort de l'écran. */
async function click(name: string | RegExp) {
  vi.advanceTimersByTime(1000);
  await fireEvent.click(screen.getByRole('button', { name }));
}
/** Laisse la boucle de nuit avancer jusqu'à sa prochaine attente. */
const flush = () => new Promise<void>((r) => setTimeout(r, 0));

function expectNoRole() {
  for (const r of Object.values(ROLE_INFO)) expect(screen.queryByText(r.name)).toBeNull();
  expect(document.body.textContent).not.toContain('Camp');
}

test('distribution : rôle caché jusqu’au tap, puis joueur suivant', async () => {
  lgGame.set(s0);
  render(Play);
  expect(screen.getByText('Passe le téléphone à')).toBeInTheDocument();
  expect(screen.getByText('Léa')).toBeInTheDocument();
  expectNoRole();
  await click("C'est moi, voir mon rôle");
  expect(screen.getByText('Voyante')).toBeInTheDocument();
  expect(screen.getByText(ROLE_INFO.voyante.power)).toBeInTheDocument();
  expect(screen.getByText('Camp : Village')).toBeInTheDocument();
  await click("J'ai retenu");
  expect(get(lgGame)!.dealIndex).toBe(1);
  expect(screen.getByText('Passe le téléphone à')).toBeInTheDocument();
  expect(screen.getByText('Hugo')).toBeInTheDocument();
  expectNoRole();
});

test('après le dernier joueur : on pose le téléphone avant la première nuit', async () => {
  lgGame.set(s0);
  render(Play);
  for (let i = 0; i < PLAYERS.length; i++) {
    await click("C'est moi, voir mon rôle");
    await click("J'ai retenu");
  }
  expect(get(lgGame)!.phase).toBe('ready');
  expect(screen.getByText('Posez le téléphone au milieu')).toBeInTheDocument();
});

test('reprise pendant la distribution : « Passe le téléphone à » le joueur en cours, aucun rôle affiché', () => {
  lgGame.set({ ...s0, dealIndex: 2 });
  render(Play);
  expect(screen.getByText(s0.players[2].name)).toBeInTheDocument();
  for (const r of Object.values(ROLE_INFO)) expect(screen.queryByText(r.name)).toBeNull();
});

test('quitter pendant la distribution abandonne la partie', async () => {
  lgGame.set(s0);
  render(Play);
  await click('Quitter');
  await click('Oui, quitter');
  expect(get(lgGame)).toBeNull();
  expect(load('loupgarou:game', null)).toBeNull();
  expect(get(route).path).toBe('/');
});

test('reprise la nuit : porte « Reprendre la nuit », aucun nom', async () => {
  lgGame.set(startNight(ready));
  lgGame.set(null); // rechargement : la partie est relue dans le stockage
  render(Play);
  expect(get(lgGame)?.phase).toBe('night');
  expect(screen.getByText('La nuit reprend. Fermez tous les yeux.')).toBeInTheDocument();
  const text = document.body.textContent ?? '';
  for (const n of NAMES) expect(text).not.toContain(n);
  expect(narrator.say).not.toHaveBeenCalled();
  await click('Reprendre la nuit');
  expect(narrator.say).toHaveBeenCalledWith('nuit-reprend');
});

test('sans partie sauvegardée : retour à l’accueil', () => {
  render(Play);
  expect(get(route).path).toBe('/');
});

test('l’écran reste allumé pendant la partie', () => {
  lgGame.set(s0);
  const { unmount } = render(Play);
  expect(wl.keepAwake).toHaveBeenCalled();
  unmount();
  expect(wl.releaseAwake).toHaveBeenCalled();
});

test('Tester le son joue la phrase d’essai, et signale un son bloqué', async () => {
  lgGame.set(ready);
  render(Play);
  await click('Tester le son');
  expect(narrator.say).toHaveBeenCalledWith('test');
  await flush();
  expect(screen.queryByRole('alert')).toBeNull();
  narrator.say.mockImplementation(() => Promise.reject(new VoiceError('bloque')));
  await click('Tester le son');
  await flush();
  expect(screen.getByRole('alert')).toHaveTextContent('Le son ne marche pas');
});

test('Lancer la nuit lance « nuit-tombe » dans le tap', async () => {
  const phases: (string | undefined)[] = [];
  narrator.say.mockImplementation(() => {
    phases.push(get(lgGame)?.phase);
    return Promise.resolve();
  });
  lgGame.set(ready);
  render(Play);
  await click('Lancer la nuit');
  expect(narrator.say.mock.calls[0][0]).toBe('nuit-tombe');
  expect(phases[0]).toBe('ready');
  expect(get(lgGame)!.phase).toBe('night');
  await flush();
  // pas de porte : la nuit enchaîne sur le premier appel
  expect(narrator.say).toHaveBeenCalledWith('cupidon-reveil');
  expect(screen.getByText('Choisis les deux amoureux')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Reprendre la nuit' })).toBeNull();
});

test('la voix est préchargée au montage, puis lue par ses URL blob', async () => {
  // faux blob qui garde son chemin ; jsdom n'a pas URL.createObjectURL
  const fetchFn = vi.fn((url: string) =>
    Promise.resolve({ ok: true, blob: () => Promise.resolve({ url } as unknown as Blob) } as Response),
  );
  vi.stubGlobal('fetch', fetchFn);
  const createObjectURL = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    writable: true,
    value: (b: { url: string }) => `blob:${b.url}`,
  });
  try {
    const played: string[] = [];
    narrator.say.mockImplementation((id) => {
      played.push(narratorUrl.fn!(id as PhraseId));
      return Promise.resolve();
    });
    lgGame.set(ready);
    render(Play);
    await flush();
    expect(fetchFn).toHaveBeenCalledWith(phraseUrl('nuit-tombe'));
    await click('Lancer la nuit');
    expect(narrator.say.mock.calls[0][0]).toBe('nuit-tombe');
    expect(played[0]).toBe(`blob:${phraseUrl('nuit-tombe')}`);
  } finally {
    if (createObjectURL) Object.defineProperty(URL, 'createObjectURL', createObjectURL);
    else delete (URL as { createObjectURL?: unknown }).createObjectURL;
  }
});

test('pause la nuit : la voix s’arrête, pas de « Revoir mon rôle » ; Reprendre ramène la porte', async () => {
  lgGame.set(ready);
  render(Play);
  await click('Lancer la nuit');
  await flush();
  expect(screen.getByText('Choisis les deux amoureux')).toBeInTheDocument();
  await click('Pause');
  expect(narrator.stop).toHaveBeenCalled();
  expect(screen.getByRole('dialog', { name: 'Pause' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Revoir mon rôle' })).toBeNull();
  await click(/^Reprendre$/);
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByRole('button', { name: 'Reprendre la nuit' })).toBeInTheDocument();
  expect(screen.queryByText('Choisis les deux amoureux')).toBeNull();
  expect(get(lgGame)!.phase).toBe('night');
  narrator.say.mockClear();
  await click('Reprendre la nuit');
  await flush();
  expect(narrator.say.mock.calls.map(([id]) => id)).toEqual(['nuit-reprend', 'cupidon-reveil']);
  expect(screen.getByText('Choisis les deux amoureux')).toBeInTheDocument();
});

test('le jour : Revoir mon rôle montre le rôle du joueur choisi, sans changer la partie', async () => {
  const debate = day({ phase: 'debate', lovers: ['p1', 'p3'], dead: [{ id: 'p2', cause: 'vote' }] });
  lgGame.set(debate);
  render(Play);
  await click('Pause');
  await click('Revoir mon rôle');
  expect(screen.queryByRole('button', { name: 'Hugo' })).toBeNull(); // mort : pas proposé
  await click('Léa');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(screen.getByText('Passe le téléphone à')).toBeInTheDocument();
  expectNoRole();
  await click("C'est moi, voir mon rôle");
  expect(screen.getByText('Voyante')).toBeInTheDocument();
  expect(screen.getByText(/L'amour te lie à Tom/)).toBeInTheDocument();
  await click("C'est bon");
  expect(screen.getByText('Jour 1')).toBeInTheDocument();
  expect(get(lgGame)).toBe(debate);
});

test('Revoir mon rôle : un mauvais nom se referme sans rien montrer ni quitter la partie', async () => {
  const debate = day({ phase: 'debate' });
  lgGame.set(debate);
  render(Play);
  await click('Pause');
  await click('Revoir mon rôle');
  await click('Tom');
  await click('Quitter');
  expect(screen.getByText('Revenir à la partie ?')).toBeInTheDocument();
  // on revient à la partie, on ne la quitte pas : ni « Oui, quitter » ni bouton rouge
  expect(screen.queryByRole('button', { name: 'Oui, quitter' })).toBeNull();
  expect(screen.getByRole('button', { name: 'Oui, revenir' })).not.toHaveClass('v-ko');
  await click('Oui, revenir');
  expect(screen.getByText('Jour 1')).toBeInTheDocument();
  expect(get(lgGame)).toBe(debate);
  expect(get(route).path).toBe('/loupgarou/partie');
});

test('Quitter la partie depuis la pause : partie abandonnée, retour à l’accueil', async () => {
  lgGame.set(ready);
  render(Play);
  await click('Pause');
  await click('Quitter la partie');
  await click('Oui, quitter');
  expect(narrator.stop).toHaveBeenCalled();
  expect(get(lgGame)).toBeNull();
  expect(load('loupgarou:game', null)).toBeNull();
  expect(get(route).path).toBe('/');
});

test('un jour complet : annonce, débat, vote, révélation, puis la nuit suivante', async () => {
  lgGame.set(day({ phase: 'dawn', dead: [{ id: 'p5', cause: 'loups' }], dawn: ['p5'] }));
  render(Play);
  expect(screen.getByText('Cette nuit, le village a perdu Max')).toBeInTheDocument();
  expect(screen.getByText('Max : Villageois')).toBeInTheDocument();
  await click('Continuer');
  expect(screen.getByText('Jour 1')).toBeInTheDocument();
  await click('Passer au vote');
  await click('Tom');
  await click('Oui');
  expect(screen.getByText('Tom était…')).toBeInTheDocument();
  expect(screen.getByText('Sorcière')).toBeInTheDocument();
  await click('Continuer');
  expect(get(lgGame)!.phase).toBe('ready');
  expect(screen.getByText('La nuit va tomber')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Tester le son' })).toBeNull();
  expect(narrator.say).not.toHaveBeenCalled();
});

test('vote : « Personne aujourd’hui » mène à la nuit suivante', async () => {
  lgGame.set(day({ phase: 'vote' }));
  render(Play);
  await click("Personne aujourd'hui");
  expect(get(lgGame)!.phase).toBe('ready');
  expect(screen.getByText('La nuit va tomber')).toBeInTheDocument();
});

test('le Chasseur éliminé emporte le dernier loup : fin et phrase de victoire', async () => {
  lgGame.set(day({ phase: 'vote' }));
  render(Play);
  await click('Zoé');
  await click('Oui');
  expect(screen.getByText('Chasseur')).toBeInTheDocument();
  await click('Continuer');
  expect(screen.getByText('Zoé était le Chasseur')).toBeInTheDocument();
  await click('Hugo');
  await click('Oui');
  expect(screen.getByText('Le Chasseur emporte Hugo')).toBeInTheDocument();
  expect(screen.getByText('Hugo : Loup-garou')).toBeInTheDocument();
  await click('Continuer');
  expect(screen.getByText('Le village a gagné !')).toBeInTheDocument();
  await flush();
  expect(narrator.say.mock.calls.map(([id]) => id)).toEqual(['victoire-village']);
});

test('la phrase de victoire part dans le tap qui finit la partie (iOS), avant tout await', async () => {
  // Hugo, le seul loup, vient d'être éliminé par le vote
  lgGame.set(day({ phase: 'reveal', eliminated: 'p2', dead: [{ id: 'p2', cause: 'vote' }], after: 'ready' }));
  render(Play);
  vi.advanceTimersByTime(1000);
  const clicked = fireEvent.click(screen.getByRole('button', { name: 'Continuer' }));
  expect(narrator.say.mock.calls.map(([id]) => id)).toEqual(['victoire-village']);
  await clicked;
  expect(screen.getByText('Le village a gagné !')).toBeInTheDocument();
  await flush();
  expect(narrator.say).toHaveBeenCalledOnce();
});

test('fin : Rejouer relance la distribution avec les mêmes joueurs', async () => {
  lgGame.set(day({ phase: 'end', winner: 'village', dead: [{ id: 'p2', cause: 'vote' }] }));
  render(Play);
  expect(screen.getByText('Le village a gagné !')).toBeInTheDocument();
  await flush();
  expect(narrator.say).not.toHaveBeenCalled(); // partie déjà finie à l'ouverture : pas de phrase de victoire
  await click('Rejouer');
  const s = get(lgGame)!;
  expect(s.phase).toBe('deal');
  expect(s.dealIndex).toBe(0);
  expect(s.players).toEqual(s0.players);
  expect(s.composition).toEqual(s0.composition);
  expect(s.dead).toEqual([]);
  expect(s.winner).toBeNull();
  expect(screen.getByText('Passe le téléphone à')).toBeInTheDocument();
  expect(screen.getByText('Léa')).toBeInTheDocument();
  expectNoRole();
});

test('fin : Accueil abandonne la partie', async () => {
  lgGame.set(day({ phase: 'end', winner: 'loups' }));
  render(Play);
  await click('Accueil');
  expect(narrator.stop).toHaveBeenCalled();
  expect(get(lgGame)).toBeNull();
  expect(get(route).path).toBe('/');
});

test('option Maire : élection au premier matin, rappel au débat et au vote, succession', async () => {
  const s = day({ phase: 'dawn', dead: [{ id: 'p5', cause: 'loups' }], dawn: ['p5'] });
  lgGame.set({ ...s, composition: { ...s.composition, mayor: true } });
  render(Play);
  await click('Continuer');
  expect(screen.getByText('Élisez le Maire')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Max' })).toBeNull(); // mort cette nuit
  await click('Pause');
  expect(screen.getByRole('dialog', { name: 'Pause' })).toBeInTheDocument();
  await click(/^Reprendre$/);
  await click('Tom');
  await click('Oui');
  expect(screen.getByText('Jour 1')).toBeInTheDocument();
  expect(screen.getByText(/^Maire : Tom\./)).toBeInTheDocument();
  await click('Passer au vote');
  expect(screen.getByText(/^Maire : Tom\./)).toBeInTheDocument();
  await click('Tom');
  await click('Oui');
  await click('Continuer');
  expect(screen.getByText('Tom était Maire')).toBeInTheDocument();
  await click('Inès');
  await click('Oui');
  expect(get(lgGame)).toMatchObject({ phase: 'ready', mayor: 'p4' });
});

test('Idiot du village : épargné, puis absent du vote suivant', async () => {
  const s = day({ phase: 'vote' });
  lgGame.set({ ...s, roles: { ...s.roles, p5: 'idiot' } });
  render(Play);
  await click('Max');
  await click('Oui');
  expect(screen.getByText("Le village l'épargne : Max reste en vie, mais ne vote plus.")).toBeInTheDocument();
  await click('Continuer');
  expect(get(lgGame)!.phase).toBe('ready');
  lgGame.set({ ...get(lgGame)!, phase: 'vote' });
  await flush();
  expect(screen.queryByRole('button', { name: 'Max' })).toBeNull();
  expect(screen.getByText("Max, l'Idiot du village, ne vote plus.")).toBeInTheDocument();
});

test('Chien-loup : « Revoir mon rôle » rappelle le camp choisi', async () => {
  const s = day({ phase: 'debate', dogWolf: 'loups' });
  lgGame.set({ ...s, roles: { ...s.roles, p5: 'chienloup' } });
  render(Play);
  await click('Pause');
  await click('Revoir mon rôle');
  await click('Max');
  expectNoRole();
  await click("C'est moi, voir mon rôle");
  expect(screen.getByText('Camp : Loups')).toBeInTheDocument();
});

test('le Loup blanc gagne : sa phrase de victoire', async () => {
  const s = day({ phase: 'vote', dead: ['p1', 'p3', 'p4'].map((id) => ({ id, cause: 'vote' as const })) });
  lgGame.set({ ...s, roles: { ...s.roles, p2: 'loupblanc' } });
  render(Play);
  await click('Max');
  await click('Oui');
  await click('Continuer');
  expect(screen.getByText('Le Loup blanc a gagné !')).toBeInTheDocument();
  expect(narrator.say).toHaveBeenCalledWith('victoire-loupblanc');
});
