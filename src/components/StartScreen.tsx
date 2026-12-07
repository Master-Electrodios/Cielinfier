import React, { useRef } from 'react';
import {
  Award,
  Flame,
  Keyboard,
  LogOut,
  Maximize,
  Minimize,
  Play,
  RotateCcw,
  Settings,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { isFighterUnlocked } from '../data/characters';
import { GameConfig, GameMode, SaveProgress, UserAccount } from '../types/game';
import { formatComboRule } from '../utils/combos';
import { getNextTitleForScoreFromList, getTitleForScoreFromList } from '../utils/gameConfig';

interface StartScreenProps {
  config: GameConfig;
  progress: SaveProgress;
  activeAccount: UserAccount | null;
  isAdminAuthenticated: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onQuickPlay: (mode: GameMode) => void;
  onPlayShowcase: (stageId: 'omnyr-heaven' | 'malver-hell') => void;
  onOpenRoster: (mode: GameMode) => void;
  onOpenControls: () => void;
  onOpenHighScores: () => void;
  onOpenAccount: () => void;
  onOpenAdmin: () => void;
  onTriggerSecretAdminLogin: () => void;
  onLogoutAdmin: () => void;
  onNewGame: () => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({
  config,
  progress,
  activeAccount,
  isAdminAuthenticated,
  isFullscreen,
  onToggleFullscreen,
  onQuickPlay,
  onPlayShowcase,
  onOpenRoster,
  onOpenControls,
  onOpenHighScores,
  onOpenAccount,
  onOpenAdmin,
  onTriggerSecretAdminLogin,
  onLogoutAdmin,
  onNewGame,
}) => {
  const tapTimestampsRef = useRef<number[]>([]);

  const handleSecretTitleTap = () => {
    const now = Date.now();
    const recent = tapTimestampsRef.current.filter((t) => now - t < 1800);
    recent.push(now);
    tapTimestampsRef.current = recent;
    if (recent.length >= 5) {
      tapTimestampsRef.current = [];
      onTriggerSecretAdminLogin();
    }
  };
  const currentTitle = getTitleForScoreFromList(progress.bestScore, config.titles);
  const nextTitle = getNextTitleForScoreFromList(progress.bestScore, config.titles);
  const unlockedCount = config.fighters.filter((f) => isFighterUnlocked(f, progress)).length;
  const totalBosses = config.fighters.filter((f) => f.role === 'maestro').length;
  const defeatedBosses = progress.defeatedBossIds.filter((id) =>
    config.fighters.some((f) => f.id === id && f.role === 'maestro')
  ).length;

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between overflow-y-auto custom-scroll bg-[radial-gradient(ellipse_at_top,_rgba(56,189,248,0.18),_transparent_45%),radial-gradient(ellipse_at_bottom_right,_rgba(239,68,68,0.22),_transparent_50%),linear-gradient(180deg,#060812_0%,#0c0a18_55%,#14080d_100%)] p-4 sm:p-6">
      {/* TOP STATUS BAR */}
      <div className="w-full max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-950/80 border border-slate-700/80 text-xs">
          <Award className="w-4 h-4 text-amber-400" />
          <span className="text-slate-400">Título:</span>
          <span className="font-bold" style={{ color: currentTitle.color }}>
            {currentTitle.name}
          </span>
          {nextTitle && (
            <span className="hidden md:inline text-[11px] text-slate-500">
              (Próx: {nextTitle.minScore.toLocaleString()} pts)
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* PRIVATE ADMIN CONTROLS — COMPLETELY HIDDEN UNLESS ADMIN IS LOGGED IN */}
          {isAdminAuthenticated && (
            <>
              <button
                onClick={onOpenAdmin}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/25 hover:bg-amber-500/40 border border-amber-400 text-xs font-extrabold text-amber-200 transition cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5 text-amber-300" />
                Panel Admin
              </button>
              <button
                onClick={onLogoutAdmin}
                title="Cerrar sesión de Administrador"
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-950/70 hover:bg-red-900 border border-red-500/50 text-[11px] font-bold text-red-200 transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Salir Admin
              </button>
            </>
          )}

          {/* OPTIONAL PLAYER ACCOUNT / ACHIEVEMENTS / UPGRADES */}
          <button
            onClick={onOpenAccount}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition cursor-pointer ${
              activeAccount
                ? 'bg-sky-500/20 hover:bg-sky-500/30 border-sky-400/70 text-sky-200'
                : 'bg-slate-900/85 hover:bg-slate-800 border-slate-700 text-sky-300'
            }`}
          >
            {activeAccount ? (
              <>
                <UserCheck className="w-3.5 h-3.5 text-sky-400" />
                <span>@{activeAccount.username}</span>
                <span className="px-1.5 py-0.2 rounded bg-amber-500/25 text-[10px] font-black text-amber-300">
                  {activeAccount.upgradePoints} PTS
                </span>
              </>
            ) : (
              <>
                <UserPlus className="w-3.5 h-3.5 text-sky-400" />
                <span>Cuenta / Logros</span>
              </>
            )}
          </button>

          <button
            onClick={onOpenHighScores}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/85 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-amber-200 transition cursor-pointer"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            Récords
          </button>
          <button
            onClick={onOpenControls}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/85 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 transition cursor-pointer"
          >
            <Keyboard className="w-3.5 h-3.5 text-sky-400" />
            Controles
          </button>
          <button
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition cursor-pointer ${
              isFullscreen
                ? 'bg-emerald-600/30 border-emerald-400/70 text-emerald-200'
                : 'bg-slate-900/85 hover:bg-slate-800 border-slate-700 text-slate-200'
            }`}
          >
            {isFullscreen ? (
              <Minimize className="w-3.5 h-3.5 text-emerald-300" />
            ) : (
              <Maximize className="w-3.5 h-3.5 text-emerald-400" />
            )}
            <span className="hidden sm:inline">
              {isFullscreen ? 'Salir Full' : 'Pantalla Completa'}
            </span>
          </button>
        </div>
      </div>

      {/* HERO CENTER */}
      <div className="w-full max-w-5xl mx-auto my-auto py-5 flex flex-col items-center text-center">
        {/* Three Factions Emblem Strip */}
        <div className="flex items-center gap-2 mb-3 text-[11px] font-bold tracking-[0.22em] uppercase">
          <span className="px-2.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/40 text-sky-300">
            {config.page.factionLabels.cielo}
          </span>
          <span className="text-slate-600">✦</span>
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300">
            {config.page.factionLabels.tierra}
          </span>
          <span className="text-slate-600">✦</span>
          <span className="px-2.5 py-0.5 rounded-full bg-red-600/20 border border-red-500/40 text-red-300">
            {config.page.factionLabels.infierno}
          </span>
        </div>

        <h1
          onClick={handleSecretTitleTap}
          className="font-display text-4xl sm:text-6xl md:text-7xl font-black tracking-wider bg-clip-text text-transparent drop-shadow-[0_6px_28px_rgba(249,115,22,0.35)] cursor-default"
          style={{
            backgroundImage: `linear-gradient(180deg, ${config.page.titleGradientFrom} 0%, ${config.page.titleGradientVia} 50%, ${config.page.titleGradientTo} 100%)`,
          }}
        >
          {config.page.gameTitle}
        </h1>
        <p className="mt-1.5 text-xs sm:text-sm md:text-base text-slate-300 max-w-2xl font-medium">
          {config.page.subtitle}
        </p>

        {/* PRIMARY MODE BUTTONS */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3 w-full max-w-3xl">
          <button
            onClick={() => onQuickPlay('adventure')}
            className="group relative overflow-hidden p-4 rounded-2xl bg-gradient-to-br from-amber-500 via-orange-500 to-red-600 text-slate-950 text-left shadow-xl shadow-orange-600/25 hover:brightness-110 active:scale-[0.98] transition cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <Swords className="w-6 h-6" />
              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-950/20">
                Niveles 1–10
              </span>
            </div>
            <div className="mt-3 font-display text-xl font-black tracking-wide">MODO AVENTURA</div>
            <div className="text-xs font-semibold opacity-85 mt-0.5">
              Derrota a los 11 Maestros y desbloquea cada nivel.
            </div>
          </button>

          <button
            onClick={() => onQuickPlay('survival')}
            className="group p-4 rounded-2xl bg-slate-900/90 hover:bg-slate-800/90 border-2 border-emerald-500/60 text-left shadow-lg active:scale-[0.98] transition cursor-pointer"
          >
            <div className="flex items-center justify-between text-emerald-400">
              <Shield className="w-6 h-6" />
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/40">
                Oleadas ∞
              </span>
            </div>
            <div className="mt-3 font-display text-xl font-black text-white tracking-wide">SUPERVIVENCIA</div>
            <div className="text-xs text-slate-400 mt-0.5">
              Hordas con Jefe de oleada y secuaces aleatorios que lo protegen.
            </div>
          </button>

          <button
            onClick={() => onOpenRoster('duel')}
            className="group p-4 rounded-2xl bg-slate-900/90 hover:bg-slate-800/90 border-2 border-sky-500/60 text-left shadow-lg active:scale-[0.98] transition cursor-pointer"
          >
            <div className="flex items-center justify-between text-sky-400">
              <Users className="w-6 h-6" />
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/40">
                {unlockedCount}/{config.fighters.length}
              </span>
            </div>
            <div className="mt-3 font-display text-xl font-black text-white tracking-wide">PERSONAJES & DUELO</div>
            <div className="text-xs text-slate-400 mt-0.5">
              Explora los 3 bandos, fichas y elige escenario 3D libre.
            </div>
          </button>
        </div>

        {/* ICONIC STAGE PHYSICS QUICK SHOWCASE (OMNYR & MALVER) */}
        {config.page.showShowcaseChallenges && (
          <div className="mt-5 w-full max-w-3xl grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={() => onPlayShowcase('omnyr-heaven')}
              className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-sky-950/60 hover:bg-sky-900/60 border border-sky-400/40 text-left transition cursor-pointer"
            >
              <div>
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                  <Sparkles className="w-4 h-4 text-sky-300" />
                  DESAFÍO: CIELO DE OMNYR
                </div>
                <div className="text-[11px] text-sky-200/80 mt-0.5">
                  Escenario con ángeles + Saltos en Gravedad Cero
                </div>
              </div>
              <Play className="w-4 h-4 text-amber-300 shrink-0 fill-current" />
            </button>

            <button
              onClick={() => onPlayShowcase('malver-hell')}
              className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-red-950/65 hover:bg-red-900/65 border border-orange-500/45 text-left transition cursor-pointer"
            >
              <div>
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-orange-300">
                  <Flame className="w-4 h-4 text-red-400" />
                  DESAFÍO: INFIERNO DE MALVER
                </div>
                <div className="text-[11px] text-orange-200/80 mt-0.5">
                  Suelo ardiendo constantemente · ¡Salta cada 2 segundos!
                </div>
              </div>
              <Play className="w-4 h-4 text-orange-300 shrink-0 fill-current" />
            </button>
          </div>
        )}

        {/* COMPACT CONTROLS & COMBOS QUICK REFERENCE */}
        <div className="mt-5 w-full max-w-3xl px-4 py-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] text-slate-300 space-y-1.5">
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
            <span><b className="text-white">Flechas / Joystick</b> Mover 3D</span>
            <span><b className="text-purple-300">2× Atrás / 2× Adel</b> Telep</span>
            <span><b className="text-red-300">Z</b> Puño</span>
            <span><b className="text-orange-300">X</b> Patada</span>
            <span><b className="text-amber-300">C</b> G.Esp (2s)</span>
            <span><b className="text-yellow-300">A</b> Parál (10s)</span>
            <span><b className="text-sky-300">S</b> Escudo</span>
            <span><b className="text-emerald-300">Espacio</b> Salto</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[10px] text-slate-400 border-t border-slate-800/80 pt-1.5">
            <span><b className="text-sky-300">Súper 10%:</b> {formatComboRule(config.combos.moves.super)}</span>
            <span><b className="text-emerald-300">Especial 30%:</b> {formatComboRule(config.combos.moves.especial)}</span>
            <span><b className="text-purple-300">Espectacular 50%:</b> {formatComboRule(config.combos.moves.espectacular)}</span>
            <span><b className="text-orange-300">Desesperación 70%:</b> {formatComboRule(config.combos.moves.desesperacion)}</span>
            <span><b className="text-red-400">Fatálity 100%:</b> {formatComboRule(config.combos.moves.fatality)}</span>
          </div>
        </div>
      </div>

      {/* FOOTER PROGRESS + NEW GAME */}
      <div className="w-full max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800/70 text-[11px] text-slate-400">
        <div>
          Maestros derrotados: <b className="text-amber-300">{defeatedBosses}/{totalBosses}</b> · Mejor Oleada Supervivencia:{' '}
          <b className="text-emerald-300">{progress.bestSurvivalWave}</b> · Mejor Puntuación:{' '}
          <b className="text-sky-300">{progress.bestScore.toLocaleString()}</b>
          {config.page.footerNote && (
            <span className="ml-2 text-amber-300/80">· {config.page.footerNote}</span>
          )}
        </div>
        <button
          onClick={onNewGame}
          className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 hover:bg-red-950/70 border border-slate-800 hover:border-red-500/40 text-slate-400 hover:text-red-300 transition cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          Nueva Partida (Reiniciar Desbloqueos)
        </button>
      </div>
    </div>
  );
};
