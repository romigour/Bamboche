/** Lecteur audio commun (cris d'animaux, voix du Loup-Garou). Un seul élément <audio> pour toute l'app : iOS le garde débloqué après le premier tap. */
export interface AudioPlayer {
  /** Rejette si le navigateur refuse la lecture. À appeler directement dans un tap (iOS). */
  play(url: string): Promise<void>;
  stop(): void;
  /** Son introuvable (erreur de chargement ou pas de démarrage dans le délai). Renvoie de quoi se désabonner. */
  onError(cb: () => void): () => void;
  /** Fin de lecture. Renvoie de quoi se désabonner. */
  onEnded(cb: () => void): () => void;
}

export const LOAD_TIMEOUT_MS = 8000;

export function createAudioPlayer(createAudio: () => HTMLAudioElement = () => new Audio()): AudioPlayer {
  const el = createAudio();
  el.preload = 'auto';
  const errors = new Set<() => void>();
  const ends = new Set<() => void>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const clear = () => {
    clearTimeout(timer);
    timer = undefined;
  };
  const fail = () => {
    clear();
    for (const cb of errors) cb();
  };
  el.addEventListener('playing', clear);
  el.addEventListener('error', () => {
    if (el.src) fail();
  });
  el.addEventListener('ended', () => {
    for (const cb of ends) cb();
  });
  return {
    play(url) {
      clear();
      // en erreur, l'élément ne recharge rien de lui-même : on réaffecte pour que « Réessayer » puisse marcher
      if (el.error || !el.src.endsWith(url)) el.src = url;
      // déjà en lecture avec des données : le navigateur ne renverra pas « playing », pas de délai à surveiller
      const alreadyPlaying = !el.paused && el.readyState >= 3;
      el.currentTime = 0;
      if (!alreadyPlaying) timer = setTimeout(fail, LOAD_TIMEOUT_MS);
      return el.play().catch((e) => {
        clear();
        throw e;
      });
    },
    stop() {
      clear();
      el.pause();
    },
    onError(cb) {
      errors.add(cb);
      return () => errors.delete(cb);
    },
    onEnded(cb) {
      ends.add(cb);
      return () => ends.delete(cb);
    },
  };
}

let instance: AudioPlayer | null = null;

export function appAudioPlayer(): AudioPlayer {
  if (!instance) instance = createAudioPlayer();
  return instance;
}
