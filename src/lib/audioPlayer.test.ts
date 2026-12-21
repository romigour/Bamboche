import { expect, test, vi } from 'vitest';
import { appAudioPlayer, createAudioPlayer } from './audioPlayer';

function fakeAudio(play: () => Promise<void> = async () => {}) {
  const el = new EventTarget() as EventTarget & { src: string; currentTime: number; play: () => Promise<void>; pause: () => void; preload: string };
  el.src = '';
  el.currentTime = 0;
  el.preload = '';
  el.play = vi.fn(play);
  el.pause = vi.fn();
  return el;
}

test('onEnded prévient à la fin de la lecture, puis plus après désabonnement', async () => {
  const el = fakeAudio();
  const p = createAudioPlayer(() => el as unknown as HTMLAudioElement);
  const cb = vi.fn();
  const off = p.onEnded(cb);
  await p.play('a.mp3');
  el.dispatchEvent(new Event('ended'));
  expect(cb).toHaveBeenCalledOnce();
  off();
  el.dispatchEvent(new Event('ended'));
  expect(cb).toHaveBeenCalledOnce();
});

test('après une erreur, rejouer le même son le recharge', async () => {
  const el = Object.assign(fakeAudio(), { error: null as object | null });
  let src = '';
  const loads = vi.fn();
  Object.defineProperty(el, 'src', {
    get: () => src,
    set: (v: string) => {
      src = v;
      el.error = null;
      loads(v);
    },
  });
  const p = createAudioPlayer(() => el as unknown as HTMLAudioElement);
  await p.play('a.mp3');
  await p.play('a.mp3');
  expect(loads).toHaveBeenCalledOnce();
  el.error = { code: 4 };
  await p.play('a.mp3');
  expect(loads).toHaveBeenCalledTimes(2);
});

test('appAudioPlayer renvoie toujours le même lecteur', () => expect(appAudioPlayer()).toBe(appAudioPlayer()));
