import { PHRASES, PHRASE_IDS, VOICE_CREDIT, phraseUrl } from './phrases';

test('les 20 phrases ont un texte', () => {
  expect(PHRASE_IDS).toHaveLength(20);
  for (const id of PHRASE_IDS) expect(PHRASES[id].trim().length).toBeGreaterThan(0);
});

test('url relative au site', () => expect(phraseUrl('jour')).toBe('loupgarou/voix/jour.mp3'));

test('la phrase de la Sorcière ne dépend pas de ses potions', () => {
  expect(PHRASES['sorciere-reveil']).not.toMatch(/potion/i);
});

test('pas de crédit tant que la voix n’est pas choisie, ou un texte non vide', () => {
  expect(VOICE_CREDIT === null || VOICE_CREDIT.trim().length > 0).toBe(true);
});
