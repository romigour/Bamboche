import { afterEach, expect, test, vi } from 'vitest';
import type { AudioPlayer } from '../../../lib/audioPlayer';
import { createNarrator, PHRASE_TIMEOUT_MS, VoiceError } from './narrator';

function fakePlayer() {
  const ended = new Set<() => void>();
  const errors = new Set<() => void>();
  let refusal: string | null = null;
  const on = (set: Set<() => void>) => (cb: () => void) => {
    set.add(cb);
    return () => void set.delete(cb);
  };
  return {
    play: vi.fn<AudioPlayer['play']>(async () => {
      if (refusal) {
        const name = refusal;
        refusal = null;
        throw new DOMException('refus', name);
      }
    }),
    stop: vi.fn(),
    onEnded: on(ended),
    onError: on(errors),
    end: () => [...ended].forEach((cb) => cb()),
    fail: () => [...errors].forEach((cb) => cb()),
    refuse: (name = 'NotAllowedError') => void (refusal = name),
    listeners: () => ended.size + errors.size,
  };
}

/** Suit l'état d'une promesse sans l'attendre. */
function track(p: Promise<void>) {
  const state: { done: boolean; error?: unknown } = { done: false };
  p.then(
    () => (state.done = true),
    (e) => (state.error = e),
  );
  return state;
}

afterEach(() => vi.useRealTimers());

test('say lit la phrase et se résout à sa fin', async () => {
  vi.useFakeTimers();
  const player = fakePlayer();
  const state = track(createNarrator(player).say('jour'));
  expect(player.play).toHaveBeenCalledWith('loupgarou/voix/jour.mp3');
  await vi.advanceTimersByTimeAsync(0);
  expect(state).toEqual({ done: false });
  player.end();
  await vi.advanceTimersByTimeAsync(0);
  expect(state.done).toBe(true);
  expect(player.listeners()).toBe(0);
  expect(vi.getTimerCount()).toBe(0);
});

test('say rejette si le navigateur refuse', async () => {
  const player = fakePlayer();
  player.refuse();
  const said = createNarrator(player).say('jour');
  await expect(said).rejects.toBeInstanceOf(VoiceError);
  await expect(said).rejects.toMatchObject({ kind: 'bloque' });
  expect(player.listeners()).toBe(0);
});

test('say rejette « introuvable » si le son n’est pas lisible', async () => {
  const player = fakePlayer();
  player.refuse('NotSupportedError');
  await expect(createNarrator(player).say('jour')).rejects.toMatchObject({ kind: 'introuvable' });
  expect(player.listeners()).toBe(0);
});

test('say rejette sur erreur de chargement', async () => {
  const player = fakePlayer();
  const said = createNarrator(player).say('jour');
  player.fail();
  await expect(said).rejects.toMatchObject({ kind: 'introuvable' });
  expect(player.listeners()).toBe(0);
});

test('say rejette si la phrase ne finit pas en 20 s', async () => {
  vi.useFakeTimers();
  const player = fakePlayer();
  const state = track(createNarrator(player).say('jour'));
  await vi.advanceTimersByTimeAsync(PHRASE_TIMEOUT_MS - 1);
  expect(state).toEqual({ done: false });
  await vi.advanceTimersByTimeAsync(1);
  expect(state.error).toMatchObject({ kind: 'introuvable' });
  expect(player.stop).toHaveBeenCalled();
  expect(player.listeners()).toBe(0);
});

test('stop coupe tout', async () => {
  vi.useFakeTimers();
  const player = fakePlayer();
  const narrator = createNarrator(player);
  const said = track(narrator.say('jour'));
  const paused = track(narrator.pause(5000));
  narrator.stop();
  player.end();
  player.fail();
  await vi.advanceTimersByTimeAsync(0);
  expect(player.stop).toHaveBeenCalled();
  expect(said.done).toBe(false);
  expect(said.error).toMatchObject({ kind: 'arrete' });
  expect(paused.error).toMatchObject({ kind: 'arrete' });
  expect(player.listeners()).toBe(0);
  expect(vi.getTimerCount()).toBe(0);
});

test('pause attend la durée demandée', async () => {
  vi.useFakeTimers();
  const state = track(createNarrator(fakePlayer()).pause(2500));
  await vi.advanceTimersByTimeAsync(2499);
  expect(state).toEqual({ done: false });
  await vi.advanceTimersByTimeAsync(1);
  expect(state.done).toBe(true);
});
