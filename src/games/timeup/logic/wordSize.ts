/** Largeurs d'une lettre de Fredoka 700, en em, avec une petite réserve (mesurées sur les mots du jeu). */
const LOWER_EM = 0.58;
const UPPER_EM = 0.72;

/**
 * Largeur estimée (em) du plus large morceau qui ne peut pas passer à la ligne :
 * on coupe aux espaces et après les traits d'union, comme le navigateur.
 */
export function widestChunkEm(text: string): number {
  const chunks = text.match(/[^\s-]+-?/g) ?? [];
  const width = (chunk: string) => [...chunk].reduce((em, c) => em + (/\p{Lu}/u.test(c) ? UPPER_EM : LOWER_EM), 0);
  return Math.max(LOWER_EM, ...chunks.map(width));
}
