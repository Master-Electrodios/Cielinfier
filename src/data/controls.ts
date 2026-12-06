import { ControlAction, KeyBindings, PowerMoveTier } from '../types/game';

export const DEFAULT_KEY_BINDINGS: KeyBindings = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  up: 'ArrowUp',
  down: 'ArrowDown',
  punch: 'KeyZ',
  kick: 'KeyX',
  specialHit: 'KeyC',
  paralysis: 'KeyA',
  shield: 'KeyS',
  dash: 'KeyD',
  jump: 'Space',
  powerSuper: 'Digit1',
  powerEspecial: 'Digit2',
  powerEspectacular: 'Digit3',
  powerDesesperacion: 'Digit4',
  powerFatality: 'Digit5',
};

export interface ControlMeta {
  action: ControlAction;
  label: string;
  shortLabel: string;
  description: string;
  group: 'direction' | 'action' | 'power';
}

export const CONTROL_METADATA: ControlMeta[] = [
  { action: 'left', label: 'Izquierda', shortLabel: 'IZQ', description: 'Mover a la izquierda', group: 'direction' },
  { action: 'right', label: 'Derecha', shortLabel: 'DER', description: 'Mover a la derecha', group: 'direction' },
  { action: 'up', label: 'Arriba (Fondo 3D)', shortLabel: 'ARR', description: 'Esquive lateral 3D hacia el fondo', group: 'direction' },
  { action: 'down', label: 'Abajo (Frente 3D)', shortLabel: 'ABA', description: 'Esquive lateral 3D hacia el frente', group: 'direction' },
  { action: 'punch', label: 'Puño', shortLabel: 'PUÑO', description: 'Golpe común rápido (+energía)', group: 'action' },
  { action: 'kick', label: 'Patada', shortLabel: 'PATADA', description: 'Patada marcial / Abajo+Patada = Zancadilla', group: 'action' },
  { action: 'specialHit', label: 'Golpe Especial', shortLabel: 'G.ESP', description: 'Golpe fuerte o con arma (cada 2s)', group: 'action' },
  { action: 'paralysis', label: 'Parálisis', shortLabel: 'PARÁL', description: 'Paraliza al oponente (cada 10s)', group: 'action' },
  { action: 'shield', label: 'Escudo / Protección', shortLabel: 'ESCUDO', description: 'Reduce daño según resistencia %', group: 'action' },
  { action: 'dash', label: 'Teletransporte / Correr', shortLabel: 'DASH', description: 'Acerca o aleja rápidamente', group: 'action' },
  { action: 'jump', label: 'Salto', shortLabel: 'SALTO', description: 'Saltar (Omnyr y Malver no saltan)', group: 'action' },
  { action: 'powerSuper', label: 'Poder: Súper (10%)', shortLabel: 'SÚPER', description: 'Requiere 10% de energía', group: 'power' },
  { action: 'powerEspecial', label: 'Poder: Especial (30%)', shortLabel: 'ESPEC', description: 'Requiere 30% de energía', group: 'power' },
  { action: 'powerEspectacular', label: 'Poder: Espectacular (50%)', shortLabel: 'ESPECT', description: 'Requiere 50% de energía', group: 'power' },
  { action: 'powerDesesperacion', label: 'Poder: Desesperación (70%)', shortLabel: 'DESESP', description: 'Requiere 70% de energía', group: 'power' },
  { action: 'powerFatality', label: 'Poder: Fatálity (100%)', shortLabel: 'FATÁL', description: 'Remate definitivo · 100% energía', group: 'power' },
];

export interface PowerTierConfig {
  tier: PowerMoveTier;
  action: ControlAction;
  label: string;
  shortLabel: string;
  energyCost: number;
  color: string;
  glow: string;
}

export const POWER_TIERS: PowerTierConfig[] = [
  { tier: 'super', action: 'powerSuper', label: 'Súper', shortLabel: 'SÚPER', energyCost: 10, color: '#38bdf8', glow: 'rgba(56,189,248,0.55)' },
  { tier: 'especial', action: 'powerEspecial', label: 'Especial', shortLabel: 'ESPECIAL', energyCost: 30, color: '#22c55e', glow: 'rgba(34,197,94,0.55)' },
  { tier: 'espectacular', action: 'powerEspectacular', label: 'Espectacular', shortLabel: 'ESPECTAC.', energyCost: 50, color: '#a855f7', glow: 'rgba(168,85,247,0.6)' },
  { tier: 'desesperacion', action: 'powerDesesperacion', label: 'Desesperación', shortLabel: 'DESESP.', energyCost: 70, color: '#f97316', glow: 'rgba(249,115,22,0.65)' },
  { tier: 'fatality', action: 'powerFatality', label: 'Fatálity', shortLabel: 'FATÁLITY', energyCost: 100, color: '#ef4444', glow: 'rgba(239,68,68,0.85)' },
];

export function formatKeyCode(code: string): string {
  if (code === 'Space') return 'ESPACIO';
  if (code === 'ArrowLeft') return '←';
  if (code === 'ArrowRight') return '→';
  if (code === 'ArrowUp') return '↑';
  if (code === 'ArrowDown') return '↓';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return 'N' + code.slice(6);
  return code.toUpperCase();
}
