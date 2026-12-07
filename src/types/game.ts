export type Faction = 'cielo' | 'infierno' | 'tierra';
export type FighterRole = 'maestro' | 'comun';
export type AttackStyle = 'melee' | 'ranged' | 'hybrid';

export type WeaponType =
  | 'none'
  | 'sword'
  | 'trident'
  | 'scythe'
  | 'staff'
  | 'whip'
  | 'chains'
  | 'gun'
  | 'kunai'
  | 'wand'
  | 'umbrella'
  | 'axe'
  | 'cross'
  | 'orb'
  | 'fists'
  | 'slingshot';

export type PowerMoveTier = 'super' | 'especial' | 'espectacular' | 'desesperacion' | 'fatality';

export interface FighterStats {
  maxHp: number;
  strength: number; // PF (Puntos de Fuerza)
  speed: number; // Km/h
  resistance: number; // % mitigation when blocking/defending
}

export interface FighterAttacks {
  paralisis: number;
  puno: number;
  patada: number;
  golpeEspecial: number;
  agarre: number;
  zancadilla: number;
  super: number;
  especial: number;
  espectacular: number;
  desesperacion: number;
  fatality: number;
}

export interface FighterAppearance {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  skinTone: string;
  auraColor: string;
  heightScale: number;
  buildScale: number;
  hasWings?: boolean;
  wingStyle?: 'angel' | 'demon' | 'spectral';
  hasHorns?: boolean;
  hasHalo?: boolean;
  hasCape?: boolean;
  hasHat?: 'wizard' | 'police' | 'clown' | 'hood';
  extraArms?: boolean; // Roger's 4 arms
  isFloating?: boolean; // Omnyr, Fugui, Martha hover
  isMechanical?: boolean; // AnMay, Marither
  isSkull?: boolean; // Suimuer
}

export interface FighterAIProfile {
  aggression: number; // 0..1
  dashRate: number; // 0..1
  shieldRate: number; // 0..1
  specialRate: number; // 0..1
  jumpRate: number; // 0..1
}

export interface FighterDefinition {
  id: string;
  name: string;
  archetype: string;
  description: string;
  faction: Faction;
  role: FighterRole;
  level: number; // 1..10
  unlockAfterBossId: string | null; // null = unlocked from start
  canJump: boolean; // Omnyr & Malver = false
  fireImmune: boolean; // Immune to burning floor stages (e.g. Malver)
  attackStyle: AttackStyle;
  weaponType: WeaponType;
  weaponLabel: string;
  powers: string[];
  stats: FighterStats;
  attacks: FighterAttacks;
  appearance: FighterAppearance;
  aiProfile: FighterAIProfile;
  signatureStageId?: string;
}

export interface StagePhysics {
  gravityMultiplier: number; // 1.0 = normal, 0.28 = Omnyr Zero-G Heaven
  jumpBoost: number; // Multiplier for jump impulse
  burningFloor: boolean; // Malver Hell burning floor
  floorBurnInterval: number; // Seconds allowed on ground before burning (2.0s)
  floorBurnDamage: number; // Damage per burn tick
  moveSpeedMultiplier: number;
  arenaRadiusX: number;
  arenaRadiusZ: number;
}

export interface StageDefinition {
  id: string;
  name: string;
  subtitle: string;
  faction: Faction;
  bossId?: string;
  ruleLabel: string;
  ruleDescription: string;
  skyTopColor: string;
  skyBottomColor: string;
  fogColor: string;
  floorColor: string;
  floorAccentColor: string;
  ambientLightColor: string;
  keyLightColor: string;
  theme: 'omnyr-heaven' | 'malver-hell' | 'earth-dojo' | 'heaven-citadel' | 'hell-crypt' | 'chaos-void';
  physics: StagePhysics;
}

export type ControlAction =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'punch'
  | 'kick'
  | 'specialHit'
  | 'paralysis'
  | 'shield'
  | 'dash'
  | 'jump'
  | 'powerSuper'
  | 'powerEspecial'
  | 'powerEspectacular'
  | 'powerDesesperacion'
  | 'powerFatality';

export type KeyBindings = Record<ControlAction, string>;

export type GameMode = 'adventure' | 'survival' | 'duel';

export interface PlayerTitle {
  id: string;
  name: string;
  minScore: number;
  color: string;
  badge: string;
}

export interface HighScoreEntry {
  id: string;
  playerName: string;
  isRegistered?: boolean;
  fighterName: string;
  fighterId: string;
  mode: GameMode;
  score: number;
  stageReached: number;
  title: string;
  date: string;
}

export type UpgradeableAttribute = 'hp' | 'strength' | 'speed' | 'resistance' | 'attackPower';

