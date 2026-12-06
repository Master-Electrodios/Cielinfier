import React, { useRef, useState } from 'react';
import {
  Check,
  Flame,
  Gamepad2,
  Maximize,
  Minimize,
  Move,
  Pause,
  RotateCcw,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { formatKeyCode, POWER_TIERS } from '../data/controls';
import {
  ComboSettings,
  Faction,
  HudLayoutConfig,
  HudWidgetId,
  KeyBindings,
  MatchHudSnapshot,
  PlayerTitle,
  PowerMoveTier,
} from '../types/game';
import { formatComboRule } from '../utils/combos';
import { getTitleForScoreFromList } from '../utils/gameConfig';
import { DEFAULT_HUD_LAYOUT } from '../utils/storage';
import { VirtualJoystick } from './VirtualJoystick';

interface BattleHudProps {
  hud: MatchHudSnapshot;
  titles: PlayerTitle[];
  combos: ComboSettings;
  bindings: KeyBindings;
  hudLayout: HudLayoutConfig;
  editingHud: boolean;
  isFullscreen: boolean;
  muted: boolean;
  showTouchControls: boolean;
  onToggleFullscreen: () => void;
  onToggleMute: () => void;
  onToggleTouch: () => void;
  onPause: () => void;
  onStartEditHud: () => void;
  onSaveHudLayout: (layout: HudLayoutConfig) => void;
  onCancelEditHud: () => void;
  onJoystickMove: (x: number, z: number) => void;
  onDirectionPulse: (dir: 'left' | 'right' | 'up' | 'down') => void;
  onShieldChange: (active: boolean) => void;
  onAction: (action: 'punch' | 'kick' | 'specialHit' | 'paralysis' | 'dash' | 'jump') => void;
  onPower: (tier: PowerMoveTier) => void;
}

const FACTION_STYLE: Record<Faction, { badge: string; label: string }> = {
  cielo: { badge: 'bg-sky-500/20 text-sky-300 border-sky-400/50', label: 'CIELO' },
  infierno: { badge: 'bg-red-600/25 text-red-300 border-red-500/50', label: 'INFIERNO' },
  tierra: { badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50', label: 'TIERRA' },
};

const WIDGET_LABELS: Record<HudWidgetId, string> = {
  joystick: 'Joystick Deslizable',
  actions: 'Botones de Acción',
  powers: 'Barra de Poderes',
  topHud: 'Barra Superior (Vida)',
};

export const BattleHud: React.FC<BattleHudProps> = ({
  hud,
  titles,
  combos,
  bindings,
  hudLayout,
  editingHud,
  isFullscreen,
  muted,
  showTouchControls,
  onToggleFullscreen,
  onToggleMute,
  onToggleTouch,
  onPause,
  onStartEditHud,
  onSaveHudLayout,
  onCancelEditHud,
  onJoystickMove,
  onDirectionPulse,
  onShieldChange,
  onAction,
  onPower,
}) => {
  const [draftLayout, setDraftLayout] = useState<HudLayoutConfig>(hudLayout);
  const [selectedWidget, setSelectedWidget] = useState<HudWidgetId>('joystick');
  const dragStateRef = useRef<{
    widget: HudWidgetId;
    pointerId: number;
    startClientX: number;
    startClientY: number;
    origXPct: number;
    origYPct: number;
  } | null>(null);

  // Sync draft when entering edit mode
  const prevEditingRef = useRef(editingHud);
  if (editingHud && !prevEditingRef.current) {
    setDraftLayout(JSON.parse(JSON.stringify(hudLayout)));
  }
  prevEditingRef.current = editingHud;

  const activeLayout = editingHud ? draftLayout : hudLayout;

  const playerHpPct = Math.max(0, Math.min(100, (hud.player.hp / hud.player.maxHp) * 100));
  const enemyHpPct = Math.max(0, Math.min(100, (hud.enemy.hp / hud.enemy.maxHp) * 100));
  const title = getTitleForScoreFromList(hud.score, titles);
  const burnRatio = Math.min(1, hud.player.groundBurnTimer / 2.0);
  const showBurnBar = hud.stageBurningFloor && !hud.player.fireImmune;

  const holdProps = (onDown: () => void, onUp: () => void) => ({
    onPointerDown: (e: React.PointerEvent) => {
      if (editingHud) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      onDown();
    },
    onPointerUp: (e: React.PointerEvent) => {
      if (editingHud) return;
      e.preventDefault();
      onUp();
    },
    onPointerCancel: () => {
      if (!editingHud) onUp();
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });

  const makeDragHandlers = (widget: HudWidgetId) => ({
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
      if (!editingHud) return;
      e.preventDefault();
      e.stopPropagation();
      setSelectedWidget(widget);
      e.currentTarget.setPointerCapture(e.pointerId);
      dragStateRef.current = {
        widget,
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        origXPct: draftLayout[widget].xPct,
        origYPct: draftLayout[widget].yPct,
      };
    },
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => {
      const d = dragStateRef.current;
      if (!editingHud || !d || d.widget !== widget || d.pointerId !== e.pointerId) return;
      e.preventDefault();
      const vw = Math.max(window.innerWidth, 320);
      const vh = Math.max(window.innerHeight, 240);
      const dxPct = ((e.clientX - d.startClientX) / vw) * 100;
      const dyPct = ((e.clientY - d.startClientY) / vh) * 100;
      const clampedX = Math.max(4, Math.min(96, Number((d.origXPct + dxPct).toFixed(1))));
      const clampedY = Math.max(2, Math.min(95, Number((d.origYPct + dyPct).toFixed(1))));
      setDraftLayout((prev) => ({
        ...prev,
        [widget]: {
          ...prev[widget],
          xPct: clampedX,
          yPct: clampedY,
        },
      }));
    },
    onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => {
      if (dragStateRef.current?.pointerId === e.pointerId) {
        dragStateRef.current = null;
      }
    },
    onPointerCancel: () => {
      dragStateRef.current = null;
    },
  });

  const editOutlineClass = (widget: HudWidgetId) =>
    editingHud
      ? `pointer-events-auto cursor-grab active:cursor-grabbing rounded-2xl border-2 border-dashed p-1.5 transition ${
          selectedWidget === widget
            ? 'border-amber-400 bg-amber-500/15 shadow-[0_0_24px_rgba(250,204,21,0.4)]'
            : 'border-sky-400/70 bg-slate-950/45'
        }`
      : '';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
      {/* ================================================================= */}
      {/* 1. TOP FIGHTING HUD (MOVABLE / SCALABLE IN EDIT MODE)             */}
      {/* ================================================================= */}
      <div
        {...makeDragHandlers('topHud')}
        style={{
          left: `${activeLayout.topHud.xPct}%`,
          top: `${activeLayout.topHud.yPct}%`,
          transform: `translate(-50%, 0) scale(${activeLayout.topHud.scale})`,
          transformOrigin: 'top center',
          opacity: activeLayout.topHud.opacity,
          touchAction: editingHud ? 'none' : 'auto',
        }}
        className={`fixed w-[96vw] max-w-6xl z-20 ${editOutlineClass('topHud')}`}
      >
        {editingHud && (
          <div className="text-center text-[10px] font-black uppercase tracking-widest text-amber-300 mb-1">
            ✥ {WIDGET_LABELS.topHud}
          </div>
        )}

        <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2 sm:gap-4">
          {/* PLAYER HEALTH & ENERGY */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-1 text-xs sm:text-sm font-bold tracking-wide">
              <div className="flex items-center gap-1.5 truncate">
                <span className="text-white drop-shadow uppercase truncate">{hud.player.name}</span>
                <span className={`px-1.5 py-0.5 text-[10px] rounded border ${FACTION_STYLE[hud.player.faction].badge}`}>
                  {FACTION_STYLE[hud.player.faction].label}
                </span>
                <span className="hidden sm:inline text-[10px] text-amber-300">Nv.{hud.player.level}</span>
              </div>
              <span className="text-[11px] text-slate-300 font-mono">
                {hud.player.hp}/{hud.player.maxHp}
              </span>
            </div>

            <div className="h-4 sm:h-5 bg-slate-950/90 border border-slate-600/80 skew-bar overflow-hidden shadow-lg">
              <div
                className={`h-full transition-all duration-100 ${
                  playerHpPct < 25
                    ? 'bg-gradient-to-r from-red-600 via-orange-500 to-red-400'
                    : 'bg-gradient-to-r from-emerald-500 via-cyan-400 to-sky-300'
                }`}
                style={{ width: `${playerHpPct}%` }}
              />
            </div>

            <div className="relative h-2.5 sm:h-3 bg-slate-950/90 border border-sky-500/40 skew-bar overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-500 via-purple-500 to-amber-400 transition-all duration-100"
                style={{ width: `${hud.player.energy}%` }}
              />
              {[10, 30, 50, 70].map((mark) => (
                <div key={mark} className="absolute top-0 bottom-0 w-[1px] bg-white/40" style={{ left: `${mark}%` }} />
              ))}
            </div>

            <div className="flex items-center justify-between text-[10px] sm:text-xs text-sky-300 font-semibold">
              <span className="flex items-center gap-1">
                <Zap className="w-3 h-3 text-amber-300" />
                ENERGÍA {hud.player.energy}%
              </span>
              <span className="text-slate-400 hidden sm:inline">RES {hud.player.resistance}%</span>
            </div>

            <div className="flex flex-wrap gap-1 mt-0.5">
              {hud.player.isShielding && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold bg-sky-500/30 border border-sky-400 text-sky-200 rounded">
                  ESCUDO ACTIVO
                </span>
              )}
              {hud.player.isParalyzed && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold bg-yellow-500/30 border border-yellow-400 text-yellow-200 rounded animate-pulse">
                  PARALIZADO {hud.player.paralyzedTimer}s
                </span>
              )}
              {hud.player.combo >= 2 && (
                <span
                  key={hud.player.combo}
                  className="px-2 py-0.5 text-xs sm:text-sm font-black italic bg-amber-500/25 border border-amber-400 text-amber-300 rounded animate-combo-pop"
                >
                  {hud.player.combo} HITS!
                </span>
              )}
            </div>
          </div>

          {/* CENTER: TIMER, SCORE, UTILITY BUTTONS */}
          <div className="flex flex-col items-center gap-1">
            <div className="flex items-center gap-1">
              <button
                onClick={onPause}
                disabled={editingHud}
                title="Pausa (ESC)"
                className="pointer-events-auto p-1.5 rounded bg-slate-900/85 hover:bg-slate-800 border border-slate-600 text-slate-200 transition cursor-pointer"
              >
                <Pause className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
              <div className="px-2.5 sm:px-3 py-1 rounded bg-slate-950/90 border-2 border-amber-400/80 shadow-lg text-center min-w-[48px] sm:min-w-[54px]">
                <div className="text-base sm:text-2xl font-black leading-none text-amber-300 font-mono">
                  {hud.roundTime}
                </div>
              </div>
              <button
                onClick={onToggleMute}
                disabled={editingHud}
                title={muted ? 'Activar sonido' : 'Silenciar'}
                className="pointer-events-auto p-1.5 rounded bg-slate-900/85 hover:bg-slate-800 border border-slate-600 text-slate-200 transition cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                )}
              </button>
              <button
                onClick={onToggleTouch}
                disabled={editingHud}
                title="Mostrar/ocultar controles táctiles"
                className={`pointer-events-auto p-1.5 rounded border transition cursor-pointer ${
                  showTouchControls
                    ? 'bg-amber-500/30 border-amber-400 text-amber-200'
                    : 'bg-slate-900/85 hover:bg-slate-800 border-slate-600 text-slate-300'
                }`}
              >
                <Gamepad2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
              <button
                onClick={onStartEditHud}
                disabled={editingHud}
                title="Editar posición, tamaño y opacidad del HUD"
                className="pointer-events-auto p-1.5 rounded bg-sky-600/30 hover:bg-sky-500/45 border border-sky-400/70 text-sky-200 transition cursor-pointer"
              >
                <Move className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
              <button
                onClick={onToggleFullscreen}
                disabled={editingHud}
                title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
                className={`pointer-events-auto p-1.5 rounded border transition cursor-pointer ${
                  isFullscreen
                    ? 'bg-emerald-600/35 border-emerald-400 text-emerald-200'
                    : 'bg-slate-900/85 hover:bg-slate-800 border-slate-600 text-slate-200'
                }`}
              >
                {isFullscreen ? (
                  <Minimize className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                ) : (
                  <Maximize className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                )}
              </button>
            </div>

            <div className="text-center">
              <div className="text-[10px] sm:text-xs font-bold text-amber-200 tracking-wider">
                PTS: {hud.score.toLocaleString()} · <span style={{ color: title.color }}>{title.name}</span>
              </div>
              <div
                className={`mt-0.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                  hud.stageBurningFloor
                    ? 'bg-red-950/80 border-orange-500/80 text-orange-300'
                    : hud.stageZeroG
                      ? 'bg-sky-950/80 border-amber-400/80 text-amber-200'
                      : 'bg-slate-900/80 border-slate-600 text-slate-300'
                }`}
              >
                {hud.stageBurningFloor && <Flame className="w-3 h-3 text-orange-400" />}
                {hud.stageZeroG && <Sparkles className="w-3 h-3 text-amber-300" />}
                <span>
                  {hud.stageName.toUpperCase()} · {hud.stageRuleLabel}
                </span>
              </div>
            </div>
          </div>

          {/* ENEMY HEALTH & ENERGY */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-1 text-xs sm:text-sm font-bold tracking-wide">
              <span className="text-[11px] text-slate-300 font-mono">
                {hud.enemy.hp}/{hud.enemy.maxHp}
              </span>
              <div className="flex items-center gap-1.5 truncate">
                {(hud.enemy.role === 'maestro' || hud.isHordeMode) && (
                  <span className="px-1.5 py-0.5 text-[10px] rounded bg-amber-500/25 border border-amber-400/70 text-amber-300">
                    {hud.isHordeMode ? `JEFE OL.${hud.waveOrStage}` : 'JEFE'}
                  </span>
                )}
                <span className={`px-1.5 py-0.5 text-[10px] rounded border ${FACTION_STYLE[hud.enemy.faction].badge}`}>
                  {FACTION_STYLE[hud.enemy.faction].label}
                </span>
                <span className="text-white drop-shadow uppercase truncate">{hud.enemy.name}</span>
              </div>
            </div>

            <div className="h-4 sm:h-5 bg-slate-950/90 border border-slate-600/80 skew-bar-right overflow-hidden shadow-lg flex justify-end">
              <div
                className="h-full bg-gradient-to-l from-red-600 via-rose-500 to-amber-400 transition-all duration-100"
                style={{ width: `${enemyHpPct}%` }}
              />
            </div>

            <div className="h-2.5 sm:h-3 bg-slate-950/90 border border-rose-500/40 skew-bar-right overflow-hidden flex justify-end">
              <div
                className="h-full bg-gradient-to-l from-red-500 via-orange-500 to-amber-300 transition-all duration-100"
                style={{ width: `${hud.enemy.energy}%` }}
              />
            </div>

            <div className="flex items-center justify-end gap-2 text-[10px] sm:text-xs text-rose-300 font-semibold">
              {hud.enemy.isParalyzed && (
                <span className="px-1.5 py-0.5 text-[10px] font-bold bg-yellow-500/30 border border-yellow-400 text-yellow-200 rounded animate-pulse">
                  PARALIZADO {hud.enemy.paralyzedTimer}s
                </span>
              )}
              <span>ENERGÍA {hud.enemy.energy}%</span>
            </div>

            {/* SURVIVAL HORDE MINIONS */}
            {hud.isHordeMode && (
              <div className="flex flex-wrap items-center justify-end gap-1 mt-0.5">
                <span className="text-[9px] font-bold uppercase tracking-wider text-amber-300/90">
                  Secuaces ({hud.minions.length}):
                </span>
                {hud.minions.map((m) => {
                  const pct = Math.max(0, Math.min(100, (m.hp / m.maxHp) * 100));
                  return (
                    <div
                      key={m.uid}
                      className="px-1.5 py-0.5 rounded bg-slate-950/85 border border-rose-500/40 min-w-[64px]"
                    >
                      <div className="flex items-center justify-between gap-1 text-[9px] font-bold text-slate-200 leading-none">
                        <span className="truncate max-w-[50px]">{m.name}</span>
                        {m.isParalyzed && <span className="text-yellow-300">⚡</span>}
                      </div>
                      <div className="mt-0.5 h-1 bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-orange-400 transition-all duration-100" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* BURNING FLOOR 2-SECOND JUMP WARNING BAR */}
        {showBurnBar && hud.matchStatus === 'fighting' && !editingHud && (
          <div
            className={`mt-2 max-w-md mx-auto px-3 py-1 rounded-lg border text-center transition ${
              burnRatio > 0.65 ? 'animate-fire-warn' : 'bg-red-950/75 border-orange-500/50'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-bold text-orange-200">
              <span className="flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-orange-400" />
                SUELO ARDIENDO — ¡SALTA ANTES DE 2s!
              </span>
              <span className="font-mono text-amber-300">
                {Math.max(0, 2.0 - hud.player.groundBurnTimer).toFixed(1)}s
              </span>
            </div>
            <div className="mt-1 h-1.5 bg-slate-950 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-400 via-orange-500 to-red-600 transition-all duration-75"
                style={{ width: `${burnRatio * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* ================================================================= */}
      {/* CENTER ANNOUNCEMENTS & ITEM ALERTS                                */}
      {/* ================================================================= */}
      {!editingHud && (
        <div className="fixed inset-0 flex flex-col items-center justify-center pointer-events-none px-4">
          {hud.bannerText && (
            <div key={hud.bannerText} className="text-center animate-banner-slam">
              <div
                className="font-display text-3xl sm:text-5xl md:text-6xl font-black uppercase drop-shadow-[0_4px_20px_rgba(0,0,0,0.9)]"
                style={{ color: hud.bannerColor }}
              >
                {hud.bannerText}
              </div>
              {hud.bannerSubtext && (
                <div className="mt-1 px-4 py-1 inline-block rounded-full bg-slate-950/80 border border-white/20 text-xs sm:text-sm font-bold tracking-widest text-white">
                  {hud.bannerSubtext}
                </div>
              )}
            </div>
          )}

          {hud.itemAlert && (
            <div className="mt-3 px-4 py-1 rounded-full bg-slate-950/85 border border-cyan-400/60 text-cyan-200 text-xs sm:text-sm font-bold shadow-lg">
              {hud.itemAlert}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* 2. FIVE ENERGY POWER BUTTONS + LIVE COMBO NOTATION                */}
      {/* ================================================================= */}
      <div
        {...makeDragHandlers('powers')}
        style={{
          left: `${activeLayout.powers.xPct}%`,
          top: `${activeLayout.powers.yPct}%`,
          transform: `translate(-50%, -50%) scale(${activeLayout.powers.scale})`,
          opacity: activeLayout.powers.opacity,
          touchAction: editingHud ? 'none' : 'auto',
        }}
        className={`fixed z-20 max-w-[96vw] ${editOutlineClass('powers')}`}
      >
        {editingHud && (
          <div className="text-center text-[10px] font-black uppercase tracking-widest text-amber-300 mb-1">
            ✥ {WIDGET_LABELS.powers}
          </div>
        )}
        <div className="flex items-center justify-center gap-1.5 flex-wrap">
          {POWER_TIERS.map((p) => {
            const ready = hud.player.energy >= p.energyCost && hud.matchStatus === 'fighting';
            const comboText = formatComboRule(combos.moves[p.tier], bindings);
            return (
              <button
                key={p.tier}
                onClick={() => !editingHud && onPower(p.tier)}
                disabled={!ready || editingHud}
                title={`Combinación: ${comboText}`}
                className={`pointer-events-auto relative px-2 sm:px-3 py-1 rounded-lg border text-center transition-all active:scale-95 ${
                  ready
                    ? 'bg-slate-950/90 text-white cursor-pointer animate-pulse-glow'
                    : 'bg-slate-950/65 border-slate-700/70 text-slate-400 cursor-not-allowed'
                }`}
                style={
                  ready
                    ? {
                        borderColor: p.color,
                        boxShadow: `0 0 14px ${p.glow}`,
                      }
                    : undefined
                }
              >
                <div className="flex items-center justify-center gap-1">
                  <span className="text-[10px] sm:text-xs font-extrabold tracking-wide uppercase">
                    {p.shortLabel}
                  </span>
                  <span
                    className="text-[9px] font-mono font-bold"
                    style={{ color: ready ? p.color : undefined }}
                  >
                    {p.energyCost}%
                  </span>
                </div>
                <div
                  className="text-[8px] sm:text-[9px] font-bold tracking-tight leading-tight opacity-90 max-w-[135px] truncate"
                  style={{ color: ready ? p.color : '#94a3b8' }}
                >
                  {comboText}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================================================================= */}
      {/* 3. SLIDABLE VIRTUAL JOYSTICK (MOBILE / APK TOUCH OR EDIT MODE)    */}
      {/* ================================================================= */}
      {(showTouchControls || editingHud) && (
        <div
          {...makeDragHandlers('joystick')}
          style={{
            left: `${activeLayout.joystick.xPct}%`,
            top: `${activeLayout.joystick.yPct}%`,
            transform: `translate(-50%, -50%) scale(${activeLayout.joystick.scale})`,
            opacity: activeLayout.joystick.opacity,
            touchAction: 'none',
          }}
          className={`fixed z-20 pointer-events-auto flex flex-col items-center ${editOutlineClass('joystick')}`}
        >
          {editingHud && (
            <div className="text-[10px] font-black uppercase tracking-widest text-amber-300 mb-1">
              ✥ {WIDGET_LABELS.joystick}
            </div>
          )}
          <VirtualJoystick
            disabled={editingHud}
            onMove={onJoystickMove}
            onDirectionPulse={onDirectionPulse}
          />
          <span className="mt-1 text-[9px] font-bold tracking-wider uppercase text-sky-200/75 bg-slate-950/60 px-2 py-0.5 rounded-full">
            Deslizar · 2× Telep
          </span>
        </div>
      )}

      {/* ================================================================= */}
      {/* 4. ACTION BUTTONS CLUSTER (MOBILE / APK TOUCH OR EDIT MODE)       */}
      {/* ================================================================= */}
      {(showTouchControls || editingHud) && (
        <div
          {...makeDragHandlers('actions')}
          style={{
            left: `${activeLayout.actions.xPct}%`,
            top: `${activeLayout.actions.yPct}%`,
            transform: `translate(-50%, -50%) scale(${activeLayout.actions.scale})`,
            opacity: activeLayout.actions.opacity,
            touchAction: editingHud ? 'none' : 'manipulation',
          }}
          className={`fixed z-20 pointer-events-auto ${editOutlineClass('actions')}`}
        >
          {editingHud && (
            <div className="text-center text-[10px] font-black uppercase tracking-widest text-amber-300 mb-1">
              ✥ {WIDGET_LABELS.actions}
            </div>
          )}
          <div className="grid grid-cols-3 gap-1.5 w-[216px] sm:w-[244px]">
            <button
              onPointerDown={(e) => {
                if (editingHud) return;
                e.preventDefault();
                onAction('paralysis');
              }}
              disabled={hud.player.paralysisCd > 0 && !editingHud}
              className={`h-11 sm:h-12 px-1.5 rounded-xl border font-bold text-[10px] sm:text-xs flex flex-col items-center justify-center active:scale-95 ${
                hud.player.paralysisCd > 0
                  ? 'bg-slate-950/70 border-slate-700 text-slate-500'
                  : 'bg-yellow-500/25 border-yellow-400 text-yellow-200'
              }`}
            >
              <span>PARÁL</span>
              <span className="text-[9px] font-mono">
                {hud.player.paralysisCd > 0 ? `${hud.player.paralysisCd}s` : formatKeyCode(bindings.paralysis)}
              </span>
            </button>

            <button
              {...holdProps(
                () => onShieldChange(true),
                () => onShieldChange(false)
              )}
              className={`h-11 sm:h-12 px-1.5 rounded-xl border font-bold text-[10px] sm:text-xs flex flex-col items-center justify-center ${
                hud.player.isShielding
                  ? 'bg-sky-500/45 border-sky-300 text-white'
                  : 'bg-sky-900/55 border-sky-500/70 text-sky-200'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span className="text-[9px]">ESCUDO</span>
            </button>

            <button
              onPointerDown={(e) => {
                if (editingHud) return;
                e.preventDefault();
                onAction('jump');
              }}
              disabled={!hud.player.canJump && !editingHud}
              className={`h-11 sm:h-12 px-1.5 rounded-xl border font-bold text-[10px] sm:text-xs flex flex-col items-center justify-center ${
                hud.player.canJump
                  ? 'bg-emerald-600/35 active:bg-emerald-500/60 border-emerald-400 text-emerald-100'
                  : 'bg-slate-950/70 border-slate-700 text-slate-500'
              }`}
            >
              <span>SALTO</span>
              <span className="text-[9px]">{hud.player.canJump ? '↑' : 'NO'}</span>
            </button>

            <button
              onPointerDown={(e) => {
                if (editingHud) return;
                e.preventDefault();
                onAction('punch');
              }}
              className="h-12 sm:h-14 rounded-xl bg-red-600/45 active:bg-red-500/75 border border-red-400 text-white font-black text-xs flex flex-col items-center justify-center"
            >
              <span>PUÑO</span>
              <span className="text-[10px] opacity-85">{formatKeyCode(bindings.punch)}</span>
            </button>

            <button
              onPointerDown={(e) => {
                if (editingHud) return;
                e.preventDefault();
                onAction('kick');
              }}
              className="h-12 sm:h-14 rounded-xl bg-orange-600/45 active:bg-orange-500/75 border border-orange-400 text-white font-black text-xs flex flex-col items-center justify-center"
            >
              <span>PATADA</span>
              <span className="text-[10px] opacity-85">{formatKeyCode(bindings.kick)}</span>
            </button>

            <button
              onPointerDown={(e) => {
                if (editingHud) return;
                e.preventDefault();
                onAction('specialHit');
              }}
              disabled={hud.player.specialHitCd > 0 && !editingHud}
              className={`h-12 sm:h-14 rounded-xl border font-black text-[10px] sm:text-xs flex flex-col items-center justify-center ${
                hud.player.specialHitCd > 0
                  ? 'bg-slate-950/70 border-slate-700 text-slate-500'
                  : 'bg-amber-500/40 active:bg-amber-500/70 border-amber-400 text-amber-100'
              }`}
            >
              <span>G. ESP.</span>
              <span className="text-[9px] font-mono">
                {hud.player.specialHitCd > 0 ? `${hud.player.specialHitCd}s` : formatKeyCode(bindings.specialHit)}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* DESKTOP COMPACT COOLDOWN & COMBO LEGEND (WHEN TOUCH CONTROLS ARE HIDDEN) */}
      {!showTouchControls && !editingHud && (
        <div className="fixed bottom-2.5 left-1/2 -translate-x-1/2 z-20 max-w-[96vw] flex items-center justify-center gap-2 flex-wrap text-[11px] bg-slate-950/80 border border-slate-700/70 rounded-lg px-3 py-1.5 backdrop-blur-sm">
          <span className="text-slate-300">
            <b className="text-amber-300">{formatKeyCode(bindings.punch)}</b> Puño
          </span>
          <span className="text-slate-600">·</span>
          <span className="text-slate-300">
            <b className="text-orange-300">{formatKeyCode(bindings.kick)}</b> Patada
          </span>
          <span className="text-slate-600">·</span>
          <span className={hud.player.specialHitCd > 0 ? 'text-slate-500' : 'text-amber-200'}>
            <b>{formatKeyCode(bindings.specialHit)}</b> G.Especial{' '}
            {hud.player.specialHitCd > 0 ? `(${hud.player.specialHitCd}s)` : 'LISTO'}
          </span>
          <span className="text-slate-600">·</span>
          <span className={hud.player.paralysisCd > 0 ? 'text-slate-500' : 'text-yellow-300'}>
            <b>{formatKeyCode(bindings.paralysis)}</b> Parálisis{' '}
            {hud.player.paralysisCd > 0 ? `(${hud.player.paralysisCd}s)` : 'LISTO'}
          </span>
          <span className="text-slate-600">·</span>
          <span className="text-sky-300">
            <b>{formatKeyCode(bindings.shield)}</b> Escudo
          </span>
          <span className="text-slate-600">·</span>
          <span className="text-purple-300">
            <b>2× ←/→</b> Telep
          </span>
          <span className="text-slate-600">·</span>
          <span className={hud.player.canJump ? 'text-emerald-300' : 'text-rose-400 line-through'}>
            <b>{formatKeyCode(bindings.jump)}</b> Salto
          </span>
        </div>
      )}

      {/* ================================================================= */}
      {/* FLOATING HUD EDITOR CONTROL PANEL (TOUCH-FRIENDLY!)               */}
      {/* ================================================================= */}
      {editingHud && (
        <div className="pointer-events-auto fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 w-[92vw] max-w-md rounded-2xl bg-slate-950/95 border-2 border-amber-400/80 p-3.5 shadow-2xl space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="font-display text-sm font-black text-amber-300 tracking-wide">
                EDITOR DE HUD TÁCTIL
              </div>
              <div className="text-[11px] text-slate-400">
                Arrastra cualquier elemento en pantalla o ajusta tamaño y opacidad.
              </div>
            </div>
          </div>

          {/* Element selector chips */}
          <div className="grid grid-cols-2 gap-1.5">
            {(['joystick', 'actions', 'powers', 'topHud'] as HudWidgetId[]).map((w) => (
              <button
                key={w}
                onClick={() => setSelectedWidget(w)}
                className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                  selectedWidget === w
                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                    : 'bg-slate-900 text-slate-300 border-slate-700'
                }`}
              >
                {WIDGET_LABELS[w]}
              </button>
            ))}
          </div>

          {/* Scale & Opacity sliders for selected widget */}
          <div className="grid grid-cols-2 gap-3 p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                Tamaño ({Math.round(draftLayout[selectedWidget].scale * 100)}%)
              </label>
              <input
                type="range"
                min={0.65}
                max={1.45}
                step={0.05}
                value={draftLayout[selectedWidget].scale}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setDraftLayout((prev) => ({
                    ...prev,
                    [selectedWidget]: { ...prev[selectedWidget], scale: val },
                  }));
                }}
                className="w-full accent-amber-400"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">
                Opacidad ({Math.round(draftLayout[selectedWidget].opacity * 100)}%)
              </label>
              <input
                type="range"
                min={0.35}
                max={1.0}
                step={0.05}
                value={draftLayout[selectedWidget].opacity}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setDraftLayout((prev) => ({
                    ...prev,
                    [selectedWidget]: { ...prev[selectedWidget], opacity: val },
                  }));
                }}
                className="w-full accent-sky-400"
              />
            </div>
          </div>

          {/* Save / Reset / Cancel */}
          <div className="flex items-center justify-between gap-2">
            <button
              onClick={() => setDraftLayout(JSON.parse(JSON.stringify(DEFAULT_HUD_LAYOUT)))}
              className="flex items-center gap-1 px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Restablecer
            </button>
            <div className="flex items-center gap-1.5">
              <button
                onClick={onCancelEditHud}
                className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={() => onSaveHudLayout(draftLayout)}
                className="flex items-center gap-1 px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black cursor-pointer"
              >
                <Check className="w-4 h-4" /> Guardar HUD
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
