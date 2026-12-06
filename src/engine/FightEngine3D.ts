import * as THREE from 'three';
import {
  FighterDefinition,
  FighterHudSnapshot,
  GlobalCombatRules,
  MatchHudSnapshot,
  PowerMoveTier,
  StageDefinition,
} from '../types/game';
import { DEFAULT_COMBAT_RULES } from '../utils/gameConfig';
import { AnimState, FighterMesh3D } from './FighterMesh3D';
import { BuiltStage3D, buildStage3D } from './StageBuilder3D';
import { soundEngine } from './SoundEngine';

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  shield: boolean;
  analogX?: number;
  analogZ?: number;
}

interface ActiveAttack {
  kind: 'punch1' | 'punch2' | 'kick' | 'sweep' | 'specialHit' | 'paralysis' | PowerMoveTier;
  damage: number;
  range: number;
  energyGain: number;
  knockback: number;
  hitTime: number;
  duration: number;
  elapsed: number;
  hasTriggered: boolean;
  isRanged: boolean;
  causesParalysis?: boolean;
  causesTrip?: boolean;
  powerLevel?: number;
}

interface FighterRuntime {
  uid: string;
  def: FighterDefinition;
  isPlayer: boolean;
  isMinion: boolean;
  mesh: FighterMesh3D;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  facing: number; // +1 right, -1 left
  hp: number;
  maxHp: number;
  energy: number; // 0..100
  combo: number;
  comboResetTimer: number;
  grounded: boolean;
  isShielding: boolean;
  paralyzedTimer: number;
  hitStunTimer: number;
  specialHitCd: number; // 2s
  paralysisCd: number; // 10s
  dashCd: number;
  dashTimer: number;
  groundBurnTimer: number;
  burnTickAccum: number;
  isBurning: boolean;
  punchToggle: boolean;
  attack: ActiveAttack | null;
  animState: AnimState;
  animProgress: number;
  koTimer: number;
  aiThinkTimer: number;
  aiDesiredDirX: number;
  aiDesiredDirZ: number;
  aiShieldTimer: number;
  flankAngle: number;
}

interface Projectile3D {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  owner: FighterRuntime;
  ownerIsPlayer: boolean;
  damage: number;
  energyGain: number;
  knockback: number;
  causesParalysis: boolean;
  color: string;
  life: number;
  radius: number;
  powerLevel: number;
}

interface Particle3D {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  scaleSpeed: number;
  gravity: number;
}

interface ArenaPickup3D {
  type: 'energy' | 'health';
  group: THREE.Group;
  pos: THREE.Vector3;
  life: number;
}

export interface FightCallbacks {
  onHudUpdate: (snapshot: MatchHudSnapshot) => void;
  onMatchEnd: (result: {
    won: boolean;
    scoreDelta: number;
    playerHpPercent: number;
    enemyId: string;
  }) => void;
}

export class FightEngine3D {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private builtStage: BuiltStage3D | null = null;
  private stageDef: StageDefinition;
  private rules: GlobalCombatRules = DEFAULT_COMBAT_RULES;

  private player!: FighterRuntime;
  private enemy!: FighterRuntime; // Main rival or Wave Boss in Survival
  private minions: FighterRuntime[] = []; // Random secuaces protecting the Boss in Survival
  private isHordeMode = false;
  private minionPool: FighterDefinition[] = [];
  private maxConcurrentMinions = 0;
  private reinforcementTimer = 6.5;
  private minionsDefeated = 0;
  private minionCounter = 0;
  private input: InputState = { left: false, right: false, up: false, down: false, shield: false };

  private projectiles: Projectile3D[] = [];
  private particles: Particle3D[] = [];
  private pickups: ArenaPickup3D[] = [];

  private callbacks: FightCallbacks;
  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsed = 0;
  private paused = false;
  private disposed = false;

  // Match flow & juicy feedback state
  private matchStatus: 'intro' | 'fighting' | 'victory' | 'defeat' = 'intro';
  private introTimer = 1.6;
  private roundTime = 99;
  private score = 0;
  private baseScore = 0;
  private waveOrStage = 1;
  private totalAdventureStages = 31;
  private matchEndNotified = false;
  private endDelayTimer = 0;

  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private finisherTimer = 0;
  private activeFinisher: string | null = null;
  private pickupSpawnTimer = 6.5;

  private bannerText: string | null = 'ROUND 1';
  private bannerSubtext: string | null = null;
  private bannerColor = '#facc15';
  private bannerTimer = 1.6;
  private itemAlert: string | null = null;
  private itemAlertTimer = 0;

  private hudEmitAccum = 0;
  private sharedSphereGeo = new THREE.SphereGeometry(0.22, 10, 10);
  private sharedRingGeo = new THREE.RingGeometry(0.2, 0.45, 24);
  private resizeObserver: ResizeObserver;

