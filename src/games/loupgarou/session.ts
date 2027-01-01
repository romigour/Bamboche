import { writable } from 'svelte/store';
import { setActiveGame } from '../../lib/activeGame';
import { navigate } from '../../lib/router';
import { load, remove, save } from '../../lib/storage';
import { ROLE_INFO } from './logic/roles';
import { alive, EMPTY_NIGHT, type LgState, type NightStep, type Phase } from './logic/state';

const KEY = 'loupgarou:game';

/** Partie de Loup-Garou en cours, enregistrée à chaque changement. */
export const lgGame = writable<LgState | null>(null);
lgGame.subscribe((s) => {
  if (s) save(KEY, s);
});

export function startLoupGarou(s: LgState): void {
  lgGame.set(s);
  setActiveGame('loupgarou');
  navigate('/loupgarou/partie');
}

const PHASES: Phase[] = ['deal', 'ready', 'night', 'dawn', 'event', 'election', 'debate', 'vote', 'reveal', 'end'];

const STEPS: NightStep[] = [
  'cupidon', 'amoureux', 'chienloup', 'voyante', 'salvateur', 'loups', 'loupblanc', 'sorciere', 'corbeau',
];

/** Ce qu'une partie commencée avant le Maire et les nouveaux rôles n'a pas. */
const ADDED = { dogWolf: null, elderHit: false, powersLost: false, idiotSpared: false, mayor: null } satisfies Partial<LgState>;

const isRole = (r: unknown) => typeof r === 'string' && Object.hasOwn(ROLE_INFO, r);

export function loadSavedLoupGarou(): LgState | null {
  const s = load<Partial<LgState> | null>(KEY, null);
  if (!s || s.version !== 1 || !PHASES.includes(s.phase as Phase)) return null;

  const { players, roles, composition, night, potions, lovers } = s;
  if (!Array.isArray(players) || !roles || typeof roles !== 'object') return null;
  for (const p of players) {
    if (!p || typeof p.id !== 'string' || typeof p.name !== 'string' || !isRole(roles[p.id])) return null;
  }
  if (!Object.values(roles).every(isRole)) return null;

  if (!composition || typeof composition.wolves !== 'number' || !Array.isArray(composition.specials)) return null;
  if (!night || typeof night.number !== 'number' || !Number.isInteger(night.index)) return null;
  if (!Array.isArray(night.steps) || !night.steps.every((step) => STEPS.includes(step))) return null;
  if (!potions || typeof potions.life !== 'boolean' || typeof potions.death !== 'boolean') return null;
  if (!Array.isArray(s.events) || !Array.isArray(s.dead)) return null;
  const isPlayer = (id: unknown) => players.some((p) => p.id === id);
  if (lovers !== null && !(Array.isArray(lovers) && lovers.length === 2 && lovers.every(isPlayer))) return null;

  const { dealIndex, mayor = null, dogWolf = null } = s;
  if (mayor !== null && !isPlayer(mayor)) return null;
  if (dogWolf !== null && dogWolf !== 'village' && dogWolf !== 'loups') return null;
  if (s.phase === 'deal' && !(Number.isInteger(dealIndex) && dealIndex! >= 0 && dealIndex! < players.length)) return null;
  if (s.phase === 'night' && (night.index < 0 || night.index > night.steps.length)) return null;
  return { ...ADDED, ...(s as LgState), night: { ...EMPTY_NIGHT, ...night } };
}

export function abandonLoupGarou(): void {
  lgGame.set(null);
  remove(KEY);
  setActiveGame(null);
}

/** Lignes du bandeau de reprise. */
export function resumeLines(s: LgState): string[] {
  const head = 'Loup-Garou';
  if (s.phase === 'end') return [`${head} · Partie terminée`];
  const count = s.phase === 'deal' ? s.players.length : alive(s).length;
  const who = `${count} ${count > 1 ? 'joueurs' : 'joueur'}`;
  if (s.phase === 'deal') return [`${head} · Distribution des rôles`, who];
  const living = `${who} en vie`;
  if (s.phase === 'night') return [`${head} · Nuit ${s.night.number}`, living];
  if (s.phase === 'ready' && s.night.number === 0) return [`${head} · Avant la première nuit`, living];
  return [`${head} · Jour ${s.night.number}`, living];
}
