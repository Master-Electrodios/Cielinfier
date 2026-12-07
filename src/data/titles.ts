import { PlayerTitle } from '../types/game';

/**
 * Títulos de jugador otorgados según la puntuación acumulada en combate.
 * Escalera oficial actualizada por el Administrador (17 títulos, progresión exponencial).
 */
export const PLAYER_TITLES: PlayerTitle[] = [
  { id: 'aprendiz', name: 'Aprendiz de la Tierra', minScore: 1000, color: '#94a3b8', badge: 'I' },
  { id: 'avanzado', name: 'Luchador Avanzado', minScore: 3000, color: '#34d399', badge: 'II' },
  { id: 'experto', name: 'Guerrero Experto', minScore: 7000, color: '#38bdf8', badge: 'III' },
  { id: 'elite', name: 'Artista Marcial de Élite', minScore: 15000, color: '#60a5fa', badge: 'IV' },
  { id: 'campeon', name: 'Campeón de CielInfier', minScore: 31000, color: '#f59e0b', badge: 'V' },
  { id: 'conquistador', name: 'Conquistador', minScore: 63000, color: '#fb923c', badge: 'VI' },
  { id: 'vencedor', name: 'Vencedor de Maestros', minScore: 127000, color: '#c084fc', badge: 'VII' },
  { id: 'rey_guerreros', name: 'Rey de los Guerreros', minScore: 255000, color: '#e879f9', badge: 'VIII' },
  { id: 'rey_supremo', name: 'Rey Supremo', minScore: 511000, color: '#f472b6', badge: 'IX' },
  { id: 'leyenda', name: 'Leyenda Inmortal', minScore: 1023000, color: '#f97316', badge: 'X' },
  { id: 'semi_dios', name: 'Semi-Dios', minScore: 2047000, color: '#fde047', badge: 'XI' },
  { id: 'dios_guerra', name: 'Dios de la Guerra', minScore: 4095000, color: '#facc15', badge: 'XII' },
  { id: 'dios_supremo', name: 'Dios Supremo del Combate', minScore: 8191000, color: '#fef08a', badge: 'XIII' },
  { id: 'entidad', name: 'Entidad Divina', minScore: 16383000, color: '#fde68a', badge: 'XIV' },
  { id: 'omnipotente', name: 'Omnipotente', minScore: 32767000, color: '#fff7ed', badge: 'XV' },
  { id: 'inefable', name: 'Inefable', minScore: 65535000, color: '#ffffff', badge: 'XVI' },
  { id: 'conciencia', name: 'Conciencia Primordial', minScore: 131069000, color: '#fef9c3', badge: 'XVII' },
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
