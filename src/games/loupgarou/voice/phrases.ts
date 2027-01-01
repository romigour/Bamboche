/**
 * Phrases dites par la voix du Loup-Garou (MP3 générés par scripts/voix-loupgarou.ts).
 * Elles ne contiennent ni prénom ni état de la partie : elles sont enregistrées une fois pour toutes.
 */
export type PhraseId =
  | 'test' | 'nuit-tombe' | 'nuit-reprend'
  | 'cupidon-reveil' | 'cupidon-epaules' | 'cupidon-dort'
  | 'amoureux-reveil' | 'amoureux-dort'
  | 'voyante-reveil' | 'voyante-dort'
  | 'loups-reveil-1' | 'loups-reveil' | 'loups-dort'
  | 'sorciere-reveil' | 'sorciere-dort'
  | 'chienloup-reveil' | 'chienloup-dort'
  | 'salvateur-reveil' | 'salvateur-dort'
  | 'loupblanc-reveil' | 'loupblanc-dort'
  | 'corbeau-reveil' | 'corbeau-dort'
  | 'jour'
  | 'victoire-village' | 'victoire-loups' | 'victoire-loupblanc' | 'victoire-amoureux' | 'victoire-personne';

export const PHRASES: Record<PhraseId, string> = {
  test: "Bonsoir ! Si vous m'entendez bien, tout est prêt.",
  'nuit-tombe': 'La nuit tombe sur le village. Tout le monde ferme les yeux.',
  'nuit-reprend': 'La nuit reprend. Tout le monde ferme les yeux.',
  'cupidon-reveil': 'Cupidon, réveille-toi. Choisis les deux amoureux.',
  'cupidon-epaules': "Va toucher doucement l'épaule des deux amoureux, puis reviens toucher l'écran.",
  'cupidon-dort': 'Cupidon, rendors-toi.',
  'amoureux-reveil': 'Amoureux, réveillez-vous et regardez-vous. Vous êtes liés pour la vie, et pour la mort.',
  'amoureux-dort': 'Amoureux, rendormez-vous.',
  'voyante-reveil': 'Voyante, réveille-toi. Choisis le joueur dont tu veux connaître le rôle.',
  'voyante-dort': 'Voyante, rendors-toi.',
  'loups-reveil-1':
    "Loups-garous, réveillez-vous et reconnaissez-vous. Mettez-vous d'accord en silence, puis désignez votre victime.",
  'loups-reveil': 'Loups-garous, réveillez-vous. Désignez votre victime.',
  'loups-dort': 'Loups-garous, rendormez-vous.',
  'sorciere-reveil': 'Sorcière, réveille-toi. Voici la victime de cette nuit.',
  'sorciere-dort': 'Sorcière, rendors-toi.',
  'chienloup-reveil': 'Chien-loup, réveille-toi. Choisis ton camp : le village, ou les loups.',
  'chienloup-dort': 'Chien-loup, rendors-toi.',
  'salvateur-reveil': 'Salvateur, réveille-toi. Choisis le joueur que tu veux protéger cette nuit.',
  'salvateur-dort': 'Salvateur, rendors-toi.',
  'loupblanc-reveil': 'Loup blanc, réveille-toi. Tu peux dévorer un autre loup.',
  'loupblanc-dort': 'Loup blanc, rendors-toi.',
  'corbeau-reveil': 'Corbeau, réveille-toi. Tu peux accuser un joueur pour le prochain vote.',
  'corbeau-dort': 'Corbeau, rendors-toi.',
  jour: 'Le jour se lève. Le village se réveille.',
  'victoire-village': 'Les loups-garous sont vaincus. Le village a gagné !',
  'victoire-loups': 'Les loups-garous ont dévoré le village. Ils ont gagné !',
  'victoire-loupblanc': 'Plus personne ne peut arrêter le Loup blanc. Il a gagné !',
  'victoire-amoureux': "Seuls les amoureux ont survécu. L'amour a gagné !",
  'victoire-personne': "Il n'y a plus personne au village. Personne n'a gagné.",
};

export const PHRASE_IDS = Object.keys(PHRASES) as PhraseId[];

/** Chemin relatif au site (`base: './'`). */
export function phraseUrl(id: PhraseId): string {
  return `loupgarou/voix/${id}.mp3`;
}

/** Crédit de la voix, si sa licence le demande. */
export const VOICE_CREDIT: string | null = 'Voix : Pierre (UPMC, synthèse Piper), licence CC BY-SA 4.0';
