// Phrases et durées de la nuit menée à voix haute.
import type { NightStep, Winner } from '../logic/state';
import type { PhraseId } from './phrases';

/** Les amoureux se regardent pendant ce temps, sans geste sur le téléphone. */
export const LOVERS_MS = 8000;
/** Silence entre « rendors-toi » et l'appel suivant. */
export const GAP_MS = 2500;

const WAKE: Record<NightStep, PhraseId> = {
  cupidon: 'cupidon-reveil',
  amoureux: 'amoureux-reveil',
  voyante: 'voyante-reveil',
  loups: 'loups-reveil',
  sorciere: 'sorciere-reveil',
  chienloup: 'chienloup-reveil',
  salvateur: 'salvateur-reveil',
  loupblanc: 'loupblanc-reveil',
  corbeau: 'corbeau-reveil',
};

const SLEEP: Record<NightStep, PhraseId> = {
  cupidon: 'cupidon-dort',
  amoureux: 'amoureux-dort',
  voyante: 'voyante-dort',
  loups: 'loups-dort',
  sorciere: 'sorciere-dort',
  chienloup: 'chienloup-dort',
  salvateur: 'salvateur-dort',
  loupblanc: 'loupblanc-dort',
  corbeau: 'corbeau-dort',
};

const VICTORY: Record<Winner, PhraseId> = {
  village: 'victoire-village',
  loups: 'victoire-loups',
  loupblanc: 'victoire-loupblanc',
  amoureux: 'victoire-amoureux',
  personne: 'victoire-personne',
};

/** La première nuit, les loups se reconnaissent. */
export function wakePhrase(step: NightStep, nightNumber: number): PhraseId {
  return step === 'loups' && nightNumber === 1 ? 'loups-reveil-1' : WAKE[step];
}

export function sleepPhrase(step: NightStep): PhraseId {
  return SLEEP[step];
}

export function victoryPhrase(w: Winner): PhraseId {
  return VICTORY[w];
}
