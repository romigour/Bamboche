import { expect, test } from 'vitest';
import type { NightStep } from '../logic/state';
import { sleepPhrase, victoryPhrase, wakePhrase } from './cues';

test('phrases des étapes', () => {
  expect(wakePhrase('loups', 1)).toBe('loups-reveil-1');
  expect(wakePhrase('loups', 2)).toBe('loups-reveil');
  expect(sleepPhrase('amoureux')).toBe('amoureux-dort');
  expect(victoryPhrase('amoureux')).toBe('victoire-amoureux');
});

test('chaque étape a sa phrase de réveil et de sommeil', () => {
  const steps: NightStep[] = ['cupidon', 'amoureux', 'voyante', 'loups', 'sorciere'];
  expect(steps.map((st) => wakePhrase(st, 2))).toEqual([
    'cupidon-reveil',
    'amoureux-reveil',
    'voyante-reveil',
    'loups-reveil',
    'sorciere-reveil',
  ]);
  expect(steps.map(sleepPhrase)).toEqual(['cupidon-dort', 'amoureux-dort', 'voyante-dort', 'loups-dort', 'sorciere-dort']);
  expect(wakePhrase('voyante', 1)).toBe('voyante-reveil');
  expect(victoryPhrase('village')).toBe('victoire-village');
  expect(victoryPhrase('loups')).toBe('victoire-loups');
  expect(victoryPhrase('personne')).toBe('victoire-personne');
});
