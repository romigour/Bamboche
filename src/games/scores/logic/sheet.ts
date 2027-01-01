import { rankScores } from '../../../lib/ranking';
import { fmt, type ScoreGameDef, type ScoreGameId } from '../defs';

export interface Participant {
  id: string;
  name: string;
  members: string[]; // solo : [name] ; Belote : « Léa & Tom », ['Léa', 'Tom']
}

/** round 0-based ; round === rounds.length ⇒ manche entamée. */
export interface Cell {
  round: number;
  index: number;
}

export interface Sheet {
  version: 1;
  id: string;
  gameId: ScoreGameId;
  startedAt: number;
  endValue: number;
  participants: Participant[];
  rounds: number[][]; // manches complètes, rounds[r][i]
  pending: (number | null)[]; // manche entamée, une case par participant
  editing: Cell | null; // cellule remplie, touchée pour correction
  turn?: number; // manche entamée : la saisie va à la première case vide à partir d'ici (absent : 0)
}

export function createSheet(
  gameId: ScoreGameId,
  participants: Participant[],
  endValue: number,
  now: number,
  id: string,
): Sheet {
  return {
    version: 1,
    id,
    gameId,
    startedAt: now,
    endValue,
    participants,
    rounds: [],
    pending: participants.map(() => null),
    editing: null,
  };
}

/** Première case vide à partir de `turn`, en remontant en haut de la liste si besoin. */
function naturalCursor(s: Sheet): Cell {
  const after = s.pending.indexOf(null, s.turn ?? 0);
  return { round: s.rounds.length, index: after >= 0 ? after : Math.max(0, s.pending.indexOf(null)) };
}

export function cursor(s: Sheet): Cell {
  return s.editing ?? naturalCursor(s);
}

export function enter(s: Sheet, value: number): Sheet {
  const cell = cursor(s);
  if (cell.round < s.rounds.length) {
    const rounds = s.rounds.map((r, i) => (i === cell.round ? r.map((v, j) => (j === cell.index ? value : v)) : r));
    return { ...s, rounds, editing: null };
  }
  const pending = s.pending.map((v, i) => (i === cell.index ? value : v));
  if (pending.includes(null)) return { ...s, pending, editing: null, turn: s.editing ? s.turn : cell.index + 1 };
  return {
    ...s,
    rounds: [...s.rounds, pending as number[]],
    pending: s.participants.map(() => null),
    editing: null,
    turn: 0,
  };
}

/** Case vide : la saisie continue à partir d'elle. Case remplie : correction, puis retour là où on en était. */
export function select(s: Sheet, cell: Cell): Sheet {
  if (cell.round === s.rounds.length && s.pending[cell.index] === null) {
    return { ...s, editing: null, turn: cell.index };
  }
  return { ...s, editing: { ...cell } };
}

/** Revide la case corrigée, si elle est dans la manche entamée : une manche complète n'a jamais de trou. */
export function clear(s: Sheet): Sheet {
  const cell = s.editing;
  if (!cell || cell.round < s.rounds.length) return s;
  return { ...s, pending: s.pending.map((v, i) => (i === cell.index ? null : v)), editing: null };
}

export function hasPending(s: Sheet): boolean {
  return s.pending.some((v) => v !== null);
}

export function removeLast(s: Sheet): Sheet {
  if (hasPending(s)) return { ...s, pending: s.pending.map(() => null), editing: null, turn: 0 };
  return { ...s, rounds: s.rounds.slice(0, -1), editing: null, turn: 0 };
}

export function totals(s: Pick<Sheet, 'rounds' | 'participants'>): number[] {
  return s.participants.map((_, i) => s.rounds.reduce((sum, r) => sum + (r[i] ?? 0), 0));
}

/** Rangs 1-based dans l'ordre d'origine ; ex æquo = même rang. */
export function ranks(def: ScoreGameDef, tot: number[]): number[] {
  const sign = def.winner === 'bas' ? -1 : 1;
  const ranked = rankScores(tot.map((t, i) => ({ id: String(i), total: sign * t })));
  const out: number[] = tot.map(() => 0);
  for (const r of ranked) out[Number(r.id)] = r.rank;
  return out;
}

export function endReached(
  def: ScoreGameDef,
  s: Pick<Sheet, 'rounds' | 'participants' | 'endValue'>,
): boolean {
  if (s.rounds.length === 0) return false;
  if (def.end.kind === 'manches') return s.rounds.length >= s.endValue;
  return totals(s).some((t) => t >= s.endValue);
}

function joinNames(names: string[]): string {
  return names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} et ${names[names.length - 1]}`;
}

export function endMessage(def: ScoreGameDef, s: Sheet): string {
  if (def.end.kind === 'manches') return `Les ${s.endValue} manches sont jouées !`;
  const tot = totals(s);
  const names = s.participants
    .map((p, i) => ({ name: p.name, total: tot[i] }))
    .filter((e) => e.total >= s.endValue)
    .sort((a, b) => b.total - a.total)
    .map((e) => e.name);
  return `${joinNames(names)} ${names.length > 1 ? 'ont' : 'a'} atteint ${fmt(s.endValue)} !`;
}

export function progressLine(def: ScoreGameDef, s: Sheet): string {
  if (def.end.kind === 'manches') {
    const n = Math.min(s.rounds.length + 1, s.endValue);
    return `Manche ${n} / ${s.endValue}` + (def.roundLabel ? ` · ${def.roundLabel(n)}` : '');
  }
  if (s.rounds.length === 0) return `Fin à ${fmt(s.endValue)} points`;
  const tot = totals(s);
  let best = 0;
  tot.forEach((t, i) => {
    if (t > tot[best]) best = i;
  });
  return `${s.participants[best].name} est à ${fmt(tot[best])} / ${fmt(s.endValue)}`;
}

/** Belote : 162 moins le score de l'autre équipe, quelle que soit celle notée en premier. */
export function suggestion(def: ScoreGameDef, s: Sheet): number | null {
  if (def.complement === undefined) return null;
  const c = cursor(s);
  if (c.round !== s.rounds.length || s.pending[c.index] !== null) return null;
  const other = s.pending[1 - c.index];
  if (other === null || other < 0 || other > def.complement) return null;
  return def.complement - other;
}