  constructor(
    container: HTMLElement,
    playerDef: FighterDefinition,
    enemyDef: FighterDefinition,
    stageDef: StageDefinition,
    options: {
      initialScore: number;
      waveOrStage: number;
      totalAdventureStages: number;
      playerHpCarryoverRatio?: number;
      enemyHpMultiplier?: number;
      isHordeMode?: boolean;
      minionDefs?: FighterDefinition[];
      minionPool?: FighterDefinition[];
      rules?: GlobalCombatRules;
    },
    callbacks: FightCallbacks
  ) {
    this.container = container;
    this.stageDef = stageDef;
    this.rules = options.rules ?? DEFAULT_COMBAT_RULES;
    this.roundTime = Math.max(15, this.rules.roundDuration);
    this.pickupSpawnTimer = Math.max(2, this.rules.pickupSpawnInterval * 0.75);
    this.callbacks = callbacks;
    this.baseScore = options.initialScore;
    this.score = options.initialScore;
    this.waveOrStage = options.waveOrStage;
    this.totalAdventureStages = options.totalAdventureStages;
    this.isHordeMode = Boolean(options.isHordeMode);
    this.minionPool = options.minionPool ?? [];
    this.maxConcurrentMinions = options.minionDefs?.length ?? 0;

    this.scene = new THREE.Scene();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 240);
    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 140);
    this.camera.position.set(0, 4.6, 13.5);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.builtStage = buildStage3D(stageDef, this.scene);

    // Build Player & Main Boss/Enemy fighter
    const startPlayerX = this.isHordeMode ? -5.0 : -3.6;
    const startBossX = this.isHordeMode ? 5.2 : 3.6;
    this.player = this.createFighterRuntime(
      playerDef,
      true,
      false,
      startPlayerX,
      0,
      options.playerHpCarryoverRatio ?? 1,
      1
    );
    this.enemy = this.createFighterRuntime(
      enemyDef,
      false,
      false,
      startBossX,
      0,
      1,
      options.enemyHpMultiplier ?? 1
    );

    // Give Survival Wave Boss an imposing visual presence
    if (this.isHordeMode) {
      this.enemy.mesh.root.scale.setScalar(1.12);
    }

    this.scene.add(this.player.mesh.root);
    this.scene.add(this.enemy.mesh.root);

    // Spawn initial horde secuaces protecting the Wave Boss
    if (this.isHordeMode && options.minionDefs && options.minionDefs.length > 0) {
      options.minionDefs.forEach((mDef, idx) => {
        this.spawnMinion(mDef, idx, options.minionDefs!.length, false);
      });
    }

    this.bannerText = this.isHordeMode
      ? `OLEADA ${this.waveOrStage} · JEFE ${enemyDef.name.toUpperCase()}`
      : `VS ${enemyDef.name.toUpperCase()}`;
    this.bannerSubtext = this.isHordeMode
      ? `DERROTA AL JEFE (${this.minions.length} SECUACES LO PROTEGEN)`
      : stageDef.ruleLabel;
    this.bannerColor = stageDef.faction === 'infierno' ? '#f97316' : stageDef.faction === 'cielo' ? '#38bdf8' : '#34d399';
    this.bannerTimer = 1.65;

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.lastTimestamp = performance.now();
    this.emitHud();
    this.loop(this.lastTimestamp);
  }

  private createFighterRuntime(
    def: FighterDefinition,
    isPlayer: boolean,
    isMinion: boolean,
    startX: number,
    startZ: number,
    hpRatio: number,
    hpMultiplier: number
  ): FighterRuntime {
    const mesh = new FighterMesh3D(def, isPlayer);
    mesh.root.position.set(startX, 0, startZ);
    if (isMinion) {
      mesh.root.scale.setScalar(0.84);
    }
    const scaledMaxHp = Math.max(38, Math.round(def.stats.maxHp * hpMultiplier));
    const uid = isPlayer
      ? 'player'
      : isMinion
        ? `minion-${++this.minionCounter}-${def.id}`
        : `boss-${def.id}`;
    return {
      uid,
      def,
      isPlayer,
      isMinion,
      mesh,
      pos: new THREE.Vector3(startX, 0, startZ),
      vel: new THREE.Vector3(0, 0, 0),
      facing: isPlayer ? 1 : -1,
      hp: Math.max(Math.round(scaledMaxHp * 0.25), Math.round(scaledMaxHp * hpRatio)),
      maxHp: scaledMaxHp,
      energy: isPlayer ? 15 : isMinion ? 0 : 12,
      combo: 0,
      comboResetTimer: 0,
      grounded: true,
      isShielding: false,
      paralyzedTimer: 0,
      hitStunTimer: 0,
      specialHitCd: isMinion ? 1.5 + Math.random() * 1.5 : 0,
      paralysisCd: isMinion ? 8 : 0,
      dashCd: 0,
      dashTimer: 0,
      groundBurnTimer: 0,
      burnTickAccum: 0,
      isBurning: false,
      punchToggle: false,
      attack: null,
      animState: 'idle',
      animProgress: 0,
      koTimer: 0,
      aiThinkTimer: 0.3 + Math.random() * 0.4,
      aiDesiredDirX: 0,
      aiDesiredDirZ: 0,
      aiShieldTimer: 0,
      flankAngle: (Math.random() - 0.5) * 2.4,
    };
  }

  private spawnMinion(
    def: FighterDefinition,
    slotIndex: number,
    totalSlots: number,
    isReinforcement: boolean
  ): void {
    const spreadZ = totalSlots <= 1 ? 0 : ((slotIndex / (totalSlots - 1)) - 0.5) * 5.2;
    const spawnX = isReinforcement
      ? THREE.MathUtils.clamp(this.enemy.pos.x + (Math.random() > 0.5 ? 2.4 : -2.4), -this.stageDef.physics.arenaRadiusX + 1, this.stageDef.physics.arenaRadiusX - 1)
      : 1.6 + (slotIndex % 2) * 1.9;
    const spawnZ = isReinforcement
      ? (Math.random() - 0.5) * (this.stageDef.physics.arenaRadiusZ * 1.5)
      : THREE.MathUtils.clamp(spreadZ, -this.stageDef.physics.arenaRadiusZ + 0.6, this.stageDef.physics.arenaRadiusZ - 0.6);

    // Minion HP scales gently with wave but stays snappy so fighting hordes is super fun
    const hpMult = Math.min(0.62, 0.34 + this.waveOrStage * 0.03);
    const minion = this.createFighterRuntime(def, false, true, spawnX, spawnZ, 1, hpMult);
    minion.maxHp = Math.min(minion.maxHp, 75 + this.waveOrStage * 18);
    minion.hp = minion.maxHp;
    minion.flankAngle = (slotIndex % 2 === 0 ? 1 : -1) * (0.9 + (slotIndex % 3) * 0.45);
    this.scene.add(minion.mesh.root);
    this.minions.push(minion);

    if (isReinforcement) {
      this.spawnRing(minion.pos.clone().setY(0.15), minion.def.appearance.auraColor, 1.8);
      this.spawnBurst(minion.pos.clone().setY(1.1), minion.def.appearance.auraColor, 14);
      this.showItemAlert(`¡Refuerzo! ${def.name} protege al Jefe ${this.enemy.def.name}`);
    }
  }

  private getLivingEnemies(): FighterRuntime[] {
    const list: FighterRuntime[] = [];
    if (this.enemy.hp > 0) list.push(this.enemy);
    for (const m of this.minions) {
      if (m.hp > 0) list.push(m);
    }
    return list;
  }

  private getNearestLivingEnemy(fromPos: THREE.Vector3): FighterRuntime {
    const living = this.getLivingEnemies();
    if (living.length === 0) return this.enemy;
    let best = living[0];
    let bestDist = fromPos.distanceToSquared(best.pos);
    for (let i = 1; i < living.length; i++) {
      const d = fromPos.distanceToSquared(living[i].pos);
      if (d < bestDist) {
        best = living[i];
        bestDist = d;
      }
    }
    return best;
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 320);
    const height = Math.max(this.container.clientHeight, 240);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  public setPaused(p: boolean): void {
    this.paused = p;
    if (!p) {
      this.lastTimestamp = performance.now();
    }
  }

  public setInputState(partial: Partial<InputState>): void {
    this.input = { ...this.input, ...partial };
  }

  public getPlayerCombatState(): { facing: number; energy: number; isFighting: boolean } {
    return {
      facing: this.player.facing,
      energy: this.player.energy,
      isFighting: !this.paused && this.matchStatus === 'fighting',
    };
  }

  public triggerAction(action: 'punch' | 'kick' | 'specialHit' | 'paralysis' | 'dash' | 'jump'): void {
    if (this.paused || this.matchStatus !== 'fighting') return;
    soundEngine.unlock();
    const primaryTarget = this.getNearestLivingEnemy(this.player.pos);
    this.executeFighterAction(this.player, primaryTarget, action);
  }

  public triggerDashDirection(dirX: -1 | 1): void {
    if (this.paused || this.matchStatus !== 'fighting') return;
    soundEngine.unlock();
    const primaryTarget = this.getNearestLivingEnemy(this.player.pos);
    this.executeFighterAction(this.player, primaryTarget, 'dash', dirX);
  }

  public triggerPower(tier: PowerMoveTier, allowCancelNormal = true): void {
    if (this.paused || this.matchStatus !== 'fighting') return;
    soundEngine.unlock();
    const primaryTarget = this.getNearestLivingEnemy(this.player.pos);
    this.executePowerMove(this.player, primaryTarget, tier, allowCancelNormal);
  }

  private getPowerCost(tier: PowerMoveTier): number {
    switch (tier) {
      case 'super': return 10;
      case 'especial': return 30;
      case 'espectacular': return 50;
      case 'desesperacion': return 70;
      case 'fatality': return 100;
    }
  }

  private scaleDamage(attacker: FighterRuntime, rawValue: number, isPower = false): number {
    // Fair arcade combat scaling so every level feels responsive and fun
    const strBonus = 1 + attacker.def.stats.strength / 2200;
    let base = rawValue * (isPower ? 2.4 : 2.15) * strBonus;
    // Minions deal lighter hits so fighting swarms stays exhilarating and fair
    if (attacker.isMinion) {
      base *= 0.52;
    }
    base *= this.rules.damageMultiplier;
    // Give player a fair underdog floor when using Lv 1 fighters against bosses
    if (attacker.isPlayer && this.enemy.def.level > attacker.def.level) {
      const levelGap = this.enemy.def.level - attacker.def.level;
      return Math.max(2, Math.round(base * (1 + Math.min(levelGap * 0.22, 1.35))));
    }
    return Math.max(2, Math.round(base));
  }

  private executeFighterAction(
    actor: FighterRuntime,
    target: FighterRuntime,
    action: 'punch' | 'kick' | 'specialHit' | 'paralysis' | 'dash' | 'jump',
    overrideDashDirX?: -1 | 1
  ): void {
    if (actor.hp <= 0 || actor.paralyzedTimer > 0 || actor.hitStunTimer > 0) return;

    if (action === 'jump') {
      if (!actor.def.canJump) {
        if (actor.isPlayer) {
          this.showItemAlert(`${actor.def.name} no puede saltar (regla única)`);
        }
        return;
      }
      if (actor.grounded && !actor.attack) {
        actor.grounded = false;
        const boost = this.stageDef.physics.jumpBoost;
        actor.vel.y = 11.8 * boost;
        actor.groundBurnTimer = 0;
        actor.isBurning = false;
        soundEngine.jump();
        this.spawnRing(actor.pos.clone().setY(0.08), actor.def.appearance.auraColor, 0.9);
      }
      return;
    }

    if (action === 'dash') {
      if (actor.dashCd > 0) return;
      actor.dashCd = 0.6;
      actor.dashTimer = 0.22;
      actor.isShielding = false;
      let dirX = overrideDashDirX ?? actor.facing;
      if (overrideDashDirX === undefined) {
        if (actor.isPlayer) {
          const ax = this.input.analogX ?? 0;
          if (Math.abs(ax) > 0.25) dirX = ax > 0 ? 1 : -1;
          else if (this.input.left && !this.input.right) dirX = -1;
          else if (this.input.right && !this.input.left) dirX = 1;
        } else {
          dirX = actor.aiDesiredDirX !== 0 ? Math.sign(actor.aiDesiredDirX) : actor.facing;
        }
      }
      this.spawnAfterimage(actor);
      actor.vel.x = dirX * 22;
      actor.attack = null;
      soundEngine.dash();
      this.spawnBurst(actor.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), actor.def.appearance.auraColor, 10);
      return;
    }

    if (actor.attack) return;
    actor.isShielding = false;

    if (action === 'punch') {
      actor.punchToggle = !actor.punchToggle;
      const kind = actor.punchToggle ? 'punch1' : 'punch2';
      actor.attack = {
        kind,
        damage: this.scaleDamage(actor, actor.def.attacks.puno),
        range: 2.35,
        energyGain: 8,
        knockback: 3.4,
        hitTime: 0.08,
        duration: 0.24,
        elapsed: 0,
        hasTriggered: false,
        isRanged: false,
      };
      soundEngine.punch();
      return;
    }

    if (action === 'kick') {
      const isSweep = actor.isPlayer && this.input.down && actor.grounded;
      actor.attack = {
        kind: isSweep ? 'sweep' : 'kick',
        damage: this.scaleDamage(actor, isSweep ? actor.def.attacks.zancadilla : actor.def.attacks.patada),
        range: isSweep ? 2.65 : 2.75,
        energyGain: 10,
        knockback: isSweep ? 5.6 : 4.8,
        hitTime: 0.11,
        duration: isSweep ? 0.34 : 0.3,
        elapsed: 0,
        hasTriggered: false,
        isRanged: false,
        causesTrip: isSweep,
      };
      soundEngine.kick();
      return;
    }

    if (action === 'specialHit') {
      if (actor.specialHitCd > 0) return;
      actor.specialHitCd = Math.max(0.2, this.rules.specialHitCooldown);
      const ranged = actor.def.attackStyle === 'ranged' || (actor.def.attackStyle === 'hybrid' && actor.pos.distanceTo(target.pos) > 3.1);
      actor.attack = {
        kind: 'specialHit',
        damage: this.scaleDamage(actor, actor.def.attacks.golpeEspecial * 1.3),
        range: 3.3,
        energyGain: 13,
        knockback: 7.5,
        hitTime: 0.14,
        duration: 0.38,
        elapsed: 0,
        hasTriggered: false,
        isRanged: ranged,
      };
      soundEngine.specialHit();
      return;
    }

    if (action === 'paralysis') {
      if (actor.paralysisCd > 0) return;
      actor.paralysisCd = Math.max(1.0, this.rules.paralysisCooldown);
      actor.attack = {
        kind: 'paralysis',
        damage: this.scaleDamage(actor, actor.def.attacks.paralisis),
        range: 3.6,
        energyGain: 6,
        knockback: 1.2,
        hitTime: 0.13,
        duration: 0.36,
        elapsed: 0,
        hasTriggered: false,
        isRanged: true,
        causesParalysis: true,
      };
      soundEngine.paralysis();
    }
  }

  private executePowerMove(
    actor: FighterRuntime,
    _target: FighterRuntime,
    tier: PowerMoveTier,
    allowCancelNormal = false
  ): void {
    if (actor.hp <= 0 || actor.paralyzedTimer > 0 || actor.hitStunTimer > 0) return;
    if (actor.attack) {
      const isAlreadyPower = Boolean(actor.attack.powerLevel && actor.attack.powerLevel > 0);
      if (!allowCancelNormal || isAlreadyPower) return;
      actor.attack = null;
    }
    const cost = this.getPowerCost(tier);
    if (actor.energy < cost) return;

    actor.energy = Math.max(0, actor.energy - cost);
    actor.isShielding = false;

    const powerLevelMap: Record<PowerMoveTier, number> = {
      super: 1,
      especial: 2,
      espectacular: 3,
      desesperacion: 4,
      fatality: 5,
    };
    const pLevel = powerLevelMap[tier];
    const rawAttack = actor.def.attacks[tier];
    const dmg = this.scaleDamage(actor, rawAttack, true);

    actor.attack = {
      kind: tier,
      damage: dmg,
      range: 3.8 + pLevel * 0.6,
      energyGain: 0,
      knockback: 7 + pLevel * 2.2,
      hitTime: tier === 'fatality' ? 0.32 : 0.16,
      duration: tier === 'fatality' ? 0.72 : 0.45 + pLevel * 0.04,
      elapsed: 0,
      hasTriggered: false,
      isRanged: pLevel >= 2 || actor.def.attackStyle !== 'melee',
      powerLevel: pLevel,
    };

    const labels: Record<PowerMoveTier, string> = {
      super: '¡SÚPER!',
      especial: '¡ESPECIAL!',
      espectacular: '¡ESPECTACULAR!',
      desesperacion: '¡DESESPERACIÓN!',
      fatality: '¡FATÁLITY SUPREMO!',
    };
    const colors: Record<PowerMoveTier, string> = {
      super: '#38bdf8',
      especial: '#22c55e',
      espectacular: '#a855f7',
      desesperacion: '#f97316',
      fatality: '#ef4444',
    };

    this.bannerText = labels[tier];
    this.bannerSubtext = `${actor.def.name.toUpperCase()} · ${actor.def.powers[0] || actor.def.weaponLabel}`;
    this.bannerColor = colors[tier];
    this.bannerTimer = tier === 'fatality' ? 1.6 : 0.95;

    if (tier === 'fatality') {
      this.finisherTimer = 0.85;
      this.activeFinisher = `${actor.def.name} — FATÁLITY`;
      soundEngine.fatality();
      this.shakeIntensity = 0.7;
    } else {
      if (tier === 'desesperacion') this.finisherTimer = 0.45;
      soundEngine.powerMove(pLevel);
      this.shakeIntensity = 0.18 + pLevel * 0.08;
    }

    this.spawnRing(actor.pos.clone().setY(0.2), colors[tier], 1.5 + pLevel * 0.4);
    this.spawnBurst(actor.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), colors[tier], 16 + pLevel * 6);
  }

  private loop = (timestamp: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const rawDt = Math.min(0.05, Math.max(0.001, (timestamp - this.lastTimestamp) / 1000));
    this.lastTimestamp = timestamp;

    if (this.paused) {
      this.renderer.render(this.scene, this.camera);
      return;
    }

    // Hitstop micro-freeze for tactile KOF/Tekken/MK impact crunch
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= rawDt;
      this.updateCamera(rawDt);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    const timeScale = this.finisherTimer > 0 ? 0.42 : 1.0;
    const dt = rawDt * timeScale;
    this.elapsed += dt;

    if (this.finisherTimer > 0) {
      this.finisherTimer = Math.max(0, this.finisherTimer - rawDt);
      if (this.finisherTimer === 0) this.activeFinisher = null;
    }

    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - rawDt);
      if (this.bannerTimer === 0 && this.matchStatus === 'fighting') {
        this.bannerText = null;
        this.bannerSubtext = null;
      }
    }

    if (this.itemAlertTimer > 0) {
      this.itemAlertTimer = Math.max(0, this.itemAlertTimer - rawDt);
      if (this.itemAlertTimer === 0) this.itemAlert = null;
    }

    this.builtStage?.update(this.elapsed, dt);

    if (this.matchStatus === 'intro') {
      this.introTimer -= rawDt;
      if (this.introTimer <= 0) {
        this.matchStatus = 'fighting';
        this.bannerText = '¡PELEA!';
        this.bannerSubtext = this.stageDef.ruleLabel;
        this.bannerColor = '#facc15';
        this.bannerTimer = 0.85;
        soundEngine.fightStart();
      }
    } else if (this.matchStatus === 'fighting') {
      this.roundTime = Math.max(0, this.roundTime - dt * 0.75);

      // Update Boss AI & Minion bodyguard AI
      this.updateAI(this.enemy, dt);
      for (const m of this.minions) {
        if (m.hp > 0) this.updateAI(m, dt);
      }

      const playerTarget = this.getNearestLivingEnemy(this.player.pos);
      this.updateFighter(this.player, playerTarget, dt);
      this.updateFighter(this.enemy, this.player, dt);
      this.updateMinions(dt);

      this.resolveSeparation();
      this.updateProjectiles(dt);
      this.updatePickups(dt);

      if (this.roundTime <= 0) {
        // Time-out decision by HP percentage vs Wave Boss
        const pRatio = this.player.hp / this.player.maxHp;
        const eRatio = this.enemy.hp / this.enemy.maxHp;
        this.finishMatch(pRatio >= eRatio);
      }
    } else {
      // Victory / Defeat animation wind-down
      this.endDelayTimer -= rawDt;
      this.updateFighterAnimationOnly(this.player, dt);
      this.updateFighterAnimationOnly(this.enemy, dt);
      for (const m of this.minions) {
        this.updateFighterAnimationOnly(m, dt);
      }
      if (this.endDelayTimer <= 0 && !this.matchEndNotified) {
        this.matchEndNotified = true;
        this.callbacks.onMatchEnd({
          won: this.matchStatus === 'victory',
          scoreDelta: this.score - this.baseScore,
          playerHpPercent: Math.max(0, this.player.hp / this.player.maxHp),
          enemyId: this.enemy.def.id,
        });
      }
    }

    this.updateParticles(dt);
    this.updateCamera(rawDt);
    this.renderer.render(this.scene, this.camera);

    this.hudEmitAccum += rawDt;
    if (this.hudEmitAccum >= 0.033) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  };

  private updateFighterAnimationOnly(f: FighterRuntime, dt: number): void {
    if (f.hp <= 0) {
      f.koTimer += dt;
      f.animState = 'ko';
      f.animProgress = Math.min(1, f.koTimer / 0.7);
    } else if (
      (f.isPlayer && this.matchStatus === 'victory') ||
      (!f.isPlayer && this.matchStatus === 'defeat')
    ) {
      f.animState = 'victory';
      f.animProgress = 0.5;
    } else {
      f.animState = 'idle';
    }
    f.mesh.updateAnimation(f.animState, f.animProgress, this.elapsed, dt, {
      isShielding: false,
      isParalyzed: false,
      isBurning: false,
      isFloating: Boolean(f.def.appearance.isFloating && f.hp > 0),
    });
  }

  private updateFighter(f: FighterRuntime, opponent: FighterRuntime, dt: number): void {
    // Cooldowns & status timers
    f.specialHitCd = Math.max(0, f.specialHitCd - dt);
    f.paralysisCd = Math.max(0, f.paralysisCd - dt);
    f.dashCd = Math.max(0, f.dashCd - dt);
    f.dashTimer = Math.max(0, f.dashTimer - dt);
    f.hitStunTimer = Math.max(0, f.hitStunTimer - dt);
    f.paralyzedTimer = Math.max(0, f.paralyzedTimer - dt);

    if (f.comboResetTimer > 0) {
      f.comboResetTimer -= dt;
      if (f.comboResetTimer <= 0) f.combo = 0;
    }

    // Auto-face opponent unless dashing away
    const dx = opponent.pos.x - f.pos.x;
    if (Math.abs(dx) > 0.25 && f.dashTimer <= 0) {
      f.facing = dx >= 0 ? 1 : -1;
    }
    f.mesh.root.rotation.y = f.facing > 0 ? Math.PI / 2 : -Math.PI / 2;

    // Movement speed derived from fighter's Speed stat + stage modifier
    const baseMoveSpeed = (4.6 + Math.min(f.def.stats.speed, 260) * 0.015) * this.stageDef.physics.moveSpeedMultiplier;

    let moveX = 0;
    let moveZ = 0;
    const canAct = f.paralyzedTimer <= 0 && f.hitStunTimer <= 0 && !f.attack;

    if (f.isPlayer) {
      f.isShielding = this.input.shield && canAct && f.dashTimer <= 0;
      if (canAct && !f.isShielding && f.dashTimer <= 0) {
        const ax = this.input.analogX ?? 0;
        const az = this.input.analogZ ?? 0;
        if (Math.abs(ax) > 0.08 || Math.abs(az) > 0.08) {
          moveX = THREE.MathUtils.clamp(ax, -1, 1);
          moveZ = THREE.MathUtils.clamp(az, -1, 1);
        } else {
          if (this.input.left) moveX -= 1;
          if (this.input.right) moveX += 1;
          if (this.input.up) moveZ -= 1;
          if (this.input.down) moveZ += 1;
        }
      }
    } else {
      f.isShielding = f.aiShieldTimer > 0 && canAct && f.dashTimer <= 0;
      if (canAct && !f.isShielding && f.dashTimer <= 0) {
        moveX = f.aiDesiredDirX;
        moveZ = f.aiDesiredDirZ;
      }
    }

    if (f.dashTimer > 0) {
      // Maintain rapid dash velocity
      f.vel.x *= Math.pow(0.15, dt);
    } else if (f.hitStunTimer > 0) {
      f.vel.x *= Math.pow(0.05, dt);
      f.vel.z *= Math.pow(0.05, dt);
    } else {
      f.vel.x = THREE.MathUtils.lerp(f.vel.x, moveX * baseMoveSpeed, Math.min(1, dt * 15));
      f.vel.z = THREE.MathUtils.lerp(f.vel.z, moveZ * baseMoveSpeed * 0.72, Math.min(1, dt * 15));
    }

    // Gravity (modified by Stage Physics — Omnyr's Heaven = 0.24x Zero-G!)
    const gravity = 28 * this.stageDef.physics.gravityMultiplier;
    if (!f.grounded || f.vel.y > 0) {
      f.vel.y -= gravity * dt;
    }

    f.pos.addScaledVector(f.vel, dt);

    // Floor collision
    if (f.pos.y <= 0) {
      f.pos.y = 0;
      f.vel.y = 0;
      f.grounded = true;
    } else {
      f.grounded = false;
    }

    // Arena boundary clamp
    const rx = this.stageDef.physics.arenaRadiusX;
    const rz = this.stageDef.physics.arenaRadiusZ;
    f.pos.x = THREE.MathUtils.clamp(f.pos.x, -rx, rx);
    f.pos.z = THREE.MathUtils.clamp(f.pos.z, -rz, rz);

    // =========================================================================
    // UNIQUE STAGE RULE: BURNING FLOOR (INFIERNO DE MALVER)
    // Quienes no soporten el fuego deben saltar cada 2 segundos al menos!
    // =========================================================================
    if (this.stageDef.physics.burningFloor && !f.def.fireImmune) {
      if (f.grounded) {
        f.groundBurnTimer += dt;
        if (f.groundBurnTimer >= this.stageDef.physics.floorBurnInterval) {
          f.isBurning = true;
          f.burnTickAccum += dt;
          if (f.burnTickAccum >= 0.55) {
            f.burnTickAccum = 0;
            this.applyEnvironmentBurn(f, this.stageDef.physics.floorBurnDamage);
          }
        }
      } else {
        f.groundBurnTimer = 0;
        f.burnTickAccum = 0;
        f.isBurning = false;
      }
    } else {
      f.groundBurnTimer = 0;
      f.isBurning = false;
    }

    // Active attack execution & hitframe check
    if (f.attack) {
      f.attack.elapsed += dt;
      if (!f.attack.hasTriggered && f.attack.elapsed >= f.attack.hitTime) {
        f.attack.hasTriggered = true;
        this.resolveAttackHit(f, opponent, f.attack);
      }
      if (f.attack.elapsed >= f.attack.duration) {
        f.attack = null;
      }
    }

    // Choose procedural animation state
    if (f.hitStunTimer > 0) {
      f.animState = 'hit';
      f.animProgress = 1 - f.hitStunTimer / 0.35;
    } else if (f.attack) {
      const k = f.attack.kind;
      f.animState =
        k === 'super' || k === 'especial' || k === 'espectacular' || k === 'desesperacion' || k === 'fatality'
          ? 'power'
          : k;
      f.animProgress = f.attack.elapsed / f.attack.duration;
    } else if (f.dashTimer > 0) {
      f.animState = 'dash';
      f.animProgress = 0.5;
    } else if (f.isShielding) {
      f.animState = 'shield';
      f.animProgress = 0.5;
    } else if (!f.grounded) {
      f.animState = 'jump';
      f.animProgress = 0.5;
    } else if (Math.hypot(f.vel.x, f.vel.z) > 0.7) {
      f.animState = 'walk';
      f.animProgress = 0.5;
    } else {
      f.animState = 'idle';
      f.animProgress = 0;
    }

    f.mesh.root.position.copy(f.pos);
    f.mesh.updateAnimation(f.animState, f.animProgress, this.elapsed, dt, {
      isShielding: f.isShielding,
      isParalyzed: f.paralyzedTimer > 0,
      isBurning: f.isBurning,
      isFloating: Boolean(f.def.appearance.isFloating),
    });
  }

  private updateMinions(dt: number): void {
    if (!this.isHordeMode) return;

    let aliveCount = 0;
    for (let i = this.minions.length - 1; i >= 0; i--) {
      const m = this.minions[i];
      if (m.hp > 0) {
        aliveCount++;
        this.updateFighter(m, this.player, dt);
      } else {
        m.koTimer += dt;
        m.animState = 'ko';
        m.animProgress = Math.min(1, m.koTimer / 0.6);
        m.mesh.updateAnimation(m.animState, m.animProgress, this.elapsed, dt, {
          isShielding: false,
          isParalyzed: false,
          isBurning: false,
          isFloating: false,
        });
        if (m.koTimer > 1.15) {
          this.scene.remove(m.mesh.root);
          this.minions.splice(i, 1);
        }
      }
    }

    // Horde reinforcements: while Wave Boss is alive, fallen bodyguards get replaced periodically!
    if (this.enemy.hp > 0 && this.minionPool.length > 0 && aliveCount < this.maxConcurrentMinions) {
      this.reinforcementTimer -= dt;
      if (this.reinforcementTimer <= 0) {
        this.reinforcementTimer = Math.max(4.5, 8.0 - this.waveOrStage * 0.45);
        const randomDef = this.minionPool[Math.floor(Math.random() * this.minionPool.length)];
        this.spawnMinion(randomDef, aliveCount, this.maxConcurrentMinions, true);
      }
    }
  }

  private resolveAttackHit(attacker: FighterRuntime, defender: FighterRuntime, atk: ActiveAttack): void {
    const color =
      atk.causesParalysis
        ? '#fde047'
        : atk.powerLevel === 5
          ? '#ef4444'
          : atk.powerLevel === 4
            ? '#f97316'
            : atk.powerLevel === 3
              ? '#a855f7'
              : attacker.def.appearance.auraColor;

    // Fatality unleashes an unstoppable sky pillar + AoE shockwave in horde mode!
    if (atk.kind === 'fatality') {
      const primary = attacker.isPlayer && this.enemy.hp > 0 ? this.enemy : defender;
      const pillarPos = primary.pos.clone();
      this.spawnFatalityPillar(pillarPos, color);
      this.applyDamage(attacker, primary, atk.damage, atk.knockback, 0, false, true, 5, color);
      if (attacker.isPlayer) {
        for (const m of this.minions) {
          if (m.hp > 0 && m.pos.distanceTo(pillarPos) < 5.5) {
            this.applyDamage(attacker, m, Math.round(atk.damage * 0.75), atk.knockback, 0, false, true, 5, color);
          }
        }
      }
      return;
    }

    if (atk.isRanged) {
      const spawnPos = attacker.pos.clone().add(new THREE.Vector3(attacker.facing * 0.9, 1.25, 0));
      const toTarget = defender.pos.clone().add(new THREE.Vector3(0, 1.15, 0)).sub(spawnPos);
      const dir = toTarget.lengthSq() > 0.01 ? toTarget.normalize() : new THREE.Vector3(attacker.facing, 0, 0);
      const speed = atk.causesParalysis ? 16 : 18 + (atk.powerLevel ?? 0) * 2.5;
      const radius = 0.28 + (atk.powerLevel ?? 0) * 0.14;

      const projMesh = new THREE.Mesh(
        new THREE.IcosahedronGeometry(radius, 1),
        new THREE.MeshBasicMaterial({ color })
      );
      projMesh.position.copy(spawnPos);
      this.scene.add(projMesh);

      this.projectiles.push({
        mesh: projMesh,
        pos: spawnPos,
        vel: dir.multiplyScalar(speed),
        owner: attacker,
        ownerIsPlayer: attacker.isPlayer,
        damage: atk.damage,
        energyGain: atk.energyGain,
        knockback: atk.knockback,
        causesParalysis: Boolean(atk.causesParalysis),
        color,
        life: 1.6,
        radius: radius + 0.55,
        powerLevel: atk.powerLevel ?? 0,
      });
      return;
    }

    // Melee hit detection in 3D space (Player cleaves all enemies within melee reach!)
    const targets = attacker.isPlayer ? this.getLivingEnemies() : [this.player];
    for (const t of targets) {
      if (t.hp <= 0) continue;
      const dx = t.pos.x - attacker.pos.x;
      const dz = Math.abs(t.pos.z - attacker.pos.z);
      const dy = Math.abs(t.pos.y - attacker.pos.y);
      const inFront = dx * attacker.facing >= -0.65;
      if (inFront && Math.abs(dx) <= atk.range && dz <= 1.85 && dy <= 2.3) {
        this.applyDamage(
          attacker,
          t,
          atk.damage,
          atk.knockback,
          atk.energyGain,
          Boolean(atk.causesParalysis),
          Boolean(atk.causesTrip),
          atk.powerLevel ?? 0,
          color
        );
      }
    }
  }

  private applyDamage(
    attacker: FighterRuntime,
    defender: FighterRuntime,
    rawDamage: number,
    knockback: number,
    energyGain: number,
    causesParalysis: boolean,
    causesLaunchOrTrip: boolean,
    powerLevel: number,
    vfxColor: string
  ): void {
    if (defender.hp <= 0) return;

    let finalDamage = rawDamage;
    const blocked = defender.isShielding && defender.paralyzedTimer <= 0 && powerLevel < 5;

    if (blocked) {
      // Exact rule: El daño recibido con escudo depende de su resistencia %!
      const mitigation = Math.min(0.86, 0.25 + defender.def.stats.resistance * 0.0042);
      finalDamage = Math.max(1, Math.round(rawDamage * (1 - mitigation)));
      soundEngine.block();
      this.spawnRing(defender.pos.clone().add(new THREE.Vector3(0, 1.15, 0)), '#38bdf8', 1.15);
      defender.vel.x = attacker.facing * knockback * 0.45;
      this.hitstopTimer = 0.03;
    } else {
      defender.mesh.triggerHitFlash();
      defender.hitStunTimer = Math.min(0.55, 0.19 + powerLevel * 0.06);
      defender.attack = null;
      defender.vel.x = attacker.facing * knockback;
      if (causesLaunchOrTrip || powerLevel >= 3) {
        defender.vel.y = Math.max(defender.vel.y, 4.5 + powerLevel * 0.9);
        defender.grounded = false;
      }

      if (causesParalysis) {
        defender.paralyzedTimer = Math.max(0.2, this.rules.paralysisDuration);
        soundEngine.paralysis();
        this.spawnRing(defender.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), '#fde047', 1.6);
      }

      // Build combo & energy on hits
      attacker.combo += 1;
      attacker.comboResetTimer = 2.4;
      if (energyGain > 0) {
        attacker.energy = Math.min(100, attacker.energy + energyGain * this.rules.energyGainMultiplier);
      }
      // Defender also gains tiny comeback energy
      defender.energy = Math.min(100, defender.energy + 3);

      // Score reward for player hits + combo multiplier
      if (attacker.isPlayer) {
        this.score += Math.round(finalDamage * (8 + attacker.combo * 3) + powerLevel * 120);
      }

      this.hitstopTimer = powerLevel >= 5 ? 0.16 : powerLevel >= 2 ? 0.075 : 0.038;
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.12 + powerLevel * 0.11);
      this.spawnBurst(defender.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), vfxColor, 14 + powerLevel * 6);
    }

    defender.hp = Math.max(0, defender.hp - finalDamage);

    if (defender.hp <= 0 && this.matchStatus === 'fighting') {
      if (defender.isMinion) {
        this.handleMinionDefeated(defender);
      } else if (defender.isPlayer) {
        this.finishMatch(false);
      } else {
        // Wave Boss / Main Enemy defeated -> Wave cleared!
        this.finishMatch(true);
      }
    }
  }

  private handleMinionDefeated(minion: FighterRuntime): void {
    this.minionsDefeated += 1;
    this.score += 350;
    this.player.energy = Math.min(100, this.player.energy + 12);
    minion.attack = null;
    minion.isShielding = false;
    minion.paralyzedTimer = 0;
    soundEngine.specialHit();
    this.spawnRing(minion.pos.clone().setY(0.15), '#f59e0b', 1.8);
    this.spawnBurst(minion.pos.clone().setY(1.0), minion.def.appearance.auraColor, 20);
    this.showItemAlert(`Secuaz ${minion.def.name} eliminado (+350 pts, +12% EN)`);
  }

  private applyEnvironmentBurn(target: FighterRuntime, dmg: number): void {
    if (target.hp <= 0) return;
    target.hp = Math.max(0, target.hp - dmg);
    target.mesh.triggerHitFlash();
    soundEngine.burn();
    this.spawnBurst(target.pos.clone().add(new THREE.Vector3(0, 0.3, 0)), '#f97316', 10);
    if (target.isPlayer) {
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.14);
      this.showItemAlert('¡EL SUELO ARDE! ¡SALTA PARA NO QUEMARTE!');
    }
    if (target.hp <= 0 && this.matchStatus === 'fighting') {
      if (target.isMinion) {
        this.handleMinionDefeated(target);
      } else if (target.isPlayer) {
        this.finishMatch(false);
      } else {
        this.finishMatch(true);
      }
    }
  }

  private finishMatch(playerWon: boolean): void {
    this.matchStatus = playerWon ? 'victory' : 'defeat';
    this.endDelayTimer = 2.1;
    soundEngine.ko();
    this.shakeIntensity = 0.65;
    this.hitstopTimer = 0.16;

    if (playerWon) {
      // Knock out any remaining bodyguard minions dramatically when Wave Boss falls!
      for (const m of this.minions) {
        if (m.hp > 0) {
          m.hp = 0;
          m.attack = null;
          this.spawnBurst(m.pos.clone().setY(1.1), '#facc15', 16);
        }
      }

      const hpBonus = Math.round((this.player.hp / this.player.maxHp) * 1000);
      const bossBonus = this.isHordeMode
        ? 1400 + this.waveOrStage * 250
        : this.enemy.def.role === 'maestro'
          ? 1800
          : 750;
      this.score += hpBonus + bossBonus;
      this.bannerText = this.isHordeMode ? `¡OLEADA ${this.waveOrStage} SUPERADA!` : '¡K.O. — VICTORIA!';
      this.bannerSubtext = this.isHordeMode
        ? `JEFE ${this.enemy.def.name.toUpperCase()} DERROTADO · ${this.minionsDefeated} SECUACES CAÍDOS`
        : this.enemy.def.role === 'maestro'
          ? `MAESTRO ${this.enemy.def.name.toUpperCase()} DERROTADO`
          : `+${hpBonus + bossBonus} PTS DE COMBATE`;
      this.bannerColor = '#facc15';
    } else {
      this.bannerText = 'DERROTA';
      this.bannerSubtext = this.isHordeMode
        ? `LA HORDA DE ${this.enemy.def.name.toUpperCase()} TE SUPERÓ`
        : `${this.enemy.def.name.toUpperCase()} DOMINA LA ARENA`;
      this.bannerColor = '#ef4444';
    }
    this.bannerTimer = 3.0;
    this.emitHud();
  }

  private resolveSeparation(): void {
    const fighters = [this.player, ...this.getLivingEnemies()];
    const minDist = 1.2;
    for (let i = 0; i < fighters.length; i++) {
      for (let j = i + 1; j < fighters.length; j++) {
        const a = fighters[i];
        const b = fighters[j];
        const dx = b.pos.x - a.pos.x;
        const dz = b.pos.z - a.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < minDist && Math.abs(b.pos.y - a.pos.y) < 1.5) {
          const push = (minDist - dist) * 0.5;
          const nx = dist > 0.01 ? dx / dist : 1;
          const nz = dist > 0.01 ? dz / dist : 0;
          a.pos.x -= nx * push;
          b.pos.x += nx * push;
          a.pos.z -= nz * push * 0.6;
          b.pos.z += nz * push * 0.6;
        }
      }
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);
      p.mesh.rotation.x += dt * 10;
      p.mesh.rotation.y += dt * 12;

      const targets = p.ownerIsPlayer ? this.getLivingEnemies() : [this.player];
      let hit = false;
      for (const target of targets) {
        if (target.hp <= 0) continue;
        const targetCenter = target.pos.clone().add(new THREE.Vector3(0, 1.1, 0));
        if (p.pos.distanceTo(targetCenter) <= p.radius) {
          this.applyDamage(
            p.owner,
            target,
            p.damage,
            p.knockback,
            p.energyGain,
            p.causesParalysis,
            p.powerLevel >= 3,
            p.powerLevel,
            p.color
          );
          hit = true;
          break;
        }
      }

      if (hit || p.life <= 0) {
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updatePickups(dt: number): void {
    this.pickupSpawnTimer -= dt;
    if (this.pickupSpawnTimer <= 0 && this.pickups.length < 2) {
      const baseInterval = Math.max(2.0, this.rules.pickupSpawnInterval);
      this.pickupSpawnTimer = this.isHordeMode
        ? baseInterval * 0.78 + Math.random() * 2.5
        : baseInterval + Math.random() * 3.5;
      this.spawnArenaPickup();
    }

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const item = this.pickups[i];
      item.life -= dt;
      item.group.rotation.y += dt * 2.8;
      item.group.position.y = 0.85 + Math.sin(this.elapsed * 4.5 + i) * 0.22;

      // Player and Boss can collect arena items (minions don't steal pickups)
      const fighters = [this.player, this.enemy];
      let collected = false;
      for (const f of fighters) {
        if (f.hp <= 0) continue;
        const dist = Math.hypot(f.pos.x - item.pos.x, f.pos.z - item.pos.z);
        if (dist < 1.35 && f.pos.y < 2.2) {
          collected = true;
          soundEngine.pickup();
          if (item.type === 'energy') {
            f.energy = Math.min(100, f.energy + 30);
            this.spawnBurst(item.pos.clone().setY(1.0), '#38bdf8', 18);
            this.showItemAlert(`${f.def.name} obtuvo +30% ENERGÍA`);
          } else {
            const heal = Math.round(f.maxHp * 0.24);
            f.hp = Math.min(f.maxHp, f.hp + heal);
            this.spawnBurst(item.pos.clone().setY(1.0), '#22c55e', 18);
            this.showItemAlert(`${f.def.name} recuperó +${heal} VIDA`);
          }
          if (f.isPlayer) this.score += 250;
          break;
        }
      }

      if (collected || item.life <= 0) {
        this.scene.remove(item.group);
        this.pickups.splice(i, 1);
      }
    }
  }

  private spawnArenaPickup(): void {
    const type: 'energy' | 'health' = Math.random() < 0.56 ? 'energy' : 'health';
    const color = type === 'energy' ? '#38bdf8' : '#22c55e';
    const group = new THREE.Group();

    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.75,
        roughness: 0.2,
        metalness: 0.5,
      })
    );
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.04, 8, 24),
      new THREE.MeshBasicMaterial({ color })
    );
    halo.rotation.x = Math.PI / 2;

    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.35, 6.5, 12, 1, true),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
    );
    beam.position.y = 2.4;

    group.add(core, halo, beam);
    const x = (Math.random() - 0.5) * (this.stageDef.physics.arenaRadiusX * 1.3);
    const z = (Math.random() - 0.5) * (this.stageDef.physics.arenaRadiusZ * 1.1);
    const pos = new THREE.Vector3(x, 0.85, z);
    group.position.copy(pos);
    this.scene.add(group);

    this.pickups.push({ type, group, pos, life: 13 });
    this.showItemAlert(type === 'energy' ? '¡Apareció un ORBE DE ENERGÍA!' : '¡Apareció un CRISTAL DE VIDA!');
  }

  private showItemAlert(msg: string): void {
    this.itemAlert = msg;
    this.itemAlertTimer = 2.2;
  }

  private updateAI(ai: FighterRuntime, dt: number): void {
    const pl = this.player;
    const prof = ai.def.aiProfile;

    ai.aiShieldTimer = Math.max(0, ai.aiShieldTimer - dt);
    ai.aiThinkTimer -= dt;

    // On burning floor, non-immune AI smartly jumps before 2 seconds!
    if (
      this.stageDef.physics.burningFloor &&
      !ai.def.fireImmune &&
      ai.def.canJump &&
      ai.grounded &&
      ai.groundBurnTimer > 1.35
    ) {
      this.executeFighterAction(ai, pl, 'jump');
    }

    if (ai.aiThinkTimer > 0) return;

    // Minions react slightly slower than the Wave Boss so fighting a horde stays readable & fair
    ai.aiThinkTimer = ai.isMinion
      ? 0.28 + Math.random() * 0.22
      : Math.max(0.14, 0.36 - ai.def.level * 0.02);

    const dx = pl.pos.x - ai.pos.x;
    const dz = pl.pos.z - ai.pos.z;
    const dist = Math.hypot(dx, dz);

    if (ai.isMinion) {
      // Bodyguard behavior: intercept between Player and Wave Boss, or flank player!
      const boss = this.enemy;
      const interceptX = pl.pos.x + (boss.pos.x - pl.pos.x) * 0.32;
      const interceptZ = THREE.MathUtils.clamp(
        pl.pos.z + Math.sin(ai.flankAngle) * 1.4,
        -this.stageDef.physics.arenaRadiusZ + 0.5,
        this.stageDef.physics.arenaRadiusZ - 0.5
      );
      const goalX = dist > 3.2 ? interceptX : pl.pos.x - Math.sign(dx || 1) * 1.65;
      const goalZ = dist > 3.2 ? interceptZ : pl.pos.z + Math.sign(ai.flankAngle) * 0.45;
      const gdx = goalX - ai.pos.x;
      const gdz = goalZ - ai.pos.z;

      ai.aiDesiredDirX = Math.abs(gdx) > 0.35 ? Math.sign(gdx) * 0.88 : 0;
      ai.aiDesiredDirZ = Math.abs(gdz) > 0.35 ? Math.sign(gdz) * 0.72 : 0;
    } else if (this.pickups.length > 0 && dist > 3.2) {
      // Boss opportunistic pickup chase
      const p = this.pickups[0];
      ai.aiDesiredDirX = Math.sign(p.pos.x - ai.pos.x);
      ai.aiDesiredDirZ = Math.sign(p.pos.z - ai.pos.z);
    } else if (dist > 2.4) {
      ai.aiDesiredDirX = Math.sign(dx);
      ai.aiDesiredDirZ = Math.abs(dz) > 0.6 ? Math.sign(dz) * 0.7 : 0;
    } else if (dist < 1.5) {
      ai.aiDesiredDirX = -Math.sign(dx) * 0.5;
      ai.aiDesiredDirZ = (Math.random() - 0.5) * 1.1;
    } else {
      ai.aiDesiredDirX = 0;
      ai.aiDesiredDirZ = (Math.random() - 0.5) * 0.6;
    }

    // Defensive reaction if player is mid-attack nearby
    if (pl.attack && dist < 3.4 && Math.random() < prof.shieldRate * (ai.isMinion ? 0.35 : 0.65)) {
      ai.aiShieldTimer = 0.38;
      return;
    }

    // Power moves: only Bosses/Main enemies unleash high-tier powers; minions occasionally use Súper
    if (!ai.isMinion) {
      if (ai.energy >= 100 && Math.random() < 0.32) {
        this.executePowerMove(ai, pl, 'fatality');
        return;
      }
      if (ai.energy >= 70 && Math.random() < 0.25 * prof.specialRate) {
        this.executePowerMove(ai, pl, 'desesperacion');
        return;
      }
      if (ai.energy >= 50 && Math.random() < 0.28 * prof.specialRate) {
        this.executePowerMove(ai, pl, 'espectacular');
        return;
      }
      if (ai.energy >= 30 && dist < 7.5 && Math.random() < 0.32 * prof.specialRate) {
        this.executePowerMove(ai, pl, 'especial');
        return;
      }
    }
    if (ai.energy >= 10 && dist < 4.5 && Math.random() < (ai.isMinion ? 0.1 : 0.25) * prof.specialRate) {
      this.executePowerMove(ai, pl, 'super');
      return;
    }

    // Paralysis attempt (Bosses mainly)
    if (!ai.isMinion && ai.paralysisCd <= 0 && dist < 7.0 && Math.random() < 0.16 * prof.specialRate) {
      this.executeFighterAction(ai, pl, 'paralysis');
      return;
    }

    // Dash closer or evade
    if (ai.dashCd <= 0 && dist > 4.8 && Math.random() < prof.dashRate * (ai.isMinion ? 0.28 : 0.45)) {
      this.executeFighterAction(ai, pl, 'dash');
      return;
    }

    // Jump occasionally (except Omnyr & Malver!)
    if (ai.def.canJump && ai.grounded && Math.random() < prof.jumpRate * 0.16) {
      this.executeFighterAction(ai, pl, 'jump');
    }

    // Special hit at mid/close range
    if (
      ai.specialHitCd <= 0 &&
      dist < (ai.def.attackStyle === 'ranged' ? 8.5 : 3.4) &&
      Math.random() < prof.specialRate * (ai.isMinion ? 0.22 : 0.5)
    ) {
      this.executeFighterAction(ai, pl, 'specialHit');
      return;
    }

    // Melee attacks when close
    if (dist < 2.75 && Math.random() < prof.aggression * (ai.isMinion ? 0.5 : 0.78)) {
      this.executeFighterAction(ai, pl, Math.random() < 0.55 ? 'punch' : 'kick');
    }
  }

  private spawnBurst(origin: THREE.Vector3, color: string, count: number): void {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.sharedSphereGeo, mat.clone());
      m.position.copy(origin);
      m.scale.setScalar(0.45 + Math.random() * 0.7);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 11,
          2 + Math.random() * 7,
          (Math.random() - 0.5) * 9
        ),
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        scaleSpeed: -1.6,
        gravity: 14,
      });
    }
  }

  private spawnRing(origin: THREE.Vector3, color: string, targetScale: number): void {
    const mat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const ring = new THREE.Mesh(this.sharedRingGeo, mat);
    ring.position.copy(origin);
    ring.rotation.x = -Math.PI / 2;
    this.scene.add(ring);
    this.particles.push({
      mesh: ring,
      vel: new THREE.Vector3(0, 0.3, 0),
      life: 0.32,
      maxLife: 0.32,
      scaleSpeed: targetScale * 5.2,
      gravity: 0,
    });
  }

  private spawnAfterimage(actor: FighterRuntime): void {
    const ghost = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.38, 1.15, 4, 8),
      new THREE.MeshBasicMaterial({
        color: actor.def.appearance.auraColor,
        transparent: true,
        opacity: 0.55,
      })
    );
    ghost.position.copy(actor.pos).add(new THREE.Vector3(0, 1.05, 0));
    this.scene.add(ghost);
    this.particles.push({
      mesh: ghost,
      vel: new THREE.Vector3(0, 0, 0),
      life: 0.28,
      maxLife: 0.28,
      scaleSpeed: -0.4,
      gravity: 0,
    });
  }

  private spawnFatalityPillar(pos: THREE.Vector3, color: string): void {
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 2.2, 18, 16, 1, true),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
    );
    pillar.position.set(pos.x, 9, pos.z);
    this.scene.add(pillar);
    this.particles.push({
      mesh: pillar,
      vel: new THREE.Vector3(0, 0, 0),
      life: 0.65,
      maxLife: 0.65,
      scaleSpeed: 1.8,
      gravity: 0,
    });
    this.spawnRing(pos.clone().setY(0.15), color, 4.5);
    this.spawnBurst(pos.clone().setY(1.4), color, 34);
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const nextScale = Math.max(0.05, p.mesh.scale.x + p.scaleSpeed * dt);
      p.mesh.scale.setScalar(nextScale);
      const mat = p.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0, p.life / p.maxLife);
    }
  }

  private updateCamera(rawDt: number): void {
    const focus = this.isHordeMode ? this.getNearestLivingEnemy(this.player.pos) : this.enemy;
    const midX = this.isHordeMode
      ? this.player.pos.x * 0.55 + this.enemy.pos.x * 0.25 + focus.pos.x * 0.2
      : (this.player.pos.x + this.enemy.pos.x) * 0.5;
    const midY = Math.max(1.5, (this.player.pos.y + focus.pos.y) * 0.5 + 1.5);
    const midZ = (this.player.pos.z + focus.pos.z) * 0.5;
    const dist = Math.max(
      this.player.pos.distanceTo(focus.pos),
      this.isHordeMode ? this.player.pos.distanceTo(this.enemy.pos) * 0.85 : 0
    );

    const desiredZ = this.finisherTimer > 0
      ? 8.2
      : THREE.MathUtils.clamp((this.isHordeMode ? 11.2 : 9.2) + dist * 0.65, 9.8, 18.2);
    const desiredY = this.finisherTimer > 0 ? midY + 1.8 : midY + (this.isHordeMode ? 2.9 : 2.3) + dist * 0.08;

    const targetPos = new THREE.Vector3(midX, desiredY, midZ + desiredZ);
    this.camera.position.lerp(targetPos, Math.min(1, rawDt * 6.5));

    if (this.shakeIntensity > 0.005) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity * 1.4;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity * 1.4;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - rawDt * 2.4);
    }

    this.camera.lookAt(midX, midY, midZ);
  }

  private toHudFighter(f: FighterRuntime): FighterHudSnapshot {
    return {
      id: f.def.id,
      name: f.def.name,
      faction: f.def.faction,
      role: f.def.role,
      level: f.def.level,
      facing: f.facing,
      hp: Math.ceil(f.hp),
      maxHp: f.maxHp,
      energy: Math.round(f.energy),
      combo: f.combo,
      isShielding: f.isShielding,
      isParalyzed: f.paralyzedTimer > 0,
      paralyzedTimer: Number(f.paralyzedTimer.toFixed(1)),
      specialHitCd: Number(f.specialHitCd.toFixed(1)),
      paralysisCd: Number(f.paralysisCd.toFixed(1)),
      dashCd: Number(f.dashCd.toFixed(1)),
      groundBurnTimer: Number(f.groundBurnTimer.toFixed(2)),
      isBurning: f.isBurning,
      canJump: f.def.canJump,
      fireImmune: f.def.fireImmune,
      resistance: f.def.stats.resistance,
    };
  }

  private emitHud(): void {
    this.callbacks.onHudUpdate({
      player: this.toHudFighter(this.player),
      enemy: this.toHudFighter(this.enemy),
      isHordeMode: this.isHordeMode,
      minions: this.minions
        .filter((m) => m.hp > 0)
        .map((m) => ({
          uid: m.uid,
          name: m.def.name,
          faction: m.def.faction,
          hp: Math.ceil(m.hp),
          maxHp: m.maxHp,
          isParalyzed: m.paralyzedTimer > 0,
        })),
      minionsDefeated: this.minionsDefeated,
      score: this.score,
      roundTime: Math.ceil(this.roundTime),
      stageName: this.stageDef.name,
      stageRuleLabel: this.stageDef.ruleLabel,
      stageBurningFloor: this.stageDef.physics.burningFloor,
      stageZeroG: this.stageDef.physics.gravityMultiplier < 0.4,
      waveOrStage: this.waveOrStage,
      totalAdventureStages: this.totalAdventureStages,
      bannerText: this.bannerText,
      bannerSubtext: this.bannerSubtext,
      bannerColor: this.bannerColor,
      itemAlert: this.itemAlert,
      matchStatus: this.matchStatus,
      activeFinisher: this.activeFinisher,
    });
  }

  public dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();
    this.renderer.dispose();
  }
}
