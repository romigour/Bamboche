import type { AudioPlayer } from '../../../lib/audioPlayer';
import { phraseUrl, type PhraseId } from './phrases';

/** bloque : lecture refusée ; introuvable : son absent ou qui ne finit pas ; arrete : stop(). */
export type VoiceErrorKind = 'bloque' | 'introuvable' | 'arrete';

export class VoiceError extends Error {
  constructor(readonly kind: VoiceErrorKind) {
    super(`Voix : ${kind}`);
    this.name = 'VoiceError';
  }
}

/** Au-delà, la phrase est considérée perdue (appel entrant, arrière-plan, fichier tronqué). */
export const PHRASE_TIMEOUT_MS = 20000;

export interface Narrator {
  /** Se résout à la fin de la phrase. */
  say(id: PhraseId): Promise<void>;
  pause(ms: number): Promise<void>;
  /** Coupe le son ; les say/pause en cours rejettent VoiceError('arrete'). */
  stop(): void;
}

export function createNarrator(player: AudioPlayer, url: (id: PhraseId) => string = phraseUrl): Narrator {
  /** De quoi interrompre chaque say/pause en cours. */
  const pending = new Set<() => void>();

  /** Attente interruptible par stop() ; `start` renvoie de quoi défaire ses abonnements. */
  function wait(start: (done: () => void, fail: (kind: VoiceErrorKind) => void) => () => void): Promise<void> {
    return new Promise((resolve, reject) => {
      let settled = false;
      let cleanup = () => {};
      const settle = (end: () => void) => {
        if (settled) return;
        settled = true;
        pending.delete(abort);
        cleanup();
        end();
      };
      const fail = (kind: VoiceErrorKind) => settle(() => reject(new VoiceError(kind)));
      const abort = () => fail('arrete');
      pending.add(abort);
      cleanup = start(() => settle(resolve), fail);
    });
  }

  return {
    say(id) {
      return wait((done, fail) => {
        const offEnded = player.onEnded(done);
        const offError = player.onError(() => fail('introuvable'));
        const timer = setTimeout(() => {
          player.stop(); // pas de phrase qui reprendrait après l'écran d'erreur
          fail('introuvable');
        }, PHRASE_TIMEOUT_MS);
        // seul NotAllowedError est un refus de lecture ; le reste (NotSupportedError…) est un son illisible
        player.play(url(id)).catch((e) => fail(e?.name === 'NotAllowedError' ? 'bloque' : 'introuvable'));
        return () => {
          clearTimeout(timer);
          offEnded();
          offError();
        };
      });
    },
    pause(ms) {
      return wait((done) => {
        const timer = setTimeout(done, ms);
        return () => clearTimeout(timer);
      });
    },
    stop() {
      player.stop();
      for (const abort of [...pending]) abort();
    },
  };
}
