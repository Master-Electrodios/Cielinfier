import { PlayerTitle } from '../types/game';

/**
 * Títulos de jugador otorgados según la puntuación acumulada en combate.
 */
export const PLAYER_TITLES: PlayerTitle[] = [
  { id: 'novato', name: 'Aprendiz de la Tierra', minScore: 0, color: '#94a3b8', badge: 'I' },
  { id: 'aspirante', name: 'Luchador del Alba', minScore: 1500, color: '#34d399', badge: 'II' },
  { id: 'guerrero', name: 'Guerrero de Tres Bandos', minScore: 4000, color: '#38bdf8', badge: 'III' },
  { id: 'artista', name: 'Artista Marcial Élite', minScore: 8000, color: '#60a5fa', badge: 'IV' },
  { id: 'cazajefes', name: 'Vencedor de Maestros', minScore: 14000, color: '#c084fc', badge: 'V' },
  { id: 'soberano', name: 'Campeón de CielInfier', minScore: 22000, color: '#f59e0b', badge: 'VI' },
  { id: 'leyenda', name: 'Leyenda Inmortal', minScore: 34000, color: '#f97316', badge: 'VII' },
  { id: 'dios', name: 'Dios Supremo del Combate', minScore: 50000, color: '#fde047', badge: 'VIII' },
];

export function getTitleForScore(score: number): PlayerTitle {
  let current = PLAYER_TITLES[0];
  for (const t of PLAYER_TITLES) {
    if (score >= t.minScore) current = t;
  }
  return current;
}

export function getNextTitleForScore(score: number): PlayerTitle | null {
  for (const t of PLAYER_TITLES) {
    if (score < t.minScore) return t;
  }
  return null;
}
