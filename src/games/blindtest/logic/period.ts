/** Décennie lisible : « 80 » pour les années 1900, « 2000 » ou « 2010 » ensuite. */
const decadeName = (d: number) => (d < 2000 ? String(d).slice(2) : String(d));

/**
 * Période couverte par une playlist, d'après les années affichées des titres :
 * « les années 80 », « des années 80 à 90 », « des années 30 à aujourd'hui »
 * (quand le dernier titre est de la décennie en cours).
 */
export function periodLabel(years: (number | null | undefined)[], currentYear = new Date().getFullYear()): string {
  const ys = years.filter((y): y is number => !!y);
  if (!ys.length) return '';
  const from = Math.floor(Math.min(...ys) / 10) * 10;
  const to = Math.floor(Math.max(...ys) / 10) * 10;
  const now = Math.floor(currentYear / 10) * 10;
  if (to >= now) return from >= now ? `depuis les années ${decadeName(from)}` : `des années ${decadeName(from)} à aujourd'hui`;
  if (from === to) return `les années ${decadeName(from)}`;
  return `des années ${decadeName(from)} à ${decadeName(to)}`;
}
