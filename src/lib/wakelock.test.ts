import { afterEach, expect, test, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

test('sans navigator.wakeLock, keepAwake se résout', async () => {
  const { keepAwake, releaseAwake } = await import('./wakelock');
  await expect(keepAwake()).resolves.toBeUndefined();
  await expect(releaseAwake()).resolves.toBeUndefined();
});

test('avec wakeLock, demande puis libère le verrou', async () => {
  const release = vi.fn(async () => {});
  const request = vi.fn(async () => ({ release, addEventListener() {} }));
  vi.stubGlobal('navigator', { ...navigator, wakeLock: { request } });
  const { keepAwake, releaseAwake } = await import('./wakelock');
  await keepAwake();
  expect(request).toHaveBeenCalledWith('screen');
  await releaseAwake();
  expect(release).toHaveBeenCalled();
});

test('une demande refusée ne lève pas', async () => {
  vi.stubGlobal('navigator', { ...navigator, wakeLock: { request: vi.fn(async () => { throw new Error('NotAllowed'); }) } });
  const { keepAwake } = await import('./wakelock');
  await expect(keepAwake()).resolves.toBeUndefined();
});

/** Verrous accordés à la demande, pour jouer sur l'ordre des réponses. */
function deferredLocks() {
  const grants: (() => { release: ReturnType<typeof vi.fn> })[] = [];
  const request = vi.fn(
    () =>
      new Promise((resolve) => {
        grants.push(() => {
          const lock = { release: vi.fn(async () => {}) };
          resolve(lock);
          return lock;
        });
      }),
  );
  vi.stubGlobal('navigator', { ...navigator, wakeLock: { request } });
  return grants;
}

test('quitter avant la réponse du téléphone rend le verrou dès qu’il arrive', async () => {
  const grants = deferredLocks();
  const { keepAwake, releaseAwake } = await import('./wakelock');
  const asked = keepAwake();
  await releaseAwake();
  const lock = grants[0]();
  await asked;
  expect(lock.release).toHaveBeenCalledOnce();
});

test('deux demandes en même temps ne laissent pas de verrou orphelin', async () => {
  const grants = deferredLocks();
  const { keepAwake, releaseAwake } = await import('./wakelock');
  const asked = [keepAwake(), keepAwake()];
  const locks = grants.map((grant) => grant());
  await Promise.all(asked);
  await releaseAwake();
  for (const lock of locks) expect(lock.release).toHaveBeenCalled();
});
