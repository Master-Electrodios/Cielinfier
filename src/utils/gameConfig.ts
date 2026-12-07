import { ADVENTURE_LADDER, FIGHTERS } from '../data/characters';
import { STAGES } from '../data/stages';
import { PLAYER_TITLES } from '../data/titles';
import {
  AdventureEncounter,
  FighterDefinition,
  GameConfig,
  GlobalCombatRules,
  PageSettings,
  PlayerTitle,
  StageDefinition,
} from '../types/game';
import { DEFAULT_COMBO_SETTINGS } from './combos';

const ADMIN_CONFIG_KEY = 'cielinfier_3d_admin_config_v2';

export const DEFAULT_PAGE_SETTINGS: PageSettings = {
  gameTitle: 'CIELINFIER 3D',
  browserTitle: 'CIELINFIER 3D — Artes Marciales · Aventura & Supervivencia',
  subtitle:
    'Torneo de Artes Marciales en 3D · Aventura y Supervivencia · Base modular con Maestros, luchadores desbloqueables por nivel, controles modificables y escenarios con físicas únicas.',
  factionLabels: {
    cielo: 'CIELO',
    tierra: 'TIERRA',
    infierno: 'INFIERNO',
  },
  titleGradientFrom: '#fde68a',
  titleGradientVia: '#fbbf24',
  titleGradientTo: '#ea580c',
  showShowcaseChallenges: true,
  footerNote: '',
};

export const DEFAULT_COMBAT_RULES: GlobalCombatRules = {
  paralysisDuration: 1.3,
  paralysisCooldown: 10.0,
  specialHitCooldown: 2.0,
  roundDuration: 99,
  pickupSpawnInterval: 8.5,
  damageMultiplier: 1.0,
  energyGainMultiplier: 1.0,
  survivalMinionBaseCount: 2,
  survivalMinionMaxCount: 4,
};

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

export function getDefaultGameConfig(): GameConfig {
  return {
    page: deepClone(DEFAULT_PAGE_SETTINGS),
    rules: deepClone(DEFAULT_COMBAT_RULES),
    combos: deepClone(DEFAULT_COMBO_SETTINGS),
    fighters: deepClone(FIGHTERS),
    stages: deepClone(STAGES),
    adventureLadder: deepClone(ADVENTURE_LADDER),
    titles: deepClone(PLAYER_TITLES),
  };
}