export interface FighterStatUpgrades {
  hp: number;
  strength: number;
  speed: number;
  resistance: number;
  attackPower: number;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  badge: string;
  color: string;
}

export interface UserAccount {
  id: string;
  username: string;
  passwordHash: string;
  createdAt: string;
  progress: SaveProgress;
  earnedTitleIds: string[];
  unlockedAchievementIds: string[];
  upgradePoints: number;
  totalPointsEarned: number;
  totalMatchesWon: number;
  fighterUpgrades: Record<string, FighterStatUpgrades>;
}

export interface SaveProgress {
  defeatedBossIds: string[];
  highestAdventureStage: number;
  bestSurvivalWave: number;
  bestScore: number;
  creatorUnlockAll: boolean;
}

export interface FighterHudSnapshot {
  id: string;
  name: string;
  faction: Faction;
  role: FighterRole;
  level: number;
  facing: number; // +1 right, -1 left
  hp: number;
  maxHp: number;
  energy: number; // 0..100
  combo: number;
  isShielding: boolean;
  isParalyzed: boolean;
  paralyzedTimer: number;
  specialHitCd: number; // 0..2
  paralysisCd: number; // 0..10
  dashCd: number;
  groundBurnTimer: number; // 0..2 on burning floor
  isBurning: boolean;
  canJump: boolean;
  fireImmune: boolean;
  resistance: number;
}

export interface MinionHudSnapshot {
  uid: string;
  name: string;
  faction: Faction;
  hp: number;
  maxHp: number;
  isParalyzed: boolean;
}

export interface MatchHudSnapshot {
  player: FighterHudSnapshot;
  enemy: FighterHudSnapshot;
  isHordeMode: boolean;
  minions: MinionHudSnapshot[];
  minionsDefeated: number;
  score: number;
  roundTime: number;
  stageName: string;
  stageRuleLabel: string;
  stageBurningFloor: boolean;
  stageZeroG: boolean;
  waveOrStage: number;
  totalAdventureStages: number;
  bannerText: string | null;
  bannerSubtext: string | null;
  bannerColor: string;
  itemAlert: string | null;
  matchStatus: 'intro' | 'fighting' | 'victory' | 'defeat';
  activeFinisher: string | null;
}

export interface AdventureEncounter {
  stageNumber: number;
  level: number;
  enemyId: string;
  stageId: string;
  isBoss: boolean;
  label: string;
}

export interface PageSettings {
  gameTitle: string;
  browserTitle: string;
  subtitle: string;
  factionLabels: Record<Faction, string>;
  titleGradientFrom: string;
  titleGradientVia: string;
  titleGradientTo: string;
  showShowcaseChallenges: boolean;
  footerNote: string;
}

export type ComboToken =
  | 'left'
  | 'right'
  | 'up'
  | 'down'
  | 'forward'
  | 'back'
  | 'punch'
  | 'kick'
  | 'specialHit'
  | 'paralysis'
  | 'shield'
  | 'jump';

export type ComboOrderMode = 'sequence' | 'anyOrder';

export interface PowerComboRule {
  tokens: ComboToken[];
  orderMode: ComboOrderMode;
}

export interface ComboSettings {
  comboWindowMs: number; // Time window to complete a combo (e.g. 1800ms)
  doubleTapWindowMs: number; // Double-tap direction window for teleport (e.g. 340ms)
  doubleTapTeleportEnabled: boolean;
  moves: Record<PowerMoveTier, PowerComboRule>;
}

export type HudWidgetId = 'joystick' | 'actions' | 'powers' | 'topHud';

export interface HudWidgetLayout {
  xPct: number; // 0..100
  yPct: number; // 0..100
  scale: number; // 0.65..1.45
  opacity: number; // 0.35..1.0
}

export type HudLayoutConfig = Record<HudWidgetId, HudWidgetLayout>;

export interface GlobalCombatRules {
  paralysisDuration: number; // seconds
  paralysisCooldown: number; // seconds
  specialHitCooldown: number; // seconds
  roundDuration: number; // seconds
  pickupSpawnInterval: number; // seconds
  damageMultiplier: number; // 1.0 = normal
  energyGainMultiplier: number; // 1.0 = normal
  survivalMinionBaseCount: number; // default 2
  survivalMinionMaxCount: number; // default 4
}

export interface GameConfig {
  page: PageSettings;
  rules: GlobalCombatRules;
  combos: ComboSettings;
  fighters: FighterDefinition[];
  stages: StageDefinition[];
  adventureLadder: AdventureEncounter[];
  titles: PlayerTitle[];
}
