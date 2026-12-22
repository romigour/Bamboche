import { expect } from 'vitest';

/** Variantes de gros bouton permises la nuit : sombres ou en contour, jamais un aplat de couleur vive. */
const NIGHT_VARIANTS = ['v-secondary', 'v-nuit', 'v-ghost'];

/**
 * Aide de test. La nuit, aucun bouton jaune ni aplat de couleur vive : chaque gros bouton affiché
 * doit avoir une variante sombre (liste autorisée, pour attraper aussi le rouge, le vert ou la couleur du jeu).
 */
export function expectNoVividFill(root: ParentNode = document): void {
  for (const b of root.querySelectorAll('button.big')) {
    expect(
      NIGHT_VARIANTS.some((v) => b.classList.contains(v)),
      `bouton « ${b.textContent?.trim()} » (${b.className})`,
    ).toBe(true);
  }
}
