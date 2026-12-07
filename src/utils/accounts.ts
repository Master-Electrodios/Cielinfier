import {
  AchievementDefinition,
  FighterDefinition,
  FighterStatUpgrades,
  PlayerTitle,
  SaveProgress,
  UpgradeableAttribute,
  UserAccount,
} from '../types/game';
import { INITIAL_PROGRESS } from './storage';

const ADMIN_CREDS_KEY = 'cielinfier_3d_admin_creds_v1';
const ADMIN_SESSION_KEY = 'cielinfier_3d_admin_session_v1';
const USER_ACCOUNTS_KEY = 'cielinfier_3d_user_accounts_v1';
const ACTIVE_USER_ID_KEY = 'cielinfier_3d_active_user_id_v1';

// Default Admin credentials (changeable inside Admin Panel -> Seguridad)
export const DEFAULT_ADMIN_USERNAME = 'jomer';
const DEFAULT_ADMIN_PASSWORD = 'cielinfier2026';

export function hashSecret(raw: string): string {
  const salted = `cielinfier::${raw}::v1`;
  let h1 = 0xdeadbeef ^ salted.length;
  let h2 = 0x41c6ce57 ^ salted.length;
  for (let i = 0; i < salted.length; i++) {
    const ch = salted.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

// ============================================================================
// 1. ADMINISTRATOR CREDENTIALS & PRIVATE SESSION
// ============================================================================
interface StoredAdminCreds {
  username: string;
  passwordHash: string;
}

function loadStoredAdminCreds(): StoredAdminCreds {
  const fallback: StoredAdminCreds = {
    username: DEFAULT_ADMIN_USERNAME,
    passwordHash: hashSecret(DEFAULT_ADMIN_PASSWORD),
  };
  try {
    const raw = localStorage.getItem(ADMIN_CREDS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StoredAdminCreds>;
    if (typeof parsed.username === 'string' && typeof parsed.passwordHash === 'string') {
      return { username: parsed.username, passwordHash: parsed.passwordHash };
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export function getAdminUsername(): string {
  return loadStoredAdminCreds().username;
}

export function isAdminSessionActive(): boolean {
  try {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === 'active';
  } catch {
    return false;
  }
}

export function verifyAdminLogin(username: string, password: string): boolean {
  const creds = loadStoredAdminCreds();
  const cleanUser = username.trim().toLowerCase();
  if (cleanUser !== creds.username.trim().toLowerCase()) return false;
  if (hashSecret(password) !== creds.passwordHash) return false;
  try {
    sessionStorage.setItem(ADMIN_SESSION_KEY, 'active');
  } catch {
    // Ignore storage errors
  }
  return true;
}

export function logoutAdminSession(): void {
  try {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
  } catch {
    // Ignore
  }
}

export function updateAdminCredentials(
  newUsername: string,
  newPassword: string
): { ok: boolean; error?: string } {
  const clean = newUsername.trim();
  if (clean.length < 3) {
    return { ok: false, error: 'El usuario administrador debe tener al menos 3 caracteres.' };
  }
  if (newPassword.length < 4) {
    return { ok: false, error: 'La contraseña debe tener al menos 4 caracteres.' };
  }
  const next: StoredAdminCreds = {
    username: clean,
    passwordHash: hashSecret(newPassword),
  };
  try {
    localStorage.setItem(ADMIN_CREDS_KEY, JSON.stringify(next));
  } catch {
    return { ok: false, error: 'No se pudo guardar en este navegador.' };
  }
  return { ok: true };
}

// ============================================================================
// 2. ACHIEVEMENTS CATALOG FOR REGISTERED PLAYERS
// ============================================================================
export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first_blood',
    title: 'Bautismo Marcial',
    description: 'Gana tu primer combate oficial en cualquier modo.',
    badge: '🥊',
    color: '#38bdf8',
  },
  {
    id: 'boss_amel',
    title: 'Rompehielos Celestial',
    description: 'Derrota a la Maestra Amel (Jefe Nivel 1) en Modo Aventura.',
    badge: '❄️',
    color: '#7dd3fc',
  },
  {
    id: 'boss_early',
    title: 'Cazador de Oscuridad',
    description: 'Derrota a los Jefes Roger y Martha en Modo Aventura.',
    badge: '🔥',
    color: '#f97316',
  },
  {
    id: 'boss_mid',
    title: 'Pacto Quebrado',
    description: 'Derrota a los Maestros Chamuz y Suimuer en Modo Aventura.',
    badge: '💀',
    color: '#a855f7',
  },
  {
    id: 'boss_high',
    title: 'Furia Indomable',
    description: 'Derrota a los Maestros Jomer y Sexir en Modo Aventura.',
    badge: '⚡',
    color: '#60a5fa',
  },
  {
    id: 'boss_malver',
    title: 'Señor del Suelo Ardiente',
    description: 'Derrota al Rey del Mal, Malver, sobre el suelo en llamas.',
    badge: '🔱',
    color: '#ef4444',
  },
  {
    id: 'boss_omnyr',
    title: 'Conquistador del Cielo',
    description: 'Derrota al Dios Creador, Omnyr, en gravedad cero.',
    badge: '🪽',
    color: '#fde047',
  },
  {
    id: 'boss_final',
    title: 'Leyenda de CielInfier',
    description: 'Derrota a Fugui y a Chamuz Siniestro completando la Aventura.',
    badge: '👑',
    color: '#f59e0b',
  },
  {
    id: 'survival_5',
    title: 'Rompehordas',
    description: 'Supera la Oleada 5 en Modo Supervivencia.',
    badge: '🛡️',
    color: '#34d399',
  },
  {
    id: 'survival_10',
    title: 'Inmortal ante la Horda',
    description: 'Supera la Oleada 10 en Modo Supervivencia.',
    badge: '⚔️',
    color: '#10b981',
  },
  {
    id: 'title_collector',
    title: 'Coleccionista de Títulos',
    description: 'Obtén al menos 4 Títulos Marciales distintos por puntuación.',
    badge: '🏅',
    color: '#fbbf24',
  },
  {
    id: 'forger',
    title: 'Forjador de Guerreros',
    description: 'Invierte puntos de título para mejorar atributos de un personaje.',
    badge: '⬆️',
    color: '#c084fc',
  },
];

// ============================================================================
// 3. TITLE POINTS & FIGHTER ATTRIBUTE UPGRADES
// ============================================================================
export const EMPTY_STAT_UPGRADES: FighterStatUpgrades = {
  hp: 0,
  strength: 0,
  speed: 0,
  resistance: 0,
  attackPower: 0,
};

export interface AttributeUpgradeMeta {
  key: UpgradeableAttribute;
  label: string;
  bonusPerRankLabel: string;
  color: string;
}

export const ATTRIBUTE_UPGRADE_META: AttributeUpgradeMeta[] = [
  { key: 'hp', label: 'Vida Máxima', bonusPerRankLabel: '+18 HP', color: '#34d399' },
  { key: 'strength', label: 'Fuerza Física', bonusPerRankLabel: '+55 PF', color: '#fb923c' },
  { key: 'speed', label: 'Velocidad', bonusPerRankLabel: '+12 km/h', color: '#38bdf8' },
  { key: 'resistance', label: 'Resistencia Escudo', bonusPerRankLabel: '+7% RES', color: '#c084fc' },
  { key: 'attackPower', label: 'Poder de Ataques', bonusPerRankLabel: '+8% Daño', color: '#facc15' },
];

/**
 * Bono grande de puntos al desbloquear cada rango de Título por primera vez.
 */
export function getTitleUnlockPoints(sortedIndex: number): number {
  const table = [3, 5, 7, 10, 14, 18, 24, 32];
  return table[Math.min(sortedIndex, table.length - 1)] ?? 32;
}

/**
 * Puntos acumulables otorgados al finalizar un combate victorioso o racha según el Título alcanzado.
 */
export function getTitleCombatRewardPoints(sortedIndex: number): number {
  return Math.max(1, sortedIndex + 1);
}

/**
 * Costo en Puntos para subir 1 rango un atributo de un personaje:
 * - Cuanto más alto es el nivel del personaje (1..10), más puntos requiere.
 * - Los Maestros piden más puntos que los personajes comunes.
 */
export function getAttributeUpgradeCost(
  fighter: FighterDefinition,
  currentRank: number
): number {
  if (fighter.role === 'maestro') {
    return fighter.level * 2 + 3 + currentRank;
  }
  return fighter.level + Math.floor(currentRank / 2);
}

/**
 * Devuelve una copia de FighterDefinition con las mejoras de atributos del usuario aplicadas.
 */
export function applyFighterUpgrades(
  fighter: FighterDefinition,
  upgrades?: FighterStatUpgrades
): FighterDefinition {
  if (!upgrades) return fighter;
  const totalRanks =
    upgrades.hp +
    upgrades.strength +
    upgrades.speed +
    upgrades.resistance +
    upgrades.attackPower;
  if (totalRanks <= 0) return fighter;

  const atkMult = 1 + upgrades.attackPower * 0.08;
  const scaleAtk = (val: number) => Math.max(val, Math.round(val * atkMult));

  return {
    ...fighter,
    stats: {
      maxHp: fighter.stats.maxHp + upgrades.hp * 18,
      strength: fighter.stats.strength + upgrades.strength * 55,
      speed: fighter.stats.speed + upgrades.speed * 12,
      resistance: fighter.stats.resistance + upgrades.resistance * 7,
    },
    attacks: {
      paralisis: scaleAtk(fighter.attacks.paralisis),
      puno: scaleAtk(fighter.attacks.puno),
      patada: scaleAtk(fighter.attacks.patada),
      golpeEspecial: scaleAtk(fighter.attacks.golpeEspecial),
      agarre: scaleAtk(fighter.attacks.agarre),
      zancadilla: scaleAtk(fighter.attacks.zancadilla),
      super: scaleAtk(fighter.attacks.super),
      especial: scaleAtk(fighter.attacks.especial),
      espectacular: scaleAtk(fighter.attacks.espectacular),
      desesperacion: scaleAtk(fighter.attacks.desesperacion),
      fatality: scaleAtk(fighter.attacks.fatality),
    },
  };
}

export function evaluateUserAchievements(account: UserAccount): {
  updatedAccount: UserAccount;
  newlyUnlocked: AchievementDefinition[];
} {
  const unlocked = new Set(account.unlockedAchievementIds);
  const newlyUnlocked: AchievementDefinition[] = [];
  const bosses = new Set(account.progress.defeatedBossIds);

  const tryUnlock = (id: string, condition: boolean) => {
    if (condition && !unlocked.has(id)) {
      unlocked.add(id);
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      if (def) newlyUnlocked.push(def);
    }
  };

  tryUnlock('first_blood', account.totalMatchesWon >= 1);
  tryUnlock('boss_amel', bosses.has('amel'));
  tryUnlock('boss_early', bosses.has('roger') && bosses.has('martha'));
  tryUnlock('boss_mid', bosses.has('chamuz') && bosses.has('suimuer'));
  tryUnlock('boss_high', bosses.has('jomer') && bosses.has('sexir'));
  tryUnlock('boss_malver', bosses.has('malver'));
  tryUnlock('boss_omnyr', bosses.has('omnyr'));
  tryUnlock('boss_final', bosses.has('fugui') && bosses.has('chamuz-siniestro'));
  tryUnlock('survival_5', account.progress.bestSurvivalWave >= 5);
  tryUnlock('survival_10', account.progress.bestSurvivalWave >= 10);
  tryUnlock('title_collector', account.earnedTitleIds.length >= 4);

  const anyUpgrade = Object.values(account.fighterUpgrades).some(
    (u) => u.hp + u.strength + u.speed + u.resistance + u.attackPower > 0
  );
  tryUnlock('forger', anyUpgrade);

  if (newlyUnlocked.length === 0) {
    return { updatedAccount: account, newlyUnlocked: [] };
  }

  return {
    updatedAccount: {
      ...account,
      unlockedAchievementIds: Array.from(unlocked),
    },
    newlyUnlocked,
  };
}

// ============================================================================
// 4. OPTIONAL USER REGISTRATION & PERSISTENCE (UNIQUE USERNAME)
// ============================================================================
export function loadUserAccounts(): UserAccount[] {
  try {
    const raw = localStorage.getItem(USER_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveUserAccountsList(accounts: UserAccount[]): void {
  try {
    localStorage.setItem(USER_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore quota errors
  }
}

export function isUsernameTaken(username: string): boolean {
  const clean = username.trim().toLowerCase();
  if (!clean) return false;
  if (clean === getAdminUsername().trim().toLowerCase()) return true;
  return loadUserAccounts().some((u) => u.username.trim().toLowerCase() === clean);
}

export function loadActiveUserAccount(): UserAccount | null {
  try {
    const activeId = localStorage.getItem(ACTIVE_USER_ID_KEY);
    if (!activeId) return null;
    return loadUserAccounts().find((u) => u.id === activeId) ?? null;
  } catch {
    return null;
  }
}

export function saveUserAccount(updated: UserAccount): UserAccount {
  const all = loadUserAccounts();
  const idx = all.findIndex((u) => u.id === updated.id);
  if (idx >= 0) {
    all[idx] = updated;
  } else {
    all.push(updated);
  }
  saveUserAccountsList(all);
  return updated;
}

export function registerUserAccount(
  username: string,
  password: string,
  titles: PlayerTitle[],
  migrateGuestProgress?: SaveProgress
): { ok: boolean; error?: string; account?: UserAccount } {
  const clean = username.trim();
  if (clean.length < 3 || clean.length > 20) {
    return { ok: false, error: 'El nombre de usuario debe tener entre 3 y 20 caracteres.' };
  }
  if (!/^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ_.-]+$/.test(clean)) {
    return {
      ok: false,
      error: 'Usa solo letras, números, guiones o puntos (sin espacios).',
    };
  }
  if (password.length < 4) {
    return { ok: false, error: 'La contraseña debe tener al menos 4 caracteres.' };
  }
  if (isUsernameTaken(clean)) {
    return { ok: false, error: 'Ese nombre de usuario ya está registrado. Elige otro único.' };
  }

  const baseProgress: SaveProgress = migrateGuestProgress
    ? { ...migrateGuestProgress, creatorUnlockAll: false }
    : { ...INITIAL_PROGRESS };

  // Award initial points for all Titles covered by their starting/migrated bestScore
  const sortedTitles = [...titles].sort((a, b) => a.minScore - b.minScore);
  const earnedTitleIds: string[] = [];
  let initialPoints = 0;
  sortedTitles.forEach((t, idx) => {
    if (baseProgress.bestScore >= t.minScore) {
      earnedTitleIds.push(t.id);
      initialPoints += getTitleUnlockPoints(idx);
    }
  });

  const rawAccount: UserAccount = {
    id: `usr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    username: clean,
    passwordHash: hashSecret(password),
    createdAt: new Date().toLocaleDateString('es-AR'),
    progress: baseProgress,
    earnedTitleIds,
    unlockedAchievementIds: [],
    upgradePoints: initialPoints,
    totalPointsEarned: initialPoints,
    totalMatchesWon: baseProgress.defeatedBossIds.length,
    fighterUpgrades: {},
  };

  const { updatedAccount } = evaluateUserAchievements(rawAccount);
  saveUserAccount(updatedAccount);

  try {
    localStorage.setItem(ACTIVE_USER_ID_KEY, updatedAccount.id);
  } catch {
    // Ignore
  }

  return { ok: true, account: updatedAccount };
}

export function loginUserAccount(
  username: string,
  password: string
): { ok: boolean; error?: string; account?: UserAccount } {
  const clean = username.trim().toLowerCase();
  const found = loadUserAccounts().find((u) => u.username.trim().toLowerCase() === clean);
  if (!found) {
    return { ok: false, error: 'No existe ningún usuario con ese nombre.' };
  }
  if (found.passwordHash !== hashSecret(password)) {
    return { ok: false, error: 'Contraseña incorrecta.' };
  }
  try {
    localStorage.setItem(ACTIVE_USER_ID_KEY, found.id);
  } catch {
    // Ignore
  }
  return { ok: true, account: found };
}

export function logoutUserAccount(): void {
  try {
    localStorage.removeItem(ACTIVE_USER_ID_KEY);
  } catch {
    // Ignore
  }
}

export function deleteUserAccountById(userId: string): UserAccount[] {
  const filtered = loadUserAccounts().filter((u) => u.id !== userId);
  saveUserAccountsList(filtered);
  try {
    if (localStorage.getItem(ACTIVE_USER_ID_KEY) === userId) {
      localStorage.removeItem(ACTIVE_USER_ID_KEY);
    }
  } catch {
    // Ignore
  }
  return filtered;
}

export function grantPointsToUserById(userId: string, deltaPoints: number): UserAccount[] {
  const all = loadUserAccounts().map((u) => {
    if (u.id !== userId) return u;
    const added = Math.max(0, deltaPoints);
    return {
      ...u,
      upgradePoints: Math.max(0, u.upgradePoints + deltaPoints),
      totalPointsEarned: u.totalPointsEarned + added,
    };
  });
  saveUserAccountsList(all);
  return all;
}
