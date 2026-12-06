import {
  ComboSettings,
  ComboToken,
  KeyBindings,
  PowerComboRule,
  PowerMoveTier,
} from '../types/game';
import { formatKeyCode } from '../data/controls';

export const DEFAULT_COMBO_SETTINGS: ComboSettings = {
  comboWindowMs: 1850,
  doubleTapWindowMs: 340,
  doubleTapTeleportEnabled: true,
  moves: {
    // Súper (10%): derecha, izquierda, Z
    super: {
      tokens: ['right', 'left', 'punch'],
      orderMode: 'sequence',
    },
    // Especial (30%): abajo, arriba, X
    especial: {
      tokens: ['down', 'up', 'kick'],
      orderMode: 'sequence',
    },
    // Espectacular (50%): abajo, atrás, C
    espectacular: {
      tokens: ['down', 'back', 'specialHit'],
      orderMode: 'sequence',
    },
    // Desesperación (70%): Z, X, C, adelante, atrás (en aleatorio)
    desesperacion: {
      tokens: ['punch', 'kick', 'specialHit', 'forward', 'back'],
      orderMode: 'anyOrder',
    },
    // Fatálity (100%): arriba, abajo, A, Z
    fatality: {
      tokens: ['up', 'down', 'paralysis', 'punch'],
      orderMode: 'sequence',
    },
  },
};

export interface ComboTokenMeta {
  token: ComboToken;
  label: string;
  shortLabel: string;
}

export const COMBO_TOKEN_OPTIONS: ComboTokenMeta[] = [
  { token: 'forward', label: 'Adelante (hacia el rival)', shortLabel: 'ADEL' },
  { token: 'back', label: 'Atrás (alejándose)', shortLabel: 'ATRÁS' },
  { token: 'left', label: 'Izquierda (←)', shortLabel: '←' },
  { token: 'right', label: 'Derecha (→)', shortLabel: '→' },
  { token: 'up', label: 'Arriba (↑)', shortLabel: '↑' },
  { token: 'down', label: 'Abajo (↓)', shortLabel: '↓' },
  { token: 'punch', label: 'Puño (Z)', shortLabel: 'Z' },
  { token: 'kick', label: 'Patada (X)', shortLabel: 'X' },
  { token: 'specialHit', label: 'Golpe Especial (C)', shortLabel: 'C' },
  { token: 'paralysis', label: 'Parálisis (A)', shortLabel: 'A' },
  { token: 'shield', label: 'Escudo (S)', shortLabel: 'S' },
  { token: 'jump', label: 'Salto (Espacio)', shortLabel: 'SALTO' },
];

export function formatComboToken(token: ComboToken, bindings?: KeyBindings): string {
  switch (token) {
    case 'forward':
      return 'ADEL';
    case 'back':
      return 'ATRÁS';
    case 'left':
      return '←';
    case 'right':
      return '→';
    case 'up':
      return '↑';
    case 'down':
      return '↓';
    case 'punch':
      return bindings ? formatKeyCode(bindings.punch) : 'Z';
    case 'kick':
      return bindings ? formatKeyCode(bindings.kick) : 'X';
    case 'specialHit':
      return bindings ? formatKeyCode(bindings.specialHit) : 'C';
    case 'paralysis':
      return bindings ? formatKeyCode(bindings.paralysis) : 'A';
    case 'shield':
      return bindings ? formatKeyCode(bindings.shield) : 'S';
    case 'jump':
      return bindings ? formatKeyCode(bindings.jump) : 'ESP';
  }
}

export function formatComboRule(rule: PowerComboRule, bindings?: KeyBindings): string {
  const parts = rule.tokens.map((t) => formatComboToken(t, bindings));
  const sep = rule.orderMode === 'anyOrder' ? ' + ' : ' → ';
  return parts.join(sep) + (rule.orderMode === 'anyOrder' ? ' (aleatorio)' : '');
}

export type RawInputToken =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'punch'
  | 'kick'
  | 'specialHit'
  | 'paralysis'
  | 'shield'
  | 'jump';

interface BufferedInput {
  raw: RawInputToken;
  relative: 'forward' | 'back' | null;
  time: number;
}

const POWER_PRIORITY: Array<{ tier: PowerMoveTier; cost: number }> = [
  { tier: 'fatality', cost: 100 },
  { tier: 'desesperacion', cost: 70 },
  { tier: 'espectacular', cost: 50 },
  { tier: 'especial', cost: 30 },
  { tier: 'super', cost: 10 },
];

