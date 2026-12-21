export type Role = 'loup' | 'villageois' | 'voyante' | 'sorciere' | 'chasseur' | 'cupidon' | 'petitefille';
export type SpecialRole = Exclude<Role, 'loup' | 'villageois'>;

export const SPECIAL_ROLES: readonly SpecialRole[] = ['voyante', 'sorciere', 'chasseur', 'cupidon', 'petitefille'];

export const ROLE_INFO: Record<Role, { name: string; camp: 'Loups' | 'Village'; power: string }> = {
  loup: {
    name: 'Loup-garou',
    camp: 'Loups',
    power: 'Chaque nuit, avec les autres loups, tu choisis une victime. Le jour, fais-toi passer pour un villageois.',
  },
  villageois: {
    name: 'Villageois',
    camp: 'Village',
    power: 'Tu n\'as pas de pouvoir. Démasque les loups-garous et vote contre eux !',
  },
  voyante: {
    name: 'Voyante',
    camp: 'Village',
    power: 'Chaque nuit, tu découvres le rôle d\'un joueur de ton choix.',
  },
  sorciere: {
    name: 'Sorcière',
    camp: 'Village',
    power: 'Une potion pour sauver la victime des loups, une potion pour tuer. Une seule fois chacune.',
  },
  chasseur: {
    name: 'Chasseur',
    camp: 'Village',
    power: 'Quand tu meurs, tu emportes un joueur de ton choix avec toi.',
  },
  cupidon: {
    name: 'Cupidon',
    camp: 'Village',
    power: 'La première nuit, tu choisis deux amoureux. Si l\'un meurt, l\'autre aussi.',
  },
  petitefille: {
    name: 'Petite fille',
    camp: 'Village',
    power: 'Pendant le tour des loups, tu peux entrouvrir les yeux pour les espionner. Ne te fais pas voir !',
  },
};
