import type { GameModule } from '../types';

export const loupgarou: GameModule = {
  id: 'loupgarou',
  name: 'Loup-Garou',
  color: 'loupgarou',
  icon: 'moon',
  players: { min: 5, max: 20 },
  status: 'disponible',
  route: '/loupgarou',
  settings: [],
};
