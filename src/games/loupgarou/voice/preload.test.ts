import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { PHRASE_IDS, phraseUrl, type PhraseId } from './phrases';
import { preloadVoice, resetVoiceForTests, voiceUrl } from './preload';

const idOf = (url: string) => url.replace(/^.*\/([^/]+)\.mp3$/, '$1') as PhraseId;

/** Faux fetch : chaque phrase répond un faux blob, sauf celles qui échouent (rejet ou réponse non ok). */
function fakeFetch(failing: Partial<Record<PhraseId, 'rejet' | 'non-ok'>> = {}) {
  return vi.fn((url: string) => {
    const id = idOf(url);
    if (failing[id] === 'rejet') return Promise.reject(new TypeError('Failed to fetch'));
    return Promise.resolve({
      ok: failing[id] !== 'non-ok',
      blob: () => Promise.resolve({ id } as unknown as Blob),
    } as Response);
  });
}
/** Faux fetch dont chaque réponse attend le test. */
function pendingFetch() {
  const answers: (() => void)[] = [];
  const fn = vi.fn(
    (url: string) =>
      new Promise<Response>((resolve) => {
        answers.push(() =>
          resolve({ ok: true, blob: () => Promise.resolve({ id: idOf(url) } as unknown as Blob) } as Response),
        );
      }),
  );
  return { fn, answerAll: () => answers.splice(0).forEach((a) => a()) };
}
const flush = () => new Promise<void>((r) => setTimeout(r, 0));

const original = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
beforeEach(() => {
  resetVoiceForTests();
  // jsdom n'a pas URL.createObjectURL
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    writable: true,
    value: vi.fn((b: { id: string }) => `blob:${b.id}`),
  });
});
afterEach(() => {
  if (original) Object.defineProperty(URL, 'createObjectURL', original);
  else delete (URL as { createObjectURL?: unknown }).createObjectURL;
});

test('avant chargement : le chemin du MP3', () => {
  expect(voiceUrl('nuit-tombe')).toBe(phraseUrl('nuit-tombe'));
});

test('après chargement : chaque phrase est lue par son URL blob', async () => {
  const f = fakeFetch();
  await preloadVoice(f as unknown as typeof fetch);
  expect(f.mock.calls.map(([url]) => url).sort()).toEqual(PHRASE_IDS.map(phraseUrl).sort());
  for (const id of PHRASE_IDS) expect(voiceUrl(id)).toBe(`blob:${id}`);
});

test('les phrases sont demandées en parallèle', async () => {
  const p = pendingFetch();
  const done = preloadVoice(p.fn as unknown as typeof fetch);
  await flush();
  // aucune réponse encore, toutes les demandes sont parties
  expect(p.fn).toHaveBeenCalledTimes(PHRASE_IDS.length);
  p.answerAll();
  await done;
  expect(voiceUrl('jour')).toBe('blob:jour');
});

test('une phrase en échec garde son chemin, les autres sont chargées, sans rejet', async () => {
  const f = fakeFetch({ jour: 'rejet', test: 'non-ok' });
  await expect(preloadVoice(f as unknown as typeof fetch)).resolves.toBeUndefined();
  expect(voiceUrl('jour')).toBe(phraseUrl('jour'));
  expect(voiceUrl('test')).toBe(phraseUrl('test'));
  expect(voiceUrl('nuit-tombe')).toBe('blob:nuit-tombe');
});

test('un fetch qui lève tout de suite ne fait pas rejeter le chargement', async () => {
  const f = vi.fn(() => {
    throw new TypeError('Failed to parse URL');
  });
  await expect(preloadVoice(f as unknown as typeof fetch)).resolves.toBeUndefined();
  expect(voiceUrl('jour')).toBe(phraseUrl('jour'));
});

test('un second appel ne refait pas les phrases chargées, mais retente celles en échec', async () => {
  await preloadVoice(fakeFetch({ jour: 'rejet' }) as unknown as typeof fetch);
  const again = fakeFetch();
  await preloadVoice(again as unknown as typeof fetch);
  expect(again.mock.calls.map(([url]) => url)).toEqual([phraseUrl('jour')]);
  expect(voiceUrl('jour')).toBe('blob:jour');
});

test('un second appel pendant le premier ne redemande rien', async () => {
  const p = pendingFetch();
  const first = preloadVoice(p.fn as unknown as typeof fetch);
  const second = preloadVoice(p.fn as unknown as typeof fetch);
  await flush();
  p.answerAll();
  await Promise.all([first, second]);
  expect(p.fn).toHaveBeenCalledTimes(PHRASE_IDS.length);
  expect(URL.createObjectURL).toHaveBeenCalledTimes(PHRASE_IDS.length);
});
