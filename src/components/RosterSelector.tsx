import React, { useMemo, useState } from 'react';
import {
  ArrowUpCircle,
  Crown,
  Flame,
  Lock,
  Maximize,
  Minimize,
  Play,
  Settings,
  Shield,
  Sparkles,
  Swords,
  Unlock,
  UserCheck,
  UserPlus,
  Zap,
} from 'lucide-react';
import { isFighterUnlocked } from '../data/characters';
import {
  Faction,
  FighterDefinition,
  GameConfig,
  GameMode,
  SaveProgress,
  UserAccount,
} from '../types/game';
import { applyFighterUpgrades, getAttributeUpgradeCost } from '../utils/accounts';
import { getUnlockHintFromList } from '../utils/gameConfig';

interface RosterSelectorProps {
  config: GameConfig;
  mode: GameMode;
  progress: SaveProgress;
  activeAccount: UserAccount | null;
  isAdminAuthenticated: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  selectedPlayerId: string;
  selectedEnemyId: string;
  selectedStageId: string;
  onSelectPlayer: (id: string) => void;
  onSelectEnemy: (id: string) => void;
  onSelectStage: (id: string) => void;
  onChangeMode: (mode: GameMode) => void;
  onToggleCreatorUnlock: () => void;
  onOpenAccount: (fighterId?: string) => void;
  onOpenAdmin: () => void;
  onStartFight: () => void;
  onBack: () => void;
}

