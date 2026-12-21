import { VOICE_BUDGET, budgetReport, ffmpegVoiceArgs } from './voice';

test('ffmpegVoiceArgs : mono, 48 kbit/s, volume normalisé, fond de nuit, sortie en dernier', () => {
  const a = ffmpegVoiceArgs('in.wav', 'out.mp3');
  expect(a.at(-1)).toBe('out.mp3');
  expect(a).toEqual(expect.arrayContaining(['-i', 'in.wav', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '48k']));
  expect(a.join(' ')).toMatch(/loudnorm/);
  expect(a.join(' ')).toMatch(/anoisesrc=[^ ]*color=brown/);
});

test('budgetReport', () => {
  expect(VOICE_BUDGET).toBe(1572864);
  expect(budgetReport({ a: 1000, b: 500 }, 2000)).toEqual({ total: 1500, over: false });
  expect(budgetReport({ a: 1500, b: 600 }, 2000)).toEqual({ total: 2100, over: true });
});