export function loadGameConfig(): GameConfig {
  const defaults = getDefaultGameConfig();
  try {
    const raw = localStorage.getItem(ADMIN_CONFIG_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<GameConfig>;
    return {
      page: {
        ...defaults.page,
        ...(parsed.page ?? {}),
        factionLabels: {
          ...defaults.page.factionLabels,
          ...(parsed.page?.factionLabels ?? {}),
        },
      },
      rules: {
        ...defaults.rules,
        ...(parsed.rules ?? {}),
      },
      combos: {
        ...defaults.combos,
        ...(parsed.combos ?? {}),
        moves: {
          ...defaults.combos.moves,
          ...(parsed.combos?.moves ?? {}),
        },
      },
      fighters:
        Array.isArray(parsed.fighters) && parsed.fighters.length > 0
          ? parsed.fighters
          : defaults.fighters,
      stages:
        Array.isArray(parsed.stages) && parsed.stages.length > 0
          ? parsed.stages
          : defaults.stages,
      adventureLadder:
        Array.isArray(parsed.adventureLadder) && parsed.adventureLadder.length > 0
          ? parsed.adventureLadder
          : defaults.adventureLadder,
      titles:
        Array.isArray(parsed.titles) && parsed.titles.length > 0
          ? parsed.titles
          : defaults.titles,
    };
  } catch {
    return defaults;
  }
}

export function saveGameConfig(config: GameConfig): void {
  try {
    localStorage.setItem(ADMIN_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Ignore quota errors
  }
}

export function resetGameConfig(): GameConfig {
  const fresh = getDefaultGameConfig();
  saveGameConfig(fresh);
  return fresh;
}

export function findFighter(fighters: FighterDefinition[], id: string): FighterDefinition {
  return fighters.find((f) => f.id === id) ?? fighters[0] ?? FIGHTERS[0];
}

export function findStage(stages: StageDefinition[], id: string): StageDefinition {
  return stages.find((s) => s.id === id) ?? stages[0] ?? STAGES[0];
}

export function getUnlockHintFromList(
  fighter: FighterDefinition,
  fighters: FighterDefinition[]
): string {
  if (!fighter.unlockAfterBossId) return 'Disponible desde el Nivel 1';
  if (fighter.role === 'maestro' && fighter.unlockAfterBossId === fighter.id) {
    return `Derrota a ${fighter.name} (Nivel ${fighter.level}) en Aventura`;
  }
  const boss = fighters.find((f) => f.id === fighter.unlockAfterBossId);
  if (!boss) return `Derrota al jefe (${fighter.unlockAfterBossId})`;
  return `Derrota al Maestro ${boss.name} (Nivel ${boss.level})`;
}

export function getTitleForScoreFromList(score: number, titles: PlayerTitle[]): PlayerTitle {
  const sorted = [...titles].sort((a, b) => a.minScore - b.minScore);
  let current = sorted[0] ?? PLAYER_TITLES[0];
  for (const t of sorted) {
    if (score >= t.minScore) current = t;
  }
  return current;
}

export function getNextTitleForScoreFromList(
  score: number,
  titles: PlayerTitle[]
): PlayerTitle | null {
  const sorted = [...titles].sort((a, b) => a.minScore - b.minScore);
  for (const t of sorted) {
    if (score < t.minScore) return t;
  }
  return null;
}

export function createBlankFighter(existingCount: number): FighterDefinition {
  const uid = `custom-${Date.now().toString(36).slice(-5)}`;
  return {
    id: uid,
    name: `Nuevo Luchador ${existingCount + 1}`,
    archetype: 'Guerrero Personalizado',
    description: 'Personaje creado desde el Panel de Administrador de CielInfier 3D.',
    faction: 'tierra',
    role: 'comun',
    level: 1,
    unlockAfterBossId: null,
    canJump: true,
    fireImmune: false,
    attackStyle: 'hybrid',
    weaponType: 'sword',
    weaponLabel: 'Espada Marcial',
    powers: ['Golpe de Aura', 'Velocidad'],
    stats: { maxHp: 160, strength: 450, speed: 90, resistance: 80 },
    attacks: {
      paralisis: 3,
      puno: 6,
      patada: 7,
      golpeEspecial: 9,
      agarre: 10,
      zancadilla: 10,
      super: 12,
      especial: 15,
      espectacular: 20,
      desesperacion: 27,
      fatality: 36,
    },
    appearance: {
      primaryColor: '#0ea5e9',
      secondaryColor: '#0f172a',
      accentColor: '#facc15',
      skinTone: '#e5b89c',
      auraColor: '#38bdf8',
      heightScale: 1.0,
      buildScale: 1.0,
      hasCape: false,
      hasWings: false,
      hasHalo: false,
      hasHorns: false,
      extraArms: false,
      isFloating: false,
      isMechanical: false,
      isSkull: false,
    },
    aiProfile: {
      aggression: 0.65,
      dashRate: 0.4,
      shieldRate: 0.35,
      specialRate: 0.42,
      jumpRate: 0.3,
    },
  };
}

export function createBlankStage(existingCount: number): StageDefinition {
  const uid = `stage-${Date.now().toString(36).slice(-5)}`;
  return {
    id: uid,
    name: `Nuevo Escenario ${existingCount + 1}`,
    subtitle: 'Arena Personalizada · Física Única',
    faction: 'tierra',
    ruleLabel: 'FÍSICA PERSONALIZADA',
    ruleDescription: 'Escenario creado desde el Panel de Administrador.',
    skyTopColor: '#0f172a',
    skyBottomColor: '#1e293b',
    fogColor: '#1e293b',
    floorColor: '#1f2937',
    floorAccentColor: '#38bdf8',
    ambientLightColor: '#cbd5e1',
    keyLightColor: '#fde68a',
    theme: 'earth-dojo',
    physics: {
      gravityMultiplier: 1.0,
      jumpBoost: 1.0,
      burningFloor: false,
      floorBurnInterval: 2.0,
      floorBurnDamage: 8,
      moveSpeedMultiplier: 1.0,
      arenaRadiusX: 11.5,
      arenaRadiusZ: 4.5,
    },
  };
}

export function buildLadderFromFighters(
  fighters: FighterDefinition[],
  stages: StageDefinition[]
): AdventureEncounter[] {
  const fallbackStageId = stages[0]?.id ?? 'earth-dojo';
  const factionDefaultStage = (faction: FighterDefinition['faction']) => {
    const match = stages.find((s) => s.faction === faction && !s.bossId);
    return match?.id ?? fallbackStageId;
  };

  const levels = Array.from(new Set(fighters.map((f) => f.level))).sort((a, b) => a - b);
  const ladder: AdventureEncounter[] = [];
  let stageNumber = 1;

  for (const lvl of levels) {
    const commons = fighters.filter((f) => f.level === lvl && f.role === 'comun');
    const bosses = fighters.filter((f) => f.level === lvl && f.role === 'maestro');
    for (const c of commons) {
      ladder.push({
        stageNumber: stageNumber++,
        level: lvl,
        enemyId: c.id,
        stageId: c.signatureStageId && stages.some((s) => s.id === c.signatureStageId)
          ? c.signatureStageId
          : factionDefaultStage(c.faction),
        isBoss: false,
        label: `Nivel ${lvl} · ${c.name}`,
      });
    }
    for (const b of bosses) {
      ladder.push({
        stageNumber: stageNumber++,
        level: lvl,
        enemyId: b.id,
        stageId: b.signatureStageId && stages.some((s) => s.id === b.signatureStageId)
          ? b.signatureStageId
          : factionDefaultStage(b.faction),
        isBoss: true,
        label: `JEFE NIVEL ${lvl} · ${b.name}`,
      });
    }
  }
  return ladder;
}