const FACTION_META: Record<Faction, { label: string; chip: string; glow: string }> = {
  cielo: { label: 'Cielo', chip: 'bg-sky-500/20 text-sky-300 border-sky-400/50', glow: '#38bdf8' },
  infierno: { label: 'Infierno', chip: 'bg-red-600/20 text-red-300 border-red-500/50', glow: '#ef4444' },
  tierra: { label: 'Tierra', chip: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50', glow: '#10b981' },
};

export const RosterSelector: React.FC<RosterSelectorProps> = ({
  config,
  mode,
  progress,
  activeAccount,
  isAdminAuthenticated,
  isFullscreen,
  onToggleFullscreen,
  selectedPlayerId,
  selectedEnemyId,
  selectedStageId,
  onSelectPlayer,
  onSelectEnemy,
  onSelectStage,
  onChangeMode,
  onToggleCreatorUnlock,
  onOpenAccount,
  onOpenAdmin,
  onStartFight,
  onBack,
}) => {
  const [factionFilter, setFactionFilter] = useState<'all' | Faction>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | 'comun' | 'maestro'>('all');
  const [inspectId, setInspectId] = useState<string>(selectedPlayerId);

  const fighters = config.fighters;
  const stages = config.stages;

  const filtered = useMemo(() => {
    return fighters
      .filter((f) => {
        if (factionFilter !== 'all' && f.faction !== factionFilter) return false;
        if (roleFilter !== 'all' && f.role !== roleFilter) return false;
        return true;
      })
      .sort((a, b) => a.level - b.level || (a.role === 'comun' ? -1 : 1));
  }, [fighters, factionFilter, roleFilter]);

  const inspectedBase: FighterDefinition =
    fighters.find((f) => f.id === inspectId) ??
    fighters.find((f) => f.id === selectedPlayerId) ??
    fighters[0];
  const inspectedUpgrades = activeAccount?.fighterUpgrades[inspectedBase.id];
  const inspected = applyFighterUpgrades(inspectedBase, inspectedUpgrades);
  const inspectedUnlocked = isFighterUnlocked(inspectedBase, progress);

  const unlockedCount = fighters.filter((f) => isFighterUnlocked(f, progress)).length;
  const mastersCount = fighters.filter((f) => f.role === 'maestro').length;
  const commonsCount = fighters.length - mastersCount;

  const handleCardClick = (f: FighterDefinition) => {
    setInspectId(f.id);
    if (isFighterUnlocked(f, progress)) {
      onSelectPlayer(f.id);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex flex-col bg-[#07080f]/95 text-slate-100">
      {/* HEADER BAR */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-800 bg-slate-950/90">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700"
          >
            ← MENÚ
          </button>
          <div>
            <h1 className="font-display text-base sm:text-xl font-black tracking-wider text-amber-300">
              SELECCIÓN DE LUCHADORES · CIELINFIER
            </h1>
            <p className="text-[11px] text-slate-400">
              {unlockedCount}/{fighters.length} desbloqueados ({mastersCount} Maestros · {commonsCount} Comunes)
            </p>
          </div>
        </div>

        {/* MODE SWITCHER */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              { id: 'adventure', label: 'Aventura (Niv. 1–10)' },
              { id: 'survival', label: 'Supervivencia' },
              { id: 'duel', label: 'Duelo / Escenarios' },
            ] as Array<{ id: GameMode; label: string }>
          ).map((m) => (
            <button
              key={m.id}
              onClick={() => onChangeMode(m.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                mode === m.id
                  ? 'bg-amber-500 text-slate-950 border-amber-300 shadow'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              {m.label}
            </button>
          ))}

          {/* OPTIONAL PLAYER ACCOUNT / UPGRADES */}
          <button
            onClick={() => onOpenAccount(inspectedUnlocked ? inspectedBase.id : undefined)}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/60 text-sky-200 transition cursor-pointer"
          >
            {activeAccount ? (
              <>
                <UserCheck className="w-3.5 h-3.5 text-sky-400" />
                <span>@{activeAccount.username}</span>
                <span className="text-amber-300 font-black">({activeAccount.upgradePoints} PTS)</span>
              </>
            ) : (
              <>
                <UserPlus className="w-3.5 h-3.5 text-sky-400" />
                <span>Cuenta / Mejoras</span>
              </>
            )}
          </button>

          {/* ADMIN & MODO CREADOR — COMPLETELY HIDDEN UNLESS ADMIN IS AUTHENTICATED */}
          {isAdminAuthenticated && (
            <>
              <button
                onClick={onToggleCreatorUnlock}
                title="Modo Creador: desbloquea temporalmente todos los personajes para probarlos"
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                  progress.creatorUnlockAll
                    ? 'bg-purple-600/35 border-purple-400 text-purple-200'
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-400'
                }`}
              >
                {progress.creatorUnlockAll ? (
                  <Unlock className="w-3.5 h-3.5" />
                ) : (
                  <Lock className="w-3.5 h-3.5" />
                )}
                Modo Creador
              </button>

              <button
                onClick={onOpenAdmin}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold bg-amber-500/25 hover:bg-amber-500/40 border border-amber-400 text-amber-200 transition cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" />
                Admin
              </button>
            </>
          )}

          <button
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
            className={`p-1.5 rounded-lg border transition cursor-pointer ${
              isFullscreen
                ? 'bg-emerald-600/30 border-emerald-400/70 text-emerald-200'
                : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
            }`}
          >
            {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* MAIN SPLIT: LEFT ROSTER GRID · RIGHT FIGHTER INSPECTOR & START */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[1fr_360px]">
        {/* LEFT: FILTERS + FIGHTER CARDS */}
        <div className="flex flex-col min-h-0 border-r border-slate-800">
          <div className="flex flex-wrap items-center gap-1.5 px-4 py-2.5 bg-slate-900/50 border-b border-slate-800">
            {(['all', 'cielo', 'infierno', 'tierra'] as const).map((fac) => (
              <button
                key={fac}
                onClick={() => setFactionFilter(fac)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold uppercase border transition ${
                  factionFilter === fac
                    ? 'bg-white text-slate-950 border-white'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                }`}
              >
                {fac === 'all' ? 'Todos los Bandos' : FACTION_META[fac].label}
              </button>
            ))}
            <div className="w-px h-4 bg-slate-700 mx-1 hidden sm:block" />
            {(['all', 'comun', 'maestro'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setRoleFilter(r)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold uppercase border transition ${
                  roleFilter === r
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                }`}
              >
                {r === 'all' ? 'Todos' : r === 'maestro' ? 'Maestros (11)' : 'Comunes'}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto custom-scroll p-3 sm:p-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2.5 content-start">
            {filtered.map((f) => {
              const unlocked = isFighterUnlocked(f, progress);
              const isSelected = selectedPlayerId === f.id;
              const isInspected = inspectId === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => handleCardClick(f)}
                  className={`relative group flex flex-col justify-between p-2.5 rounded-xl border text-left transition ${
                    isSelected
                      ? 'bg-amber-500/15 border-amber-400 ring-2 ring-amber-400/40'
                      : isInspected
                        ? 'bg-slate-800/90 border-sky-400/70'
                        : unlocked
                          ? 'bg-slate-900/80 hover:bg-slate-800/80 border-slate-700/80'
                          : 'bg-slate-950/85 border-slate-800/70 opacity-75 hover:opacity-100'
                  }`}
                >
                  {/* Color Crest Avatar */}
                  <div className="flex items-center justify-between gap-1 mb-2">
                    <div
                      className="w-9 h-9 rounded-lg flex items-center justify-center font-display font-black text-sm border shadow-inner"
                      style={{
                        background: unlocked
                          ? `linear-gradient(135deg, ${f.appearance.primaryColor}, ${f.appearance.secondaryColor})`
                          : '#0f172a',
                        borderColor: unlocked ? f.appearance.accentColor : '#334155',
                        color: unlocked ? '#ffffff' : '#64748b',
                      }}
                    >
                      {unlocked ? f.name.slice(0, 2).toUpperCase() : <Lock className="w-4 h-4" />}
                    </div>
                    <div className="flex flex-col items-end gap-0.5">
                      <span className="text-[10px] font-mono font-bold text-amber-300">Nv.{f.level}</span>
                      {f.role === 'maestro' && (
                        <span className="inline-flex items-center gap-0.5 px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[9px] font-bold">
                          <Crown className="w-2.5 h-2.5" /> JEFE
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs sm:text-sm font-extrabold text-white truncate">{f.name}</div>
                    <div className="text-[10px] text-slate-400 truncate">{f.archetype}</div>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-1">
                    <span className={`px-1.5 py-0.5 text-[9px] font-bold uppercase rounded border ${FACTION_META[f.faction].chip}`}>
                      {FACTION_META[f.faction].label}
                    </span>
                    {!f.canJump && (
                      <span className="text-[9px] font-bold text-rose-300 bg-rose-950/70 px-1 rounded">
                        No salta
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* RIGHT: INSPECTOR + DUEL STAGE/RIVAL PICKER + FIGHT CTA */}
        <div className="flex flex-col justify-between bg-slate-950 p-4 overflow-y-auto custom-scroll">
          <div className="space-y-3">
            {/* Inspected Fighter Banner */}
            <div
              className="p-3.5 rounded-xl border"
              style={{
                borderColor: inspectedUnlocked ? inspected.appearance.accentColor : '#334155',
                background: `linear-gradient(145deg, rgba(15,23,42,0.95), ${inspected.appearance.primaryColor}33)`,
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className={`px-1.5 py-0.5 text-[10px] font-bold uppercase rounded border ${FACTION_META[inspected.faction].chip}`}>
                      {FACTION_META[inspected.faction].label}
                    </span>
                    <span className="text-xs font-bold text-amber-300">
                      Nivel {inspected.level} · {inspected.role === 'maestro' ? 'Maestro / Jefe' : 'Común'}
                    </span>
                  </div>
                  <h2 className="mt-1 font-display text-2xl font-black text-white">{inspected.name}</h2>
                  <p className="text-xs font-semibold text-amber-200/90">{inspected.archetype}</p>
                </div>
                {!inspectedUnlocked && (
                  <span className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[10px] font-bold text-slate-300 flex items-center gap-1">
                    <Lock className="w-3 h-3 text-amber-400" /> BLOQUEADO
                  </span>
                )}
              </div>

              <p className="mt-2 text-xs text-slate-300 leading-relaxed">{inspected.description}</p>

              {!inspectedUnlocked && (
                <div className="mt-2.5 p-2 rounded-lg bg-amber-500/10 border border-amber-500/40 text-[11px] font-semibold text-amber-200">
                  Desbloqueo: {getUnlockHintFromList(inspected, fighters)}
                </div>
              )}

              {/* Stats Grid (with Registered User Attribute Upgrades!) */}
              <div className="mt-3 grid grid-cols-2 gap-1.5 text-[11px]">
                <div className="px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 flex justify-between">
                  <span className="text-slate-400">Vida</span>
                  <span className="font-bold text-emerald-300">
                    {inspected.stats.maxHp}
                    {inspected.stats.maxHp > inspectedBase.stats.maxHp && (
                      <span className="ml-1 text-[10px] text-emerald-400">
                        (+{inspected.stats.maxHp - inspectedBase.stats.maxHp})
                      </span>
                    )}
                  </span>
                </div>
                <div className="px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 flex justify-between">
                  <span className="text-slate-400">Fuerza</span>
                  <span className="font-bold text-orange-300">
                    {inspected.stats.strength} PF
                    {inspected.stats.strength > inspectedBase.stats.strength && (
                      <span className="ml-1 text-[10px] text-emerald-400">
                        (+{inspected.stats.strength - inspectedBase.stats.strength})
                      </span>
                    )}
                  </span>
                </div>
                <div className="px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 flex justify-between">
                  <span className="text-slate-400">Velocidad</span>
                  <span className="font-bold text-sky-300">
                    {inspected.stats.speed} km/h
                    {inspected.stats.speed > inspectedBase.stats.speed && (
                      <span className="ml-1 text-[10px] text-emerald-400">
                        (+{inspected.stats.speed - inspectedBase.stats.speed})
                      </span>
                    )}
                  </span>
                </div>
                <div className="px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 flex justify-between">
                  <span className="text-slate-400">Resistencia</span>
                  <span className="font-bold text-purple-300">
                    {inspected.stats.resistance}%
                    {inspected.stats.resistance > inspectedBase.stats.resistance && (
                      <span className="ml-1 text-[10px] text-emerald-400">
                        (+{inspected.stats.resistance - inspectedBase.stats.resistance}%)
                      </span>
                    )}
                  </span>
                </div>
              </div>

              {/* Quick Attribute Upgrade CTA for Unlocked Fighters */}
              {inspectedUnlocked && (
                <div className="mt-2.5">
                  {activeAccount ? (
                    <button
                      onClick={() => onOpenAccount(inspectedBase.id)}
                      className="w-full py-1.5 px-3 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 text-[11px] font-bold text-amber-200 flex items-center justify-between transition cursor-pointer"
                    >
                      <span className="flex items-center gap-1.5">
                        <ArrowUpCircle className="w-3.5 h-3.5 text-amber-400" />
                        Mejorar Atributos ({getAttributeUpgradeCost(inspectedBase, 0)}+ PTS)
                      </span>
                      <span className="font-mono font-black text-amber-300">
                        Tienes {activeAccount.upgradePoints} PTS
                      </span>
                    </button>
                  ) : (
                    <button
                      onClick={() => onOpenAccount()}
                      className="w-full py-1.5 px-3 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-700 text-[10px] font-semibold text-sky-300 flex items-center justify-center gap-1.5 transition cursor-pointer"
                    >
                      <UserPlus className="w-3 h-3" />
                      Regístrate opcionalmente para mejorar atributos con tus Títulos
                    </button>
                  )}
                </div>
              )}

              {/* Weapon & Special Rules */}
              <div className="mt-2.5 space-y-1 text-[11px]">
                <div className="flex items-center gap-1.5 text-slate-300">
                  <Swords className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="text-slate-400">Arma:</span>
                  <span className="font-bold text-white truncate">{inspected.weaponLabel}</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-300">
                  <Zap className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span className="text-slate-400">Poderes:</span>
                  <span className="font-semibold text-sky-200 truncate">{inspected.powers.join(', ')}</span>
                </div>
                <div className="flex flex-wrap gap-1 pt-1">
                  {!inspected.canJump && (
                    <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/50 text-rose-200 text-[10px] font-bold">
                      Regla Única: No puede saltar
                    </span>
                  )}
                  {inspected.fireImmune && (
                    <span className="px-2 py-0.5 rounded bg-orange-500/20 border border-orange-500/50 text-orange-200 text-[10px] font-bold flex items-center gap-1">
                      <Flame className="w-3 h-3" /> Resiste fuego
                    </span>
                  )}
                  {inspected.stats.resistance >= 110 && (
                    <span className="px-2 py-0.5 rounded bg-sky-500/20 border border-sky-500/50 text-sky-200 text-[10px] font-bold flex items-center gap-1">
                      <Shield className="w-3 h-3" /> Escudo Supremo
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* DUEL MODE EXTRA PICKERS: STAGE WITH UNIQUE PHYSICS + RIVAL */}
            {mode === 'duel' && (
              <div className="space-y-2.5 p-3 rounded-xl bg-slate-900/70 border border-slate-800">
                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5" /> Escenario 3D (Física Única)
                  </label>
                  <select
                    value={selectedStageId}
                    onChange={(e) => onSelectStage(e.target.value)}
                    className="mt-1 w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-semibold text-white"
                  >
                    {stages.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} — {s.ruleLabel}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
                    Oponente del Duelo
                  </label>
                  <select
                    value={selectedEnemyId}
                    onChange={(e) => onSelectEnemy(e.target.value)}
                    className="mt-1 w-full px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-semibold text-white"
                  >
                    {fighters.map((f) => (
                      <option key={f.id} value={f.id}>
                        Nv.{f.level} · {f.name} ({f.role === 'maestro' ? 'MAESTRO' : 'Común'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {mode === 'adventure' && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-100">
                <div className="font-bold text-amber-300 mb-0.5">Modo Aventura · Torre de 11 Maestros</div>
                <p className="text-[11px] text-slate-300">
                  Derrota al Maestro de cada nivel para desbloquearlo junto con los luchadores comunes del siguiente nivel, hasta enfrentar a Omnyr (Gravedad Cero) y Malver (Suelo en Llamas).
                </p>
              </div>
            )}

            {mode === 'survival' && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-100">
                <div className="font-bold text-emerald-300 mb-0.5">Modo Supervivencia · Hordas y Jefes de Oleada</div>
                <p className="text-[11px] text-slate-300">
                  En cada oleada cualquier personaje actúa como Jefe protegido por secuaces aleatorios. ¡Derrota al Jefe para superar la oleada!
                </p>
              </div>
            )}
          </div>

          {/* PLAY BUTTON */}
          <div className="pt-3 mt-3 border-t border-slate-800">
            <div className="text-[11px] text-slate-400 mb-2 flex justify-between">
              <span>Luchador seleccionado:</span>
              <span className="font-bold text-amber-300">
                {fighters.find((f) => f.id === selectedPlayerId)?.name}
              </span>
            </div>
            <button
              onClick={onStartFight}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 hover:brightness-110 active:scale-[0.98] text-slate-950 font-black tracking-widest uppercase text-sm flex items-center justify-center gap-2 shadow-lg shadow-orange-500/25 transition cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              ¡ENTRAR AL COMBATE 3D!
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
