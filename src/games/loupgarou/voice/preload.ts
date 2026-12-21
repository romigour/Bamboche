import { PHRASE_IDS, phraseUrl, type PhraseId } from './phrases';

/**
 * La voix est lue depuis des URL blob. Les MP3 sont dans le précache du service worker, dont la route
 * répond aux demandes par morceaux (Range) par la réponse 200 entière : Safari (tout iOS) ne lit pas
 * un média servi ainsi. Un fetch, lui, accepte ce 200, et une URL blob ne passe plus par le service worker.
 */
const loaded = new Map<PhraseId, string>();
/** Chargements en cours : un second appel les attend au lieu de les relancer. */
const loading = new Map<PhraseId, Promise<void>>();

function load(id: PhraseId, fetchFn: typeof fetch): Promise<void> {
  if (loaded.has(id)) return Promise.resolve();
  const running = loading.get(id);
  if (running) return running;
  // le fetch part au tour suivant : même s'il lève tout de suite, la phrase est déjà notée « en cours »
  const p = Promise.resolve()
    .then(() => fetchFn(phraseUrl(id)))
    .then(async (res) => {
      if (res.ok) loaded.set(id, URL.createObjectURL(await res.blob()));
    })
    .catch(() => {
      // phrase en échec : lue par son chemin, retentée au prochain appel
    })
    .finally(() => loading.delete(id));
  loading.set(id, p);
  return p;
}

/** Charge toutes les phrases en parallèle. Ne rejette jamais. */
export async function preloadVoice(fetchFn: typeof fetch = fetch): Promise<void> {
  await Promise.all(PHRASE_IDS.map((id) => load(id, fetchFn)));
}

/** URL blob de la phrase si elle est chargée, sinon son chemin. */
export function voiceUrl(id: PhraseId): string {
  return loaded.get(id) ?? phraseUrl(id);
}

export function resetVoiceForTests(): void {
  loaded.clear();
  loading.clear();
}
