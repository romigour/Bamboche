/** Fonctions pures du script de génération de la voix du Loup-Garou (ffmpeg, budget). */

/** Budget de toutes les voix réunies : elles sont dans le précache. */
export const VOICE_BUDGET = 1.5 * 1024 * 1024;

/**
 * Voix normalisée, encadrée d'un peu de silence, sur un très léger bruit brun (fond de nuit)
 * qui s'arrête avec elle ; mono, 48 kbit/s.
 * La durée de la voix n'étant pas connue, le fondu de sortie se fait en retournant le son.
 */
export function ffmpegVoiceArgs(input: string, output: string): string[] {
  const filter = [
    '[0:a]loudnorm=I=-16:TP=-1.5:LRA=11,aresample=22050,adelay=300:all=1,apad=pad_dur=0.6[voix]',
    '[1:a]lowpass=f=400[fond]',
    '[voix][fond]amix=inputs=2:duration=first:normalize=0,afade=t=in:d=0.3,areverse,afade=t=in:d=0.4,areverse[sortie]',
  ].join(';');
  return [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-i', input,
    '-f', 'lavfi', '-i', 'anoisesrc=color=brown:amplitude=0.02:sample_rate=22050',
    '-filter_complex', filter,
    '-map', '[sortie]',
    '-ac', '1', '-ar', '22050', '-c:a', 'libmp3lame', '-b:a', '48k',
    output,
  ];
}

/** Total des tailles (en octets) et dépassement du budget. */
export function budgetReport(sizes: Record<string, number>, budget = VOICE_BUDGET): { total: number; over: boolean } {
  const total = Object.values(sizes).reduce((t, n) => t + n, 0);
  return { total, over: total > budget };
}
