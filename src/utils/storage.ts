import { DEFAULT_KEY_BINDINGS } from '../data/controls';
import { HighScoreEntry, HudLayoutConfig, KeyBindings, SaveProgress } from '../types/game';

const PROGRESS_KEY = 'cielinfier_3d_progress_v1';
const CONTROLS_KEY = 'cielinfier_3d_controls_v1';
const HIGHSCORES_KEY = 'cielinfier_3d_highscores_v1';
const HUD_LAYOUT_KEY = 'cielinfier_3d_hud_layout_v1';

export const DEFAULT_HUD_LAYOUT: HudLayoutConfig = {
  topHud: { xPct: 50, yPct: 2, scale: 1.0, opacity: 1.0 },
  powers: { xPct: 50, yPct: 73, scale: 0.96, opacity: 0.96 },
  joystick: { xPct: 12, yPct: 83, scale: 1.0, opacity: 0.92 },
  actions: { xPct: 84, yPct: 83, scale: 1.0, opacity: 0.94 },
};

export const INITIAL_PROGRESS: SaveProgress = {
  defeatedBossIds: [],
  highestAdventureStage: 1,
  bestSurvivalWave: 0,
  bestScore: 0,
  creatorUnlockAll: false,
};

export function loadProgress(): SaveProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...INITIAL_PROGRESS };
    const parsed = JSON.parse(raw);
    return {
      defeatedBossIds: Array.isArray(parsed.defeatedBossIds) ? parsed.defeatedBossIds : [],
      highestAdventureStage: typeof parsed.highestAdventureStage === 'number' ? parsed.highestAdventureStage : 1,
      bestSurvivalWave: typeof parsed.bestSurvivalWave === 'number' ? parsed.bestSurvivalWave : 0,
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      creatorUnlockAll: Boolean(parsed.creatorUnlockAll),
    };
  } catch {
    return { ...INITIAL_PROGRESS };
  }
}

export function saveProgress(progress: SaveProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore quota errors
  }
}

export function resetProgress(): SaveProgress {
  const fresh = { ...INITIAL_PROGRESS };
  saveProgress(fresh);
  return fresh;
}

export function loadKeyBindings(): KeyBindings {
  try {
    const raw = localStorage.getItem(CONTROLS_KEY);
    if (!raw) return { ...DEFAULT_KEY_BINDINGS };
    return { ...DEFAULT_KEY_BINDINGS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_KEY_BINDINGS };
  }
}

export function saveKeyBindings(bindings: KeyBindings): void {
  try {
    localStorage.setItem(CONTROLS_KEY, JSON.stringify(bindings));
  } catch {
    // Ignore storage errors
  }
}

const GUEST_NAME_KEY = 'cielinfier_3d_guest_name_v1';

export function loadLastGuestName(): string {
  try {
    return localStorage.getItem(GUEST_NAME_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveLastGuestName(name: string): void {
  try {
    localStorage.setItem(GUEST_NAME_KEY, name.trim().slice(0, 24));
  } catch {
    // Ignore
  }
}

export function loadHighScores(): HighScoreEntry[] {
  try {
    const raw = localStorage.getItem(HIGHSCORES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({
      ...item,
      playerName: typeof item.playerName === 'string' && item.playerName.trim() ? item.playerName : 'Visitante',
    }));
  } catch {
    return [];
  }
}

export function addHighScore(entry: Omit<HighScoreEntry, 'id' | 'date'>): HighScoreEntry[] {
  const existing = loadHighScores();
  const cleanName = entry.playerName.trim().slice(0, 24) || 'Visitante';
  const next: HighScoreEntry = {
    ...entry,
    playerName: cleanName,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date: new Date().toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit' }),
  };
  const updated = [...existing, next]
    .sort((a, b) => b.score - a.score)
    .slice(0, 30);
  try {
    localStorage.setItem(HIGHSCORES_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
  return updated;
}

export function clearHighScores(): HighScoreEntry[] {
  try {
    localStorage.removeItem(HIGHSCORES_KEY);
  } catch {
    // Ignore
  }
  return [];
}

export function deleteHighScore(id: string): HighScoreEntry[] {
  const updated = loadHighScores().filter((s) => s.id !== id);
  try {
    localStorage.setItem(HIGHSCORES_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
  return updated;
}

export function loadHudLayout(): HudLayoutConfig {
  try {
    const raw = localStorage.getItem(HUD_LAYOUT_KEY);
    if (!raw) return JSON.parse(JSON.stringify(DEFAULT_HUD_LAYOUT));
    const parsed = JSON.parse(raw) as Partial<HudLayoutConfig>;
    return {
      topHud: { ...DEFAULT_HUD_LAYOUT.topHud, ...(parsed.topHud ?? {}) },
      powers: { ...DEFAULT_HUD_LAYOUT.powers, ...(parsed.powers ?? {}) },
      joystick: { ...DEFAULT_HUD_LAYOUT.joystick, ...(parsed.joystick ?? {}) },
      actions: { ...DEFAULT_HUD_LAYOUT.actions, ...(parsed.actions ?? {}) },
    };
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_HUD_LAYOUT));
  }
}

export function saveHudLayout(layout: HudLayoutConfig): void {
  try {
    localStorage.setItem(HUD_LAYOUT_KEY, JSON.stringify(layout));
  } catch {
    // Ignore
  }
}

export function resetHudLayout(): HudLayoutConfig {
  const fresh = JSON.parse(JSON.stringify(DEFAULT_HUD_LAYOUT)) as HudLayoutConfig;
  saveHudLayout(fresh);
  return fresh;
}
