// Rappels publics du jour, montrés pendant le débat et le vote.
import { hasVote, isAlive, nameOf, type LgState } from './state';
import { voteTargets } from './flow';

export function dayNotes(s: LgState): string[] {
  const notes: string[] = [];
  const { mayor } = s;
  const { raven } = s.night;
  if (mayor !== null) notes.push(`Maire : ${nameOf(s, mayor)}. Sa voix compte double et tranche les égalités.`);
  if (raven !== null && voteTargets(s).includes(raven)) {
    const name = nameOf(s, raven);
    notes.push(`Le Corbeau accuse ${name} : le vote commence avec 2 voix contre ${name}.`);
  }
  const mute = s.players.find((p) => isAlive(s, p.id) && !hasVote(s, p.id));
  if (mute) notes.push(`${mute.name}, l'Idiot du village, ne vote plus.`);
  if (s.powersLost) notes.push("Sans l'Ancien, les villageois n'ont plus de pouvoirs.");
  return notes;
}
