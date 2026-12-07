import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpCircle,
  Award,
  Check,
  Crown,
  Keyboard,
  Maximize,
  Minimize,
  Move,
  Play,
  RotateCcw,
  Settings,
  Trophy,
  UserPlus,
} from 'lucide-react';
import { AdminLoginModal } from './components/AdminLoginModal';
import { AdminPanelModal } from './components/AdminPanelModal';
import { BattleHud } from './components/BattleHud';
import { ControlsModal } from './components/ControlsModal';
import { HighScoresModal } from './components/HighScoresModal';
import { AccountModalTab, PlayerAccountModal } from './components/PlayerAccountModal';
import { RosterSelector } from './components/RosterSelector';
import { StartScreen } from './components/StartScreen';
import { isFighterUnlocked } from './data/characters';
import { FightEngine3D, InputState } from './engine/FightEngine3D';
import { soundEngine } from './engine/SoundEngine';
import {
  AchievementDefinition,
  GameConfig,
  GameMode,
  HighScoreEntry,
  HudLayoutConfig,
  KeyBindings,
  MatchHudSnapshot,
  PowerMoveTier,
  SaveProgress,
  UserAccount,
} from './types/game';
import {
  applyFighterUpgrades,
  evaluateUserAchievements,
  getTitleCombatRewardPoints,
  getTitleUnlockPoints,
  isAdminSessionActive,
  loadActiveUserAccount,
  logoutAdminSession,
  logoutUserAccount,
  saveUserAccount,
} from './utils/accounts';
import { ComboInputBuffer, RawInputToken } from './utils/combos';
import { isFullscreenActive, toggleFullscreen } from './utils/fullscreen';
import {
  findFighter,
  findStage,
  getTitleForScoreFromList,
  loadGameConfig,
  saveGameConfig,
} from './utils/gameConfig';
import {
  addHighScore,
  clearHighScores,
  deleteHighScore,
  loadHighScores,
  loadHudLayout,
  loadKeyBindings,
  loadLastGuestName,
  loadProgress,
  resetProgress,
  saveHudLayout,
  saveKeyBindings,
  saveLastGuestName,
  saveProgress,
} from './utils/storage';

type Screen = 'menu' | 'roster' | 'battle';

interface ActiveMatchConfig {
  matchKey: number;
  mode: GameMode;
  playerId: string;
  enemyId: string;
  minionIds?: string[];
  stageId: string;
  stageOrWaveIndex: number; // 1-based
  scoreCarry: number;
  playerHpCarryRatio: number;
}

interface MatchOutcome {
  won: boolean;
  finalScore: number;
  scoreDelta: number;
  playerHpPercent: number;
  playerId: string;
  enemyId: string;
  newlyUnlockedNames: string[];
  hasNextStage: boolean;
  campaignComplete: boolean;
  pointsAwarded: number;
  newlyUnlockedAchievements: AchievementDefinition[];
  autoSavedForRegistered: boolean;
}