export class ComboInputBuffer {
  private entries: BufferedInput[] = [];
  private lastDirTap: { dir: 'left' | 'right'; time: number } | null = null;

  public clear(): void {
    this.entries = [];
    this.lastDirTap = null;
  }

  private matchesEvent(ev: BufferedInput, expected: ComboToken): boolean {
    if (expected === 'forward') return ev.relative === 'forward';
    if (expected === 'back') return ev.relative === 'back';
    return ev.raw === expected;
  }

  /**
   * Registers an input and returns either:
   * - a matched PowerMoveTier (if energy >= cost and combo completed), or
   * - a teleport direction (+1 right / -1 left) on double-tap!
   */
  public push(
    raw: RawInputToken,
    facing: number,
    playerEnergy: number,
    settings: ComboSettings,
    nowMs = performance.now()
  ): {
    matchedPower: PowerMoveTier | null;
    teleportDir: -1 | 1 | null;
  } {
    const windowMs = Math.max(500, settings.comboWindowMs);
    this.entries = this.entries.filter((e) => nowMs - e.time <= windowMs);

    let relative: 'forward' | 'back' | null = null;
    if (raw === 'right') {
      relative = facing >= 0 ? 'forward' : 'back';
    } else if (raw === 'left') {
      relative = facing >= 0 ? 'back' : 'forward';
    }

    this.entries.push({ raw, relative, time: nowMs });
    if (this.entries.length > 14) {
      this.entries.shift();
    }

    // 1. Check Power Combos (highest tier first so Fatálity / Desesperación take priority)
    for (const { tier, cost } of POWER_PRIORITY) {
      if (playerEnergy < cost) continue;
      const rule = settings.moves[tier];
      if (!rule || rule.tokens.length === 0) continue;

      if (this.checkRuleMatch(rule)) {
        this.entries = [];
        this.lastDirTap = null;
        return { matchedPower: tier, teleportDir: null };
      }
    }

    // 2. Check Double-Tap Direction Teleport (atrás+atrás = retrocede, adelante+adelante = avanza)
    let teleportDir: -1 | 1 | null = null;
    if (settings.doubleTapTeleportEnabled && (raw === 'left' || raw === 'right')) {
      if (
        this.lastDirTap &&
        this.lastDirTap.dir === raw &&
        nowMs - this.lastDirTap.time <= Math.max(150, settings.doubleTapWindowMs)
      ) {
        teleportDir = raw === 'right' ? 1 : -1;
        this.lastDirTap = null;
      } else {
        this.lastDirTap = { dir: raw, time: nowMs };
      }
    } else if (raw !== 'left' && raw !== 'right') {
      // Pressing an attack or vertical key resets double-tap streak cleanly
      this.lastDirTap = null;
    }

    return { matchedPower: null, teleportDir };
  }

  private checkRuleMatch(rule: PowerComboRule): boolean {
    const tokens = rule.tokens;
    const n = tokens.length;
    if (this.entries.length < n) return false;

    if (rule.orderMode === 'sequence') {
      // Must end with the final token of the sequence on this exact press,
      // and contain the preceding tokens in order within the combo window!
      const lastEntry = this.entries[this.entries.length - 1];
      if (!this.matchesEvent(lastEntry, tokens[n - 1])) return false;

      let idx = this.entries.length - 2;
      for (let t = n - 2; t >= 0; t--) {
        let found = false;
        while (idx >= 0) {
          if (this.matchesEvent(this.entries[idx], tokens[t])) {
            found = true;
            idx--;
            break;
          }
          idx--;
        }
        if (!found) return false;
      }
      return true;
    }

    // anyOrder ("en aleatorio"):
    // The current press must belong to the combo, and the recent buffer must contain
    // distinct buffered events satisfying every required token (with multiplicity).
    const lastEntry = this.entries[this.entries.length - 1];
    if (!tokens.some((tok) => this.matchesEvent(lastEntry, tok))) return false;

    const usedIndices = new Set<number>();
    // Prefer matching from most recent entries backward
    const matchTokenRecursive = (tokIdx: number): boolean => {
      if (tokIdx >= n) return true;
      const expected = tokens[tokIdx];
      for (let i = this.entries.length - 1; i >= 0; i--) {
        if (usedIndices.has(i)) continue;
        if (this.matchesEvent(this.entries[i], expected)) {
          usedIndices.add(i);
          if (matchTokenRecursive(tokIdx + 1)) return true;
          usedIndices.delete(i);
        }
      }
      return false;
    };

    return matchTokenRecursive(0);
  }
}
