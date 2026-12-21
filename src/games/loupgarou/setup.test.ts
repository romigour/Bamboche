import { beforeEach, expect, test, vi } from 'vitest';
import { remove, save } from '../../lib/storage';

const ALL = ['voyante', 'sorciere', 'chasseur', 'cupidon', 'petitefille'];

/** Réimporte le module pour qu'il relise le stockage. */
async function reload() {
  vi.resetModules();
  const m = await import('./setup');
  let value: string[] = [];
  m.lgSpecials.subscribe((v) => (value = v))();
  return { store: m.lgSpecials, value };
}

beforeEach(() => remove('loupgarou:roles'));

test('rôles mémorisés : défaut, filtrage', async () => {
  expect((await reload()).value).toEqual(ALL);
  save('loupgarou:roles', ['voyante', 'inconnu']);
  expect((await reload()).value).toEqual(['voyante']);
  save('loupgarou:roles', 'voyante');
  expect((await reload()).value).toEqual(ALL);
  save('loupgarou:roles', []);
  expect((await reload()).value).toEqual([]);
});

test('rôles mémorisés : persistance', async () => {
  const { store } = await reload();
  store.set(['sorciere']);
  expect(localStorage.getItem('bamboche:v1:loupgarou:roles')).toBe('["sorciere"]');
  expect((await reload()).value).toEqual(['sorciere']);
});