export function App() {
  const [screen, setScreen] = useState<Screen>('menu');
  const [mode, setMode] = useState<GameMode>('adventure');
  const [config, setConfig] = useState<GameConfig>(() => loadGameConfig());
  const [guestProgress, setGuestProgress] = useState<SaveProgress>(() => loadProgress());
  const [activeAccount, setActiveAccount] = useState<UserAccount | null>(() =>
    loadActiveUserAccount()
  );
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(() =>
    isAdminSessionActive()
  );

  const [bindings, setBindings] = useState<KeyBindings>(() => loadKeyBindings());
  const [highScores, setHighScores] = useState<HighScoreEntry[]>(() => loadHighScores());

  const [selectedPlayerId, setSelectedPlayerId] = useState<string>('caserfin');
  const [selectedEnemyId, setSelectedEnemyId] = useState<string>('amel');
  const [selectedStageId, setSelectedStageId] = useState<string>('earth-dojo');

  const [hudLayout, setHudLayout] = useState<HudLayoutConfig>(() => loadHudLayout());
  const [editingHud, setEditingHud] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => isFullscreenActive());

  const [showControlsModal, setShowControlsModal] = useState(false);
  const [showHighScoresModal, setShowHighScoresModal] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [showAdminLoginModal, setShowAdminLoginModal] = useState(false);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [accountModalTab, setAccountModalTab] = useState<AccountModalTab>('profile');
  const [accountModalFighterId, setAccountModalFighterId] = useState<string | undefined>(undefined);

  const [guestNameInput, setGuestNameInput] = useState<string>(() => loadLastGuestName());
  const [visitorScoreSaved, setVisitorScoreSaved] = useState(false);

  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [showTouchControls, setShowTouchControls] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth < 860;
  });

  const [matchConfig, setMatchConfig] = useState<ActiveMatchConfig | null>(null);
  const [hud, setHud] = useState<MatchHudSnapshot | null>(null);
  const [outcome, setOutcome] = useState<MatchOutcome | null>(null);

  // Effective progress: uses registered account progress if logged in, otherwise visitor progress.
  // Modo Creador is strictly restricted to authenticated Administrators!
  const progress: SaveProgress = useMemo(() => {
    const raw = activeAccount ? activeAccount.progress : guestProgress;
    return {
      ...raw,
      creatorUnlockAll: isAdminAuthenticated ? Boolean(raw.creatorUnlockAll) : false,
    };
  }, [activeAccount, guestProgress, isAdminAuthenticated]);

  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FightEngine3D | null>(null);
  const comboBufferRef = useRef<ComboInputBuffer>(new ComboInputBuffer());
  const inputRef = useRef<InputState>({
    left: false,
    right: false,
    up: false,
    down: false,
    shield: false,
    analogX: 0,
    analogZ: 0,
  });
  const bindingsRef = useRef<KeyBindings>(bindings);
  const pausedRef = useRef<boolean>(paused);
  const progressRef = useRef<SaveProgress>(progress);
  const activeAccountRef = useRef<UserAccount | null>(activeAccount);
  const configRef = useRef<GameConfig>(config);

  useEffect(() => {
    configRef.current = config;
    document.title = config.page.browserTitle || 'CIELINFIER 3D';
  }, [config]);

  useEffect(() => {
    bindingsRef.current = bindings;
  }, [bindings]);

  useEffect(() => {
    activeAccountRef.current = activeAccount;
  }, [activeAccount]);

  const anyModalOpen =
    showControlsModal || showAdminModal || showAdminLoginModal || showAccountModal;

  useEffect(() => {
    pausedRef.current = paused || editingHud || anyModalOpen;
    engineRef.current?.setPaused(paused || editingHud || anyModalOpen);
  }, [paused, editingHud, anyModalOpen]);

  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  // Secret Admin Login triggers: #admin URL hash, ?admin=1 query, or Ctrl+Shift+A shortcut
  const handleTriggerSecretAdmin = useCallback(() => {
    if (isAdminSessionActive()) {
      setIsAdminAuthenticated(true);
      setShowAdminModal(true);
    } else {
      setShowAdminLoginModal(true);
    }
  }, []);

  useEffect(() => {
    const checkUrlSecret = () => {
      const hasHash = window.location.hash.toLowerCase() === '#admin';
      const hasQuery = new URLSearchParams(window.location.search).get('admin') === '1';
      if (hasHash || hasQuery) {
        handleTriggerSecretAdmin();
        if (hasHash) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      }
    };
    checkUrlSecret();
    window.addEventListener('hashchange', checkUrlSecret);

    const handleAdminHotkey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.altKey) && e.shiftKey && e.code === 'KeyA') {
        e.preventDefault();
        handleTriggerSecretAdmin();
      }
    };
    window.addEventListener('keydown', handleAdminHotkey);
    return () => {
      window.removeEventListener('hashchange', checkUrlSecret);
      window.removeEventListener('keydown', handleAdminHotkey);
    };
  }, [handleTriggerSecretAdmin]);

  useEffect(() => {
    const syncFullscreen = () => setIsFullscreen(isFullscreenActive());
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
    };
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    const active = await toggleFullscreen();
    setIsFullscreen(active);
  }, []);

  // Ensure selectedPlayerId, enemyId, and stageId always point to valid entries
  useEffect(() => {
    const f = findFighter(config.fighters, selectedPlayerId);
    if (!config.fighters.some((x) => x.id === selectedPlayerId) || !isFighterUnlocked(f, progress)) {
      const firstUnlocked =
        config.fighters.find((x) => isFighterUnlocked(x, progress)) ?? config.fighters[0];
      if (firstUnlocked && firstUnlocked.id !== selectedPlayerId) {
        setSelectedPlayerId(firstUnlocked.id);
      }
    }
    if (!config.fighters.some((x) => x.id === selectedEnemyId) && config.fighters[0]) {
      setSelectedEnemyId(config.fighters[0].id);
    }
    if (!config.stages.some((x) => x.id === selectedStageId) && config.stages[0]) {
      setSelectedStageId(config.stages[0].id);
    }
  }, [config.fighters, config.stages, progress, selectedEnemyId, selectedPlayerId, selectedStageId]);

  const handleSaveConfig = useCallback((next: GameConfig) => {
    setConfig(next);
    saveGameConfig(next);
  }, []);

  const handleUpdateProgress = useCallback((next: SaveProgress) => {
    if (activeAccountRef.current) {
      const updated = saveUserAccount({
        ...activeAccountRef.current,
        progress: next,
      });
      setActiveAccount(updated);
    } else {
      setGuestProgress(next);
      saveProgress(next);
    }
  }, []);

  const handleBindingsChange = useCallback((next: KeyBindings) => {
    setBindings(next);
    saveKeyBindings(next);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.muted = next;
      return next;
    });
  }, []);

  const handleToggleCreatorUnlock = useCallback(() => {
    if (!isAdminAuthenticated) return;
    if (activeAccountRef.current) {
      const cur = activeAccountRef.current;
      const updated = saveUserAccount({
        ...cur,
        progress: { ...cur.progress, creatorUnlockAll: !cur.progress.creatorUnlockAll },
      });
      setActiveAccount(updated);
    } else {
      setGuestProgress((prev) => {
        const next = { ...prev, creatorUnlockAll: !prev.creatorUnlockAll };
        saveProgress(next);
        return next;
      });
    }
  }, [isAdminAuthenticated]);

  const handleLogoutAdmin = useCallback(() => {
    logoutAdminSession();
    setIsAdminAuthenticated(false);
    setShowAdminModal(false);
  }, []);

  const handleNewGame = useCallback(() => {
    const fresh = resetProgress();
    if (activeAccountRef.current) {
      const updated = saveUserAccount({
        ...activeAccountRef.current,
        progress: fresh,
      });
      setActiveAccount(updated);
    } else {
      setGuestProgress(fresh);
    }
    setSelectedPlayerId('caserfin');
  }, []);

  const pickSurvivalEncounter = useCallback((wave: number, playerId: string, prevBossId?: string) => {
    const cfg = configRef.current;
    // In Survival, ANY fighter from the entire roster can act as the Wave Boss!
    const bossPool = cfg.fighters.filter((f) => f.id !== playerId && f.id !== prevBossId);
    const bossCandidates = bossPool.length > 0 ? bossPool : cfg.fighters;
    const waveBoss = bossCandidates[Math.floor(Math.random() * bossCandidates.length)];

    // Pick random secuaces (minions) to protect the Wave Boss
    const baseMinions = Math.max(1, cfg.rules.survivalMinionBaseCount);
    const maxMinions = Math.max(baseMinions, cfg.rules.survivalMinionMaxCount);
    const minionCount = Math.min(maxMinions, baseMinions + Math.floor((wave - 1) / 2));
    const minionPool = cfg.fighters.filter((f) => f.id !== waveBoss.id && f.id !== playerId);
    const minionIds: string[] = [];
    for (let i = 0; i < minionCount; i++) {
      const pick = minionPool[Math.floor(Math.random() * minionPool.length)];
      if (pick) minionIds.push(pick.id);
    }

    const stage = waveBoss.signatureStageId
      ? findStage(cfg.stages, waveBoss.signatureStageId)
      : cfg.stages[(wave - 1) % cfg.stages.length];
    return { enemyId: waveBoss.id, minionIds, stageId: stage.id };
  }, []);

  const launchMatch = useCallback((cfg: Omit<ActiveMatchConfig, 'matchKey'>) => {
    soundEngine.unlock();
    comboBufferRef.current.clear();
    inputRef.current = {
      left: false,
      right: false,
      up: false,
      down: false,
      shield: false,
      analogX: 0,
      analogZ: 0,
    };
    setOutcome(null);
    setVisitorScoreSaved(false);
    setPaused(false);
    setEditingHud(false);
    setHud(null);
    setMatchConfig({ ...cfg, matchKey: Date.now() + Math.random() });
    setScreen('battle');
  }, []);

  const feedComboInput = useCallback((token: RawInputToken): boolean => {
    const eng = engineRef.current;
    if (!eng) return false;
    const state = eng.getPlayerCombatState();
    if (!state.isFighting) return false;
    const { matchedPower, teleportDir } = comboBufferRef.current.push(
      token,
      state.facing,
      state.energy,
      configRef.current.combos
    );
    if (matchedPower) {
      eng.triggerPower(matchedPower, true);
      return true;
    }
    if (teleportDir !== null) {
      eng.triggerDashDirection(teleportDir);
      return true;
    }
    return false;
  }, []);

  const startFromSelection = useCallback(
    (overrideMode?: GameMode) => {
      const activeMode = overrideMode ?? mode;
      const cfg = configRef.current;
      if (activeMode === 'adventure') {
        const first = cfg.adventureLadder[0];
        if (!first) return;
        launchMatch({
          mode: 'adventure',
          playerId: selectedPlayerId,
          enemyId: first.enemyId,
          stageId: first.stageId,
          stageOrWaveIndex: 1,
          scoreCarry: 0,
          playerHpCarryRatio: 1,
        });
      } else if (activeMode === 'survival') {
        const enc = pickSurvivalEncounter(1, selectedPlayerId);
        launchMatch({
          mode: 'survival',
          playerId: selectedPlayerId,
          enemyId: enc.enemyId,
          minionIds: enc.minionIds,
          stageId: enc.stageId,
          stageOrWaveIndex: 1,
          scoreCarry: 0,
          playerHpCarryRatio: 1,
        });
      } else {
        launchMatch({
          mode: 'duel',
          playerId: selectedPlayerId,
          enemyId: selectedEnemyId,
          stageId: selectedStageId,
          stageOrWaveIndex: 1,
          scoreCarry: 0,
          playerHpCarryRatio: 1,
        });
      }
    },
    [launchMatch, mode, pickSurvivalEncounter, selectedEnemyId, selectedPlayerId, selectedStageId]
  );

  const handleQuickPlay = useCallback(
    (quickMode: GameMode) => {
      setMode(quickMode);
      startFromSelection(quickMode);
    },
    [startFromSelection]
  );

  const handlePlayShowcase = useCallback(
    (stageId: 'omnyr-heaven' | 'malver-hell') => {
      const bossId = stageId === 'omnyr-heaven' ? 'omnyr' : 'malver';
      setMode('duel');
      setSelectedEnemyId(bossId);
      setSelectedStageId(stageId);
      launchMatch({
        mode: 'duel',
        playerId: selectedPlayerId,
        enemyId: bossId,
        stageId,
        stageOrWaveIndex: 1,
        scoreCarry: 0,
        playerHpCarryRatio: 1,
      });
    },
    [launchMatch, selectedPlayerId]
  );

  // Mount & lifecycle of 3D Three.js Fighting Engine whenever matchConfig changes
  useEffect(() => {
    if (screen !== 'battle' || !matchConfig || !canvasContainerRef.current) return;

    const cfg = configRef.current;
    const basePlayerDef = findFighter(cfg.fighters, matchConfig.playerId);
    const curUser = activeAccountRef.current;
    // Apply any registered user attribute upgrades directly in 3D combat!
    const playerDef = curUser
      ? applyFighterUpgrades(basePlayerDef, curUser.fighterUpgrades[basePlayerDef.id])
      : basePlayerDef;
    const enemyDef = findFighter(cfg.fighters, matchConfig.enemyId);
    const stageDef = findStage(cfg.stages, matchConfig.stageId);

    const isHorde = matchConfig.mode === 'survival';
    const enemyHpMultiplier = isHorde ? 1.05 + matchConfig.stageOrWaveIndex * 0.12 : 1.0;
    const minionDefs = isHorde
      ? (matchConfig.minionIds ?? []).map((id) => findFighter(cfg.fighters, id))
      : undefined;
    const minionPool = isHorde
      ? cfg.fighters.filter((f) => f.id !== matchConfig.enemyId && f.id !== matchConfig.playerId)
      : undefined;

    const engine = new FightEngine3D(
      canvasContainerRef.current,
      playerDef,
      enemyDef,
      stageDef,
      {
        initialScore: matchConfig.scoreCarry,
        waveOrStage: matchConfig.stageOrWaveIndex,
        totalAdventureStages: cfg.adventureLadder.length,
        playerHpCarryoverRatio: matchConfig.playerHpCarryRatio,
        enemyHpMultiplier,
        isHordeMode: isHorde,
        minionDefs,
        minionPool,
        rules: cfg.rules,
      },
      {
        onHudUpdate: (snapshot) => setHud(snapshot),
        onMatchEnd: (res) => {
          const liveCfg = configRef.current;
          const finalScore = matchConfig.scoreCarry + res.scoreDelta;
          const curProgress = progressRef.current;
          const newlyUnlockedNames: string[] = [];
          let nextProgress = { ...curProgress };

          if (finalScore > nextProgress.bestScore) {
            nextProgress.bestScore = finalScore;
          }

          if (res.won) {
            const defeatedEnemy = findFighter(liveCfg.fighters, res.enemyId);
            // En Modo Aventura, derrotar a un Jefe/Maestro lo desbloquea a sí mismo
            // (incluidos Malver, Omnyr, Fugui y Chamuz Siniestro) + los comunes del nivel siguiente.
            if (
              matchConfig.mode === 'adventure' &&
              defeatedEnemy.role === 'maestro' &&
              !nextProgress.defeatedBossIds.includes(defeatedEnemy.id)
            ) {
              const beforeUnlocked = new Set(
                liveCfg.fighters.filter((f) => isFighterUnlocked(f, nextProgress)).map((f) => f.id)
              );
              nextProgress = {
                ...nextProgress,
                defeatedBossIds: [...nextProgress.defeatedBossIds, defeatedEnemy.id],
              };
              for (const f of liveCfg.fighters) {
                if (!beforeUnlocked.has(f.id) && isFighterUnlocked(f, nextProgress)) {
                  newlyUnlockedNames.push(`${f.name} (Nv.${f.level})`);
                }
              }
            }

            if (matchConfig.mode === 'adventure') {
              nextProgress.highestAdventureStage = Math.max(
                nextProgress.highestAdventureStage,
                matchConfig.stageOrWaveIndex + 1
              );
            } else if (matchConfig.mode === 'survival') {
              nextProgress.bestSurvivalWave = Math.max(
                nextProgress.bestSurvivalWave,
                matchConfig.stageOrWaveIndex
              );
            }
          }

          const hasNextStage =
            res.won &&
            ((matchConfig.mode === 'adventure' &&
              matchConfig.stageOrWaveIndex < liveCfg.adventureLadder.length) ||
              matchConfig.mode === 'survival');

          const campaignComplete =
            res.won &&
            matchConfig.mode === 'adventure' &&
            matchConfig.stageOrWaveIndex >= liveCfg.adventureLadder.length;

          const loggedUser = activeAccountRef.current;
          let pointsAwarded = 0;
          let newlyUnlockedAchievements: AchievementDefinition[] = [];
          let autoSavedForRegistered = false;

          if (loggedUser) {
            // 1. Award accumulable Upgrade Points for newly unlocked Titles + combat Title earned
            const sortedTitles = [...liveCfg.titles].sort((a, b) => a.minScore - b.minScore);
            const earnedSet = new Set(loggedUser.earnedTitleIds);
            let currentTitleIdx = 0;

            sortedTitles.forEach((t, idx) => {
              if (finalScore >= t.minScore) {
                currentTitleIdx = idx;
                if (!earnedSet.has(t.id)) {
                  earnedSet.add(t.id);
                  pointsAwarded += getTitleUnlockPoints(idx);
                }
              }
            });

            if (res.won || finalScore >= 1500) {
              pointsAwarded += getTitleCombatRewardPoints(currentTitleIdx);
            }

            const draftAcc: UserAccount = {
              ...loggedUser,
              progress: nextProgress,
              earnedTitleIds: Array.from(earnedSet),
              upgradePoints: loggedUser.upgradePoints + pointsAwarded,
              totalPointsEarned: loggedUser.totalPointsEarned + pointsAwarded,
              totalMatchesWon: loggedUser.totalMatchesWon + (res.won ? 1 : 0),
            };

            const evalRes = evaluateUserAchievements(draftAcc);
            newlyUnlockedAchievements = evalRes.newlyUnlocked;
            const savedAcc = saveUserAccount(evalRes.updatedAccount);
            setActiveAccount(savedAcc);

            // Auto-publish High Score under unique @username when a run finishes
            if ((!res.won || matchConfig.mode === 'duel' || campaignComplete) && finalScore > 0) {
              const titleObj = getTitleForScoreFromList(finalScore, liveCfg.titles);
              const updatedScores = addHighScore({
                playerName: savedAcc.username,
                isRegistered: true,
                fighterName: basePlayerDef.name,
                fighterId: basePlayerDef.id,
                mode: matchConfig.mode,
                score: finalScore,
                stageReached: matchConfig.stageOrWaveIndex,
                title: titleObj.name,
              });
              setHighScores(updatedScores);
              autoSavedForRegistered = true;
            }
          } else {
            // Visitor mode: persist guest progress locally without requiring registration
            saveProgress(nextProgress);
            setGuestProgress(nextProgress);
          }

          setOutcome({
            won: res.won,
            finalScore,
            scoreDelta: res.scoreDelta,
            playerHpPercent: res.playerHpPercent,
            playerId: basePlayerDef.id,
            enemyId: res.enemyId,
            newlyUnlockedNames,
            hasNextStage,
            campaignComplete,
            pointsAwarded,
            newlyUnlockedAchievements,
            autoSavedForRegistered,
          });
        },
      }
    );

    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [matchConfig, screen]);

  // Global keyboard listener using customizable KeyBindings + Combo & Double-Tap Engine
  useEffect(() => {
    if (screen !== 'battle') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (showControlsModal || showAdminModal || showAdminLoginModal || showAccountModal) return;

      if (e.code === 'Escape') {
        e.preventDefault();
        if (editingHud) {
          setEditingHud(false);
          return;
        }
        if (!outcome) setPaused((p) => !p);
        return;
      }

      if (pausedRef.current || outcome) return;
      const b = bindingsRef.current;

      const gameCodes = Object.values(b);
      if (gameCodes.includes(e.code)) {
        e.preventDefault();
      }

      const eng = engineRef.current;
      if (!eng) return;

      // Held directions & shield
      if (e.code === b.left) {
        inputRef.current.left = true;
        eng.setInputState({ left: true });
        if (!e.repeat) feedComboInput('left');
        return;
      } else if (e.code === b.right) {
        inputRef.current.right = true;
        eng.setInputState({ right: true });
        if (!e.repeat) feedComboInput('right');
        return;
      } else if (e.code === b.up) {
        inputRef.current.up = true;
        eng.setInputState({ up: true });
        if (!e.repeat) feedComboInput('up');
        return;
      } else if (e.code === b.down) {
        inputRef.current.down = true;
        eng.setInputState({ down: true });
        if (!e.repeat) feedComboInput('down');
        return;
      } else if (e.code === b.shield) {
        inputRef.current.shield = true;
        eng.setInputState({ shield: true });
        if (!e.repeat) feedComboInput('shield');
        return;
      }

      if (e.repeat) return;

      // One-shot martial actions (check combo completion first!)
      if (e.code === b.punch) {
        if (!feedComboInput('punch')) eng.triggerAction('punch');
      } else if (e.code === b.kick) {
        if (!feedComboInput('kick')) eng.triggerAction('kick');
      } else if (e.code === b.specialHit) {
        if (!feedComboInput('specialHit')) eng.triggerAction('specialHit');
      } else if (e.code === b.paralysis) {
        if (!feedComboInput('paralysis')) eng.triggerAction('paralysis');
      } else if (e.code === b.jump) {
        if (!feedComboInput('jump')) eng.triggerAction('jump');
      } else if (e.code === b.dash) {
        eng.triggerAction('dash');
      }
      // Optional direct power shortcuts (1–5)
      else if (e.code === b.powerSuper) eng.triggerPower('super', true);
      else if (e.code === b.powerEspecial) eng.triggerPower('especial', true);
      else if (e.code === b.powerEspectacular) eng.triggerPower('espectacular', true);
      else if (e.code === b.powerDesesperacion) eng.triggerPower('desesperacion', true);
      else if (e.code === b.powerFatality) eng.triggerPower('fatality', true);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const b = bindingsRef.current;
      const eng = engineRef.current;
      if (!eng) return;

      if (e.code === b.left) {
        inputRef.current.left = false;
        eng.setInputState({ left: false });
      } else if (e.code === b.right) {
        inputRef.current.right = false;
        eng.setInputState({ right: false });
      } else if (e.code === b.up) {
        inputRef.current.up = false;
        eng.setInputState({ up: false });
      } else if (e.code === b.down) {
        inputRef.current.down = false;
        eng.setInputState({ down: false });
      } else if (e.code === b.shield) {
        inputRef.current.shield = false;
        eng.setInputState({ shield: false });
      }
    };

    const handleBlur = () => {
      inputRef.current = {
        left: false,
        right: false,
        up: false,
        down: false,
        shield: false,
        analogX: 0,
        analogZ: 0,
      };
      engineRef.current?.setInputState(inputRef.current);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [
    editingHud,
    feedComboInput,
    outcome,
    screen,
    showAccountModal,
    showAdminLoginModal,
    showAdminModal,
    showControlsModal,
  ]);

  const handleJoystickMove = useCallback((x: number, z: number) => {
    inputRef.current.analogX = x;
    inputRef.current.analogZ = z;
    engineRef.current?.setInputState({ analogX: x, analogZ: z });
  }, []);

  const handleDirectionPulse = useCallback(
    (dir: 'left' | 'right' | 'up' | 'down') => {
      feedComboInput(dir);
    },
    [feedComboInput]
  );

  const handleShieldChange = useCallback(
    (active: boolean) => {
      inputRef.current.shield = active;
      engineRef.current?.setInputState({ shield: active });
      if (active) feedComboInput('shield');
    },
    [feedComboInput]
  );

  const handleAction = useCallback(
    (action: 'punch' | 'kick' | 'specialHit' | 'paralysis' | 'dash' | 'jump') => {
      if (action !== 'dash') {
        if (feedComboInput(action)) return;
      }
      engineRef.current?.triggerAction(action);
    },
    [feedComboInput]
  );

  const handlePower = useCallback((tier: PowerMoveTier) => {
    engineRef.current?.triggerPower(tier, true);
  }, []);

  const handleSaveHudLayout = useCallback((next: HudLayoutConfig) => {
    setHudLayout(next);
    saveHudLayout(next);
    setEditingHud(false);
  }, []);

  const handleNextStage = useCallback(() => {
    if (!matchConfig || !outcome) return;
    const nextIdx = matchConfig.stageOrWaveIndex + 1;

    if (matchConfig.mode === 'adventure') {
      const enc = configRef.current.adventureLadder[nextIdx - 1];
      if (!enc) return;
      launchMatch({
        mode: 'adventure',
        playerId: matchConfig.playerId,
        enemyId: enc.enemyId,
        stageId: enc.stageId,
        stageOrWaveIndex: nextIdx,
        scoreCarry: outcome.finalScore,
        playerHpCarryRatio: 1, // Full heal between Adventure stages
      });
    } else if (matchConfig.mode === 'survival') {
      const enc = pickSurvivalEncounter(nextIdx, matchConfig.playerId, matchConfig.enemyId);
      // Survival carries HP + 35% recovery bonus between waves!
      const nextHpRatio = Math.min(1, outcome.playerHpPercent + 0.35);
      launchMatch({
        mode: 'survival',
        playerId: matchConfig.playerId,
        enemyId: enc.enemyId,
        minionIds: enc.minionIds,
        stageId: enc.stageId,
        stageOrWaveIndex: nextIdx,
        scoreCarry: outcome.finalScore,
        playerHpCarryRatio: nextHpRatio,
      });
    }
  }, [launchMatch, matchConfig, outcome, pickSurvivalEncounter]);

  const handleInstantRestart = useCallback(() => {
    if (!matchConfig) return;
    if (matchConfig.mode === 'survival') {
      const enc = pickSurvivalEncounter(1, matchConfig.playerId);
      launchMatch({
        mode: 'survival',
        playerId: matchConfig.playerId,
        enemyId: enc.enemyId,
        minionIds: enc.minionIds,
        stageId: enc.stageId,
        stageOrWaveIndex: 1,
        scoreCarry: 0,
        playerHpCarryRatio: 1,
      });
      return;
    }
    launchMatch({
      ...matchConfig,
      playerHpCarryRatio: 1,
    });
  }, [launchMatch, matchConfig, pickSurvivalEncounter]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#07080f]">
      {/* 3D WEBGL FIGHT ARENA CANVAS */}
      {screen === 'battle' && (
        <div ref={canvasContainerRef} className="fixed inset-0 z-10 w-full h-full" />
      )}

      {/* START SCREEN */}
      {screen === 'menu' && (
        <StartScreen
          config={config}
          progress={progress}
          activeAccount={activeAccount}
          isAdminAuthenticated={isAdminAuthenticated}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onQuickPlay={handleQuickPlay}
          onPlayShowcase={handlePlayShowcase}
          onOpenRoster={(m) => {
            setMode(m);
            setScreen('roster');
          }}
          onOpenControls={() => setShowControlsModal(true)}
          onOpenHighScores={() => setShowHighScoresModal(true)}
          onOpenAccount={() => {
            setAccountModalTab(activeAccount ? 'upgrades' : 'profile');
            setAccountModalFighterId(selectedPlayerId);
            setShowAccountModal(true);
          }}
          onOpenAdmin={() => {
            if (isAdminAuthenticated) setShowAdminModal(true);
          }}
          onTriggerSecretAdminLogin={handleTriggerSecretAdmin}
          onLogoutAdmin={handleLogoutAdmin}
          onNewGame={handleNewGame}
        />
      )}

      {/* CHARACTER & ARENA SELECTION SCREEN */}
      {screen === 'roster' && (
        <RosterSelector
          config={config}
          mode={mode}
          progress={progress}
          activeAccount={activeAccount}
          isAdminAuthenticated={isAdminAuthenticated}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          selectedPlayerId={selectedPlayerId}
          selectedEnemyId={selectedEnemyId}
          selectedStageId={selectedStageId}
          onSelectPlayer={setSelectedPlayerId}
          onSelectEnemy={setSelectedEnemyId}
          onSelectStage={setSelectedStageId}
          onChangeMode={setMode}
          onToggleCreatorUnlock={handleToggleCreatorUnlock}
          onOpenAccount={(fighterId) => {
            setAccountModalTab(activeAccount ? 'upgrades' : 'profile');
            setAccountModalFighterId(fighterId ?? selectedPlayerId);
            setShowAccountModal(true);
          }}
          onOpenAdmin={() => {
            if (isAdminAuthenticated) setShowAdminModal(true);
          }}
          onStartFight={() => startFromSelection()}
          onBack={() => setScreen('menu')}
        />
      )}

      {/* LIVE BATTLE HUD + SLIDABLE JOYSTICK + TOUCH HUD EDITOR */}
      {screen === 'battle' && hud && (
        <BattleHud
          hud={hud}
          titles={config.titles}
          combos={config.combos}
          bindings={bindings}
          hudLayout={hudLayout}
          editingHud={editingHud}
          isFullscreen={isFullscreen}
          muted={muted}
          showTouchControls={showTouchControls}
          onToggleFullscreen={handleToggleFullscreen}
          onToggleMute={handleToggleMute}
          onToggleTouch={() => setShowTouchControls((v) => !v)}
          onPause={() => setPaused((p) => !p)}
          onStartEditHud={() => {
            setPaused(false);
            setShowTouchControls(true);
            setEditingHud(true);
          }}
          onSaveHudLayout={handleSaveHudLayout}
          onCancelEditHud={() => setEditingHud(false)}
          onJoystickMove={handleJoystickMove}
          onDirectionPulse={handleDirectionPulse}
          onShieldChange={handleShieldChange}
          onAction={handleAction}
          onPower={handlePower}
        />
      )}

      {/* PAUSE OVERLAY */}
      {screen === 'battle' && paused && !editingHud && !outcome && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-slate-950 border border-amber-500/40 p-6 text-center shadow-2xl space-y-3">
            <h2 className="font-display text-2xl font-black text-amber-300 tracking-wider">PAUSA</h2>
            <p className="text-xs text-slate-400">
              {matchConfig?.mode === 'adventure'
                ? `Modo Aventura · ${config.adventureLadder[matchConfig.stageOrWaveIndex - 1]?.label ?? ''} (${matchConfig.stageOrWaveIndex}/${config.adventureLadder.length})`
                : matchConfig?.mode === 'survival'
                  ? `Modo Supervivencia · Oleada ${matchConfig.stageOrWaveIndex}`
                  : 'Duelo 3D'}
            </p>

            <div className="pt-2 space-y-2">
              <button
                onClick={() => setPaused(false)}
                className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" /> CONTINUAR COMBATE
              </button>
              <button
                onClick={handleInstantRestart}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center gap-2 border border-slate-700 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> REINICIAR AL INSTANTE
              </button>
              <button
                onClick={() => setShowControlsModal(true)}
                className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-sky-300 font-bold text-xs flex items-center justify-center gap-2 border border-slate-700 cursor-pointer"
              >
                <Keyboard className="w-4 h-4" /> MODIFICAR CONTROLES
              </button>
              <button
                onClick={handleToggleFullscreen}
                className="w-full py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 font-bold text-xs flex items-center justify-center gap-2 border border-emerald-400/40 cursor-pointer"
              >
                {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
                {isFullscreen ? 'SALIR DE PANTALLA COMPLETA' : 'PANTALLA COMPLETA'}
              </button>
              <button
                onClick={() => {
                  setPaused(false);
                  setShowTouchControls(true);
                  setEditingHud(true);
                }}
                className="w-full py-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 font-bold text-xs flex items-center justify-center gap-2 border border-sky-400/40 cursor-pointer"
              >
                <Move className="w-4 h-4" /> EDITAR HUD TÁCTIL
              </button>
              {isAdminAuthenticated && (
                <button
                  onClick={() => setShowAdminModal(true)}
                  className="w-full py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 font-bold text-xs flex items-center justify-center gap-2 border border-amber-500/40 cursor-pointer"
                >
                  <Settings className="w-4 h-4" /> PANEL DE ADMINISTRADOR
                </button>
              )}
              <button
                onClick={() => {
                  setPaused(false);
                  setScreen('roster');
                }}
                className="w-full py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 font-bold text-xs border border-slate-800 cursor-pointer"
              >
                CAMBIAR LUCHADOR
              </button>
              <button
                onClick={() => {
                  setPaused(false);
                  setScreen('menu');
                }}
                className="w-full py-2 rounded-xl bg-transparent hover:bg-red-950/50 text-rose-400 font-bold text-xs cursor-pointer"
              >
                SALIR AL MENÚ PRINCIPAL
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY / GAME OVER MODAL */}
      {screen === 'battle' && outcome && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-md max-h-[92vh] overflow-y-auto custom-scroll rounded-2xl bg-slate-950 border-2 border-amber-500/50 p-5 text-center shadow-2xl space-y-3.5">
            <div>
              <div
                className={`font-display text-2xl sm:text-3xl font-black tracking-wider ${
                  outcome.won ? 'text-amber-300' : 'text-red-500'
                }`}
              >
                {outcome.campaignComplete
                  ? '¡CAMPEÓN DE CIELINFIER!'
                  : outcome.won
                    ? '¡VICTORIA!'
                    : 'FIN DEL COMBATE'}
              </div>
              <p className="text-xs text-slate-400 mt-1">
                {outcome.won
                  ? `Has derrotado a ${findFighter(config.fighters, outcome.enemyId).name}`
                  : `${findFighter(config.fighters, outcome.enemyId).name} ganó este encuentro`}
              </p>
            </div>

            {/* Score & Player Title Earned */}
            <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Puntuación Total</span>
                <span className="font-mono font-black text-lg text-emerald-300">
                  {outcome.finalScore.toLocaleString()} PTS
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-amber-400" /> Título Obtenido
                </span>
                <span
                  className="font-bold"
                  style={{ color: getTitleForScoreFromList(outcome.finalScore, config.titles).color }}
                >
                  {getTitleForScoreFromList(outcome.finalScore, config.titles).name}
                </span>
              </div>
            </div>

            {/* REGISTERED USER REWARDS: UPGRADE POINTS & NEW ACHIEVEMENTS */}
            {activeAccount && (outcome.pointsAwarded > 0 || outcome.newlyUnlockedAchievements.length > 0) && (
              <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-400/50 text-left space-y-2">
                {outcome.pointsAwarded > 0 && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-sky-200 flex items-center gap-1.5">
                      <ArrowUpCircle className="w-4 h-4 text-amber-400" />
                      Puntos de Mejora ganados:
                    </span>
                    <button
                      onClick={() => {
                        setAccountModalTab('upgrades');
                        setAccountModalFighterId(outcome.playerId);
                        setShowAccountModal(true);
                      }}
                      className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-black text-[11px] cursor-pointer"
                    >
                      +{outcome.pointsAwarded} PTS (Mejorar)
                    </button>
                  </div>
                )}

                {outcome.newlyUnlockedAchievements.length > 0 && (
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-wider text-emerald-300 mb-1">
                      ¡Nuevos Logros Desbloqueados!
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {outcome.newlyUnlockedAchievements.map((ach) => (
                        <span
                          key={ach.id}
                          className="px-2 py-0.5 rounded bg-slate-950 border border-emerald-400/50 text-[11px] font-bold text-emerald-200"
                        >
                          {ach.badge} {ach.title}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {outcome.autoSavedForRegistered && (
                  <div className="text-[10px] text-slate-400">
                    ✓ Récord guardado automáticamente como <b className="text-white">@{activeAccount.username}</b>
                  </div>
                )}
              </div>
            )}

            {/* VISITOR LEADERBOARD NAME BOX (NO REGISTRATION REQUIRED!) */}
            {!activeAccount && outcome.finalScore > 0 && (
              <div className="p-3 rounded-xl bg-slate-900/80 border border-amber-500/35 text-left space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold text-amber-300">
                    Tabla de Récords (Sin Registro)
                  </span>
                  <button
                    onClick={() => {
                      setAccountModalTab('profile');
                      setShowAccountModal(true);
                    }}
                    className="text-[10px] font-bold text-sky-300 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <UserPlus className="w-3 h-3" /> Crear cuenta opcional
                  </button>
                </div>

                {visitorScoreSaved ? (
                  <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/50 text-xs text-emerald-200 font-bold">
                    <span className="flex items-center gap-1.5">
                      <Check className="w-4 h-4 text-emerald-400" />
                      ¡Guardado como {guestNameInput.trim() || 'Visitante'}!
                    </span>
                    <button
                      onClick={() => setShowHighScoresModal(true)}
                      className="text-[11px] text-amber-300 underline cursor-pointer"
                    >
                      Ver Tabla
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const cleanName = guestNameInput.trim() || 'Visitante';
                      saveLastGuestName(cleanName);
                      const usedFighter = findFighter(config.fighters, outcome.playerId);
                      const earnedTitle = getTitleForScoreFromList(
                        outcome.finalScore,
                        config.titles
                      );
                      const updated = addHighScore({
                        playerName: cleanName,
                        isRegistered: false,
                        fighterName: usedFighter.name,
                        fighterId: usedFighter.id,
                        mode: matchConfig?.mode ?? 'adventure',
                        score: outcome.finalScore,
                        stageReached: matchConfig?.stageOrWaveIndex ?? 1,
                        title: earnedTitle.name,
                      });
                      setHighScores(updated);
                      setVisitorScoreSaved(true);
                    }}
                    className="flex gap-1.5"
                  >
                    <input
                      type="text"
                      maxLength={24}
                      value={guestNameInput}
                      onChange={(e) => setGuestNameInput(e.target.value)}
                      placeholder="Tu nombre para el Récord..."
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 focus:border-amber-400 focus:outline-none text-xs text-white"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs shrink-0 cursor-pointer"
                    >
                      Guardar
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* Newly Unlocked Fighters Banner */}
            {outcome.newlyUnlockedNames.length > 0 && (
              <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/60 text-left">
                <div className="flex items-center gap-1.5 text-xs font-black text-amber-300 mb-1">
                  <Crown className="w-4 h-4" /> ¡NUEVOS PERSONAJES DESBLOQUEADOS!
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {outcome.newlyUnlockedNames.map((n) => (
                    <span
                      key={n}
                      className="px-2 py-0.5 rounded bg-slate-950/90 border border-amber-400/50 text-[11px] font-bold text-amber-100"
                    >
                      {n}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2 pt-1">
              {outcome.hasNextStage && (
                <button
                  onClick={handleNextStage}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 hover:brightness-110 text-slate-950 font-black text-sm tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  {matchConfig?.mode === 'adventure'
                    ? `SIGUIENTE: ${config.adventureLadder[matchConfig?.stageOrWaveIndex ?? 1]?.label ?? `ETAPA ${(matchConfig?.stageOrWaveIndex ?? 1) + 1}`}`
                    : `SIGUIENTE OLEADA (#${(matchConfig?.stageOrWaveIndex ?? 1) + 1})`}
                </button>
              )}

              <button
                onClick={handleInstantRestart}
                className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center gap-2 border border-slate-700 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" /> REVANCHA INSTANTÁNEA
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setScreen('roster')}
                  className="py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-sky-300 font-bold text-xs border border-slate-800 cursor-pointer"
                >
                  PERSONAJES
                </button>
                <button
                  onClick={() => setShowHighScoresModal(true)}
                  className="py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 font-bold text-xs border border-slate-800 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Trophy className="w-3.5 h-3.5" /> RÉCORDS
                </button>
              </div>

              <button
                onClick={() => setScreen('menu')}
                className="w-full py-2 rounded-xl text-slate-400 hover:text-white text-xs font-bold cursor-pointer"
              >
                VOLVER AL MENÚ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REMAPPABLE CONTROLS MODAL */}
      {showControlsModal && (
        <ControlsModal
          bindings={bindings}
          onChange={handleBindingsChange}
          onClose={() => setShowControlsModal(false)}
        />
      )}

      {/* HIGH SCORES & TITLES MODAL */}
      {showHighScoresModal && (
        <HighScoresModal
          scores={highScores}
          titles={config.titles}
          progress={progress}
          onClose={() => setShowHighScoresModal(false)}
        />
      )}

      {/* PRIVATE ADMIN LOGIN MODAL */}
      {showAdminLoginModal && (
        <AdminLoginModal
          onSuccess={() => {
            setIsAdminAuthenticated(true);
            setShowAdminLoginModal(false);
            setShowAdminModal(true);
          }}
          onClose={() => setShowAdminLoginModal(false)}
        />
      )}

      {/* OPTIONAL PLAYER ACCOUNT / ACHIEVEMENTS / UPGRADES MODAL */}
      {showAccountModal && (
        <PlayerAccountModal
          config={config}
          account={activeAccount}
          guestProgress={guestProgress}
          initialTab={accountModalTab}
          initialFighterId={accountModalFighterId}
          onAuthSuccess={(acc) => setActiveAccount(acc)}
          onAccountUpdated={(acc) => setActiveAccount(acc)}
          onLogout={() => {
            logoutUserAccount();
            setActiveAccount(null);
          }}
          onClose={() => setShowAccountModal(false)}
        />
      )}

      {/* ADMIN STUDIO PANEL (STRICTLY RESTRICTED TO AUTHENTICATED ADMIN) */}
      {showAdminModal && isAdminAuthenticated && (
        <AdminPanelModal
          config={config}
          progress={progress}
          highScores={highScores}
          onSaveConfig={handleSaveConfig}
          onUpdateProgress={handleUpdateProgress}
          onClearHighScores={() => setHighScores(clearHighScores())}
          onDeleteHighScore={(id) => setHighScores(deleteHighScore(id))}
          onAccountsChanged={() => setActiveAccount(loadActiveUserAccount())}
          onTestFighter={(fighterId, stageId) => {
            const cfg = configRef.current;
            const rival = cfg.fighters.find((f) => f.id !== fighterId) ?? cfg.fighters[0];
            const stg = stageId && cfg.stages.some((s) => s.id === stageId)
              ? stageId
              : cfg.stages[0]?.id ?? 'earth-dojo';
            setShowAdminModal(false);
            setMode('duel');
            setSelectedPlayerId(fighterId);
            setSelectedEnemyId(rival.id);
            setSelectedStageId(stg);
            launchMatch({
              mode: 'duel',
              playerId: fighterId,
              enemyId: rival.id,
              stageId: stg,
              stageOrWaveIndex: 1,
              scoreCarry: 0,
              playerHpCarryRatio: 1,
            });
          }}
          onTestStage={(stageId) => {
            const cfg = configRef.current;
            const enemy = cfg.fighters.find((f) => f.id !== selectedPlayerId) ?? cfg.fighters[0];
            setShowAdminModal(false);
            setMode('duel');
            setSelectedStageId(stageId);
            setSelectedEnemyId(enemy.id);
            launchMatch({
              mode: 'duel',
              playerId: selectedPlayerId,
              enemyId: enemy.id,
              stageId,
              stageOrWaveIndex: 1,
              scoreCarry: 0,
              playerHpCarryRatio: 1,
            });
          }}
          onClose={() => setShowAdminModal(false)}
        />
      )}
    </div>
  );
}

export default App;
