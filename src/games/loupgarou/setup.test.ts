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

test('un nouveau rôle choisi est gardé, mais aucun n’est actif par défaut', async () => {
  save('loupgarou:roles', ['loupblanc', 'salvateur', 'voyante']);
  expect((await reload()).value).toEqual(['voyante', 'salvateur', 'loupblanc']);
});

test('option Maire : désactivée par défaut, puis mémorisée', async () => {
  remove('loupgarou:maire');
  const read = async () => {
    vi.resetModules();
    const { lgMayor } = await import('./setup');
    let value: boolean | undefined;
    lgMayor.subscribe((v) => (value = v))();
    return { lgMayor, value };
  };
  const first = await read();
  expect(first.value).toBe(false);
  first.lgMayor.set(true);
  expect((await read()).value).toBe(true);
  save('loupgarou:maire', 'oui');
  expect((await read()).value).toBe(false);
  remove('loupgarou:maire');
});

test('rôles mémorisés : persistance', async () => {
  const { store } = await reload();
  store.set(['sorciere']);
  expect(localStorage.getItem('bamboche:v1:loupgarou:roles')).toBe('["sorciere"]');
  expect((await reload()).value).toEqual(['sorciere']);
});
