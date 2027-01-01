export type Role =
  | 'loup' | 'villageois'
  | 'voyante' | 'sorciere' | 'chasseur' | 'cupidon' | 'petitefille'
  | 'salvateur' | 'ancien' | 'idiot' | 'corbeau'
  | 'chienloup' | 'loupblanc';
export type SpecialRole = Exclude<Role, 'loup' | 'villageois'>;

/** Rôles dans la partie tant que rien n'a été choisi. */
export const DEFAULT_SPECIALS: readonly SpecialRole[] = ['voyante', 'sorciere', 'chasseur', 'cupidon', 'petitefille'];
export const VILLAGE_ROLES: readonly SpecialRole[] = [...DEFAULT_SPECIALS, 'salvateur', 'ancien', 'idiot', 'corbeau'];
/** Ils s'ajoutent aux loups-garous, ou peuvent le faire. */
export const WOLF_SIDE_ROLES: readonly SpecialRole[] = ['chienloup', 'loupblanc'];
export const SPECIAL_ROLES: readonly SpecialRole[] = [...VILLAGE_ROLES, ...WOLF_SIDE_ROLES];

export const ROLE_INFO: Record<Role, { name: string; camp: 'Loups' | 'Village' | 'Au choix' | 'Solitaire'; power: string }> = {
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
  salvateur: {
    name: 'Salvateur',
    camp: 'Village',
    power: 'Chaque nuit, tu protèges un joueur contre les loups. Jamais le même deux nuits de suite.',
  },
  ancien: {
    name: 'Ancien',
    camp: 'Village',
    power: 'Tu survis à la première attaque des loups. Mais si le vote t\'élimine, les villageois perdent leurs pouvoirs.',
  },
  idiot: {
    name: 'Idiot du village',
    camp: 'Village',
    power: 'Si le vote t\'élimine, le village te démasque et t\'épargne : tu restes en vie, mais tu ne votes plus.',
  },
  corbeau: {
    name: 'Corbeau',
    camp: 'Village',
    power: 'Chaque nuit, tu peux accuser un joueur : le lendemain, le vote commence avec 2 voix contre lui.',
  },
  chienloup: {
    name: 'Chien-loup',
    camp: 'Au choix',
    power: 'La première nuit, tu choisis ton camp en secret. Si tu choisis les loups, réveille-toi avec eux.',
  },
  loupblanc: {
    name: 'Loup blanc',
    camp: 'Solitaire',
    power: 'Tu te réveilles avec les loups, mais tu joues contre tous. Une nuit sur deux, tu peux dévorer un loup.',
  },
};
