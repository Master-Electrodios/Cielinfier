import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  Check,
  Copy,
  Download,
  Globe,
  Layers,
  Map as MapIcon,
  Play,
  Plus,
  RotateCcw,
  Lock,
  Save,
  Settings,
  Sliders,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { POWER_TIERS } from '../data/controls';
import {
  AttackStyle,
  ComboOrderMode,
  ComboToken,
  Faction,
  FighterDefinition,
  GameConfig,
  HighScoreEntry,
  PlayerTitle,
  PowerMoveTier,
  SaveProgress,
  StageDefinition,
  WeaponType,
} from '../types/game';
import {
  COMBO_TOKEN_OPTIONS,
  DEFAULT_COMBO_SETTINGS,
  formatComboRule,
  formatComboToken,
} from '../utils/combos';
import {
  deleteUserAccountById,
  getAdminUsername,
  grantPointsToUserById,
  loadUserAccounts,
  updateAdminCredentials,
} from '../utils/accounts';
import {
  buildLadderFromFighters,
  createBlankFighter,
  createBlankStage,
  getDefaultGameConfig,
} from '../utils/gameConfig';

interface AdminPanelModalProps {
  config: GameConfig;
  progress: SaveProgress;
  highScores: HighScoreEntry[];
  onSaveConfig: (next: GameConfig) => void;
  onUpdateProgress: (next: SaveProgress) => void;
  onClearHighScores: () => void;
  onDeleteHighScore: (id: string) => void;
  onTestFighter: (fighterId: string, stageId?: string) => void;
  onTestStage: (stageId: string) => void;
  onAccountsChanged?: () => void;
  onClose: () => void;
}

type AdminTab = 'page' | 'fighters' | 'stages' | 'combos' | 'adventure' | 'security' | 'backup';

const WEAPON_OPTIONS: Array<{ value: WeaponType; label: string }> = [
  { value: 'none', label: 'Sin arma' },
  { value: 'fists', label: 'Puños / Guantes' },
  { value: 'sword', label: 'Espada / Katana' },
  { value: 'trident', label: 'Tridente' },
  { value: 'scythe', label: 'Guadaña' },
  { value: 'staff', label: 'Bastón / Garrote' },
  { value: 'wand', label: 'Varita Mágica' },
  { value: 'whip', label: 'Látigo / Pañuelo' },
  { value: 'chains', label: 'Cadenas' },
  { value: 'gun', label: 'Cañón / Pistola' },
  { value: 'kunai', label: 'Kunai / Shuriken' },
  { value: 'umbrella', label: 'Sombrilla' },
  { value: 'axe', label: 'Hacha Medieval' },
  { value: 'cross', label: 'Cruz de Hierro' },
  { value: 'orb', label: 'Orbe de Energía' },
  { value: 'slingshot', label: 'Resortera' },
];

const STAGE_THEME_OPTIONS: Array<{ value: StageDefinition['theme']; label: string }> = [
  { value: 'earth-dojo', label: 'Templo Marcial (Torii y Linternas)' },
  { value: 'omnyr-heaven', label: 'Cielo de Omnyr (Ángeles, Nubes y Pilares)' },
  { value: 'malver-hell', label: 'Infierno de Malver (Lava, Grietas y Llamas)' },
  { value: 'heaven-citadel', label: 'Ciudadela Celestial (Cristales Flotantes)' },
  { value: 'hell-crypt', label: 'Cripta Sombría (Monolitos y Luna Roja)' },
  { value: 'chaos-void', label: 'Dimensión del Caos (Grieta Dimensional)' },
];

const HAT_OPTIONS = [
  { value: '', label: 'Ninguno' },
  { value: 'wizard', label: 'Sombrero de Mago / Bruja' },
  { value: 'police', label: 'Gorra Policial' },
  { value: 'clown', label: 'Pelo Payaso' },
  { value: 'hood', label: 'Capucha' },
];

const WING_OPTIONS = [
  { value: 'angel', label: 'Ángel' },
  { value: 'demon', label: 'Demonio' },
  { value: 'spectral', label: 'Espectral' },
];

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  config,
  progress,
  highScores,
  onSaveConfig,
  onUpdateProgress,
  onClearHighScores,
  onDeleteHighScore,
  onTestFighter,
  onTestStage,
  onAccountsChanged,
  onClose,
}) => {
  const [tab, setTab] = useState<AdminTab>('fighters');
  const [draft, setDraft] = useState<GameConfig>(() => JSON.parse(JSON.stringify(config)));
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Admin security & registered users management state
  const [adminNewUser, setAdminNewUser] = useState(() => getAdminUsername());
  const [adminNewPass, setAdminNewPass] = useState('');
  const [registeredUsers, setRegisteredUsers] = useState(() => loadUserAccounts());

  // Fighters tab state
  const [fighterSearch, setFighterSearch] = useState('');
  const [fighterFactionFilter, setFighterFactionFilter] = useState<'all' | Faction>('all');
  const [selectedFighterId, setSelectedFighterId] = useState<string>(draft.fighters[0]?.id ?? '');

  // Stages tab state
  const [selectedStageId, setSelectedStageId] = useState<string>(draft.stages[0]?.id ?? '');

  // Backup tab state
  const [importText, setImportText] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const commitDraft = (next: GameConfig) => {
    setDraft(next);
    setDirty(true);
  };

  const handleApplyChanges = () => {
    onSaveConfig(draft);
    setDirty(false);
    showToast('Cambios guardados y aplicados al juego');
  };

  const filteredFighters = useMemo(() => {
    return draft.fighters
      .filter((f) => {
        if (fighterFactionFilter !== 'all' && f.faction !== fighterFactionFilter) return false;
        if (fighterSearch.trim()) {
          const q = fighterSearch.toLowerCase();
          return (
            f.name.toLowerCase().includes(q) ||
            f.id.toLowerCase().includes(q) ||
            f.archetype.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => a.level - b.level || (a.role === 'comun' ? -1 : 1));
  }, [draft.fighters, fighterFactionFilter, fighterSearch]);

  const activeFighter: FighterDefinition | undefined =
    draft.fighters.find((f) => f.id === selectedFighterId) ?? draft.fighters[0];

  const activeStage: StageDefinition | undefined =
    draft.stages.find((s) => s.id === selectedStageId) ?? draft.stages[0];

  const allBosses = useMemo(
    () => draft.fighters.filter((f) => f.role === 'maestro'),
    [draft.fighters]
  );

  // =========================================================================
  // FIGHTER MUTATORS
  // =========================================================================
  const updateFighter = (updater: (f: FighterDefinition) => FighterDefinition) => {
    if (!activeFighter) return;
    const nextFighters = draft.fighters.map((f) =>
      f.id === activeFighter.id ? updater(f) : f
    );
    commitDraft({ ...draft, fighters: nextFighters });
  };

  const handleAddFighter = () => {
    const fresh = createBlankFighter(draft.fighters.length);
    commitDraft({ ...draft, fighters: [...draft.fighters, fresh] });
    setSelectedFighterId(fresh.id);
    showToast(`Creado: ${fresh.name}`);
  };

  const handleDuplicateFighter = () => {
    if (!activeFighter) return;
    const copy: FighterDefinition = JSON.parse(JSON.stringify(activeFighter));
    copy.id = `${activeFighter.id}-copia-${Date.now().toString(36).slice(-4)}`;
    copy.name = `${activeFighter.name} (Copia)`;
    if (copy.unlockAfterBossId === activeFighter.id) {
      copy.unlockAfterBossId = copy.id;
    }
    commitDraft({ ...draft, fighters: [...draft.fighters, copy] });
    setSelectedFighterId(copy.id);
    showToast(`Duplicado: ${copy.name}`);
  };

  const handleDeleteFighter = () => {
    if (!activeFighter || draft.fighters.length <= 2) {
      showToast('Debes mantener al menos 2 personajes en el juego');
      return;
    }
    const nextFighters = draft.fighters.filter((f) => f.id !== activeFighter.id);
    const nextLadder = draft.adventureLadder
      .filter((e) => e.enemyId !== activeFighter.id)
      .map((e, idx) => ({ ...e, stageNumber: idx + 1 }));
    commitDraft({ ...draft, fighters: nextFighters, adventureLadder: nextLadder });
    setSelectedFighterId(nextFighters[0]?.id ?? '');
    showToast(`Eliminado: ${activeFighter.name}`);
  };

  // =========================================================================
  // STAGE MUTATORS
  // =========================================================================
  const updateStage = (updater: (s: StageDefinition) => StageDefinition) => {
    if (!activeStage) return;
    const nextStages = draft.stages.map((s) =>
      s.id === activeStage.id ? updater(s) : s
    );
    commitDraft({ ...draft, stages: nextStages });
  };

  const handleAddStage = () => {
    const fresh = createBlankStage(draft.stages.length);
    commitDraft({ ...draft, stages: [...draft.stages, fresh] });
    setSelectedStageId(fresh.id);
    showToast(`Creado: ${fresh.name}`);
  };

  const handleDuplicateStage = () => {
    if (!activeStage) return;
    const copy: StageDefinition = JSON.parse(JSON.stringify(activeStage));
    copy.id = `${activeStage.id}-copia-${Date.now().toString(36).slice(-4)}`;
    copy.name = `${activeStage.name} (Copia)`;
    commitDraft({ ...draft, stages: [...draft.stages, copy] });
    setSelectedStageId(copy.id);
    showToast(`Duplicado: ${copy.name}`);
  };

  const handleDeleteStage = () => {
    if (!activeStage || draft.stages.length <= 1) {
      showToast('Debe existir al menos 1 escenario');
      return;
    }
    const nextStages = draft.stages.filter((s) => s.id !== activeStage.id);
    const fallbackId = nextStages[0].id;
    const nextLadder = draft.adventureLadder.map((e) =>
      e.stageId === activeStage.id ? { ...e, stageId: fallbackId } : e
    );
    commitDraft({ ...draft, stages: nextStages, adventureLadder: nextLadder });
    setSelectedStageId(fallbackId);
    showToast(`Eliminado: ${activeStage.name}`);
  };

  // =========================================================================
  // ADVENTURE LADDER & TITLES MUTATORS
  // =========================================================================
  const moveLadderItem = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= draft.adventureLadder.length) return;
    const arr = [...draft.adventureLadder];
    const tmp = arr[index];
    arr[index] = arr[target];
    arr[target] = tmp;
    commitDraft({
      ...draft,
      adventureLadder: arr.map((e, i) => ({ ...e, stageNumber: i + 1 })),
    });
  };

  const handleAddLadderEncounter = () => {
    const firstFighter = draft.fighters[0];
    const firstStage = draft.stages[0];
    if (!firstFighter || !firstStage) return;
    const nextNum = draft.adventureLadder.length + 1;
    commitDraft({
      ...draft,
      adventureLadder: [
        ...draft.adventureLadder,
        {
          stageNumber: nextNum,
          level: firstFighter.level,
          enemyId: firstFighter.id,
          stageId: firstStage.id,
          isBoss: firstFighter.role === 'maestro',
          label: `Nivel ${firstFighter.level} · ${firstFighter.name}`,
        },
      ],
    });
  };

  const handleAutoBuildLadder = () => {
    const generated = buildLadderFromFighters(draft.fighters, draft.stages);
    commitDraft({ ...draft, adventureLadder: generated });
    showToast(`Torre regenerada (${generated.length} combates: Comunes → Jefes)`);
  };

  const handleAddTitle = () => {
    const maxMin = draft.titles.reduce((m, t) => Math.max(m, t.minScore), 0);
    const fresh: PlayerTitle = {
      id: `title-${Date.now().toString(36).slice(-4)}`,
      name: 'Nuevo Título Marcial',
      minScore: maxMin + 10000,
      color: '#facc15',
      badge: '★',
    };
    commitDraft({ ...draft, titles: [...draft.titles, fresh] });
  };

  // =========================================================================
  // IMPORT / EXPORT / RESET
  // =========================================================================
  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cielinfier-config-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Archivo JSON descargado');
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(draft, null, 2));
      showToast('JSON copiado al portapapeles');
    } catch {
      showToast('No se pudo copiar automáticamente');
    }
  };

  const handleImportJsonText = (raw: string) => {
    try {
      const parsed = JSON.parse(raw) as Partial<GameConfig>;
      const defaults = getDefaultGameConfig();
      const merged: GameConfig = {
        page: { ...defaults.page, ...(parsed.page ?? {}) },
        rules: { ...defaults.rules, ...(parsed.rules ?? {}) },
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
      setDraft(merged);
      onSaveConfig(merged);
      setDirty(false);
      setSelectedFighterId(merged.fighters[0]?.id ?? '');
      setSelectedStageId(merged.stages[0]?.id ?? '');
      showToast('Configuración JSON importada y aplicada');
    } catch {
      showToast('JSON inválido: revisa la sintaxis');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleImportJsonText(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleResetSection = (section: 'all' | 'page' | 'fighters' | 'stages' | 'adventure') => {
    const defs = getDefaultGameConfig();
    if (section === 'all') {
      setDraft(defs);
      onSaveConfig(defs);
      setDirty(false);
      setSelectedFighterId(defs.fighters[0]?.id ?? '');
      setSelectedStageId(defs.stages[0]?.id ?? '');
      showToast('Todo restaurado a los valores originales');
      return;
    }
    if (section === 'page') {
      commitDraft({ ...draft, page: defs.page, rules: defs.rules });
      showToast('Página y reglas restauradas (pulsa Guardar)');
    } else if (section === 'fighters') {
      commitDraft({ ...draft, fighters: defs.fighters });
      setSelectedFighterId(defs.fighters[0]?.id ?? '');
      showToast('Personajes restaurados (pulsa Guardar)');
    } else if (section === 'stages') {
      commitDraft({ ...draft, stages: defs.stages });
      setSelectedStageId(defs.stages[0]?.id ?? '');
      showToast('Escenarios restaurados (pulsa Guardar)');
    } else if (section === 'adventure') {
      commitDraft({ ...draft, adventureLadder: defs.adventureLadder, titles: defs.titles });
      showToast('Torre y títulos restaurados (pulsa Guardar)');
    }
  };

  const inputCls =
    'w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 focus:border-amber-400 focus:outline-none text-xs text-white';
  const labelCls = 'block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-2 sm:p-4">
      <div className="w-full max-w-6xl h-[92vh] flex flex-col rounded-2xl bg-[#090c16] border border-amber-500/45 shadow-2xl overflow-hidden">
        {/* TOP HEADER */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center">
              <Settings className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="font-display text-base sm:text-lg font-black text-amber-300 tracking-wide">
                PANEL DE ADMINISTRADOR · CIELINFIER STUDIO
              </h2>
              <p className="text-[11px] text-slate-400">
                Edita, agrega o quita página, estadísticas, personajes, escenarios, físicas y progresión.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {toast && (
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-[11px] font-bold flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> {toast}
              </span>
            )}
            <button
              onClick={handleApplyChanges}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-black tracking-wide transition cursor-pointer ${
                dirty
                  ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 shadow-lg shadow-amber-500/25'
                  : 'bg-emerald-600/30 border border-emerald-500/60 text-emerald-200 hover:bg-emerald-600/45'
              }`}
            >
              <Save className="w-3.5 h-3.5" />
              {dirty ? 'GUARDAR CAMBIOS*' : 'GUARDADO'}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* NAVIGATION TABS */}
        <div className="flex items-center gap-1 px-4 py-2 bg-slate-900/70 border-b border-slate-800 overflow-x-auto">
          {(
            [
              { id: 'fighters', label: `Personajes (${draft.fighters.length})`, icon: Users },
              { id: 'stages', label: `Escenarios (${draft.stages.length})`, icon: MapIcon },
              { id: 'combos', label: 'Combos & Telep', icon: Zap },
              { id: 'page', label: 'Página & Reglas', icon: Globe },
              { id: 'adventure', label: 'Aventura & Títulos', icon: Layers },
              { id: 'security', label: `Seguridad & Usuarios (${registeredUsers.length})`, icon: Lock },
              { id: 'backup', label: 'JSON / Respaldo', icon: Sliders },
            ] as Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }>
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap border transition cursor-pointer ${
                  tab === t.id
                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                    : 'bg-slate-950/70 hover:bg-slate-800 text-slate-300 border-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* BODY CONTENT */}
        <div className="flex-1 min-h-0 overflow-hidden">
          {/* =============================================================== */}
          {/* TAB 1: PERSONAJES                                               */}
          {/* =============================================================== */}
          {tab === 'fighters' && (
            <div className="h-full grid grid-cols-1 md:grid-cols-[270px_1fr]">
              {/* Left list */}
              <div className="flex flex-col min-h-0 border-r border-slate-800 bg-slate-950/60">
                <div className="p-2.5 space-y-2 border-b border-slate-800">
                  <button
                    onClick={handleAddFighter}
                    className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> NUEVO PERSONAJE
                  </button>
                  <input
                    value={fighterSearch}
                    onChange={(e) => setFighterSearch(e.target.value)}
                    placeholder="Buscar personaje..."
                    className={inputCls}
                  />
                  <div className="flex gap-1">
                    {(['all', 'cielo', 'infierno', 'tierra'] as const).map((f) => (
                      <button
                        key={f}
                        onClick={() => setFighterFactionFilter(f)}
                        className={`flex-1 py-1 rounded text-[10px] font-bold uppercase border cursor-pointer ${
                          fighterFactionFilter === f
                            ? 'bg-sky-500/30 border-sky-400 text-white'
                            : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        {f === 'all' ? 'Todos' : f.slice(0, 4)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto custom-scroll p-2 space-y-1">
                  {filteredFighters.map((f) => {
                    const active = activeFighter?.id === f.id;
                    return (
                      <button
                        key={f.id}
                        onClick={() => setSelectedFighterId(f.id)}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-left transition cursor-pointer ${
                          active
                            ? 'bg-amber-500/20 border-amber-400 text-white'
                            : 'bg-slate-900/60 hover:bg-slate-800/80 border-slate-800/80 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/30"
                            style={{ backgroundColor: f.appearance.primaryColor }}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{f.name}</div>
                            <div className="text-[10px] text-slate-400 truncate">
                              Nv.{f.level} · {f.role === 'maestro' ? 'JEFE' : 'Común'} · {f.faction}
                            </div>
                          </div>
                        </div>
                        <span className="text-[10px] font-mono text-emerald-300 shrink-0">
                          {f.stats.maxHp}HP
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right editor */}
              {activeFighter && (
                <div className="h-full overflow-y-auto custom-scroll p-4 space-y-4">
                  {/* Action toolbar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
                    <div>
                      <h3 className="font-display text-lg font-black text-white">
                        {activeFighter.name}{' '}
                        <span className="text-xs font-mono text-slate-400">({activeFighter.id})</span>
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Modifica identidad, estadísticas, ataques, armas, apariencia 3D y perfil de IA.
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        onClick={() => {
                          onSaveConfig(draft);
                          setDirty(false);
                          onTestFighter(activeFighter.id, activeFighter.signatureStageId);
                        }}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-400/60 text-emerald-200 text-xs font-bold cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" /> Probar en 3D
                      </button>
                      <button
                        onClick={handleDuplicateFighter}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" /> Duplicar
                      </button>
                      <button
                        onClick={handleDeleteFighter}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-950/70 hover:bg-red-900/80 border border-red-500/50 text-red-200 text-xs font-bold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Eliminar
                      </button>
                    </div>
                  </div>

                  {/* SECTION 1: IDENTITY & RULES */}
                  <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                    <h4 className="text-xs font-black uppercase tracking-widest text-amber-400">
                      1. Identidad, Bando y Reglas Únicas
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className={labelCls}>Nombre</label>
                        <input
                          value={activeFighter.name}
                          onChange={(e) => updateFighter((f) => ({ ...f, name: e.target.value }))}
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Arquetipo / Título</label>
                        <input
                          value={activeFighter.archetype}
                          onChange={(e) =>
                            updateFighter((f) => ({ ...f, archetype: e.target.value }))
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Nivel (1 a 10)</label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={activeFighter.level}
                          onChange={(e) =>
                            updateFighter((f) => ({
                              ...f,
                              level: Math.max(1, Number(e.target.value) || 1),
                            }))
                          }
                          className={inputCls}
                        />
                      </div>
                    </div>

                    <div>
                      <label className={labelCls}>Descripción / Historia</label>
                      <textarea
                        rows={2}
                        value={activeFighter.description}
                        onChange={(e) =>
                          updateFighter((f) => ({ ...f, description: e.target.value }))
                        }
                        className={inputCls}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                      <div>
                        <label className={labelCls}>Bando</label>
                        <select
                          value={activeFighter.faction}
                          onChange={(e) =>
                            updateFighter((f) => ({ ...f, faction: e.target.value as Faction }))
                          }
                          className={inputCls}
                        >
                          <option value="cielo">Cielo</option>
                          <option value="infierno">Infierno</option>
                          <option value="tierra">Tierra</option>
                        </select>
                      </div>
                      <div>
                        <label className={labelCls}>Tipo / Rol</label>
                        <select
                          value={activeFighter.role}
                          onChange={(e) => {
                            const role = e.target.value as 'comun' | 'maestro';
                            updateFighter((f) => ({
                              ...f,
                              role,
                              unlockAfterBossId:
                                role === 'maestro' ? f.id : f.unlockAfterBossId,
                            }));
                          }}
                          className={inputCls}
                        >
                          <option value="comun">Común</option>
                          <option value="maestro">Maestro / Jefe</option>
                        </select>
                      </div>
                      <div>
                        <label className={labelCls}>Desbloqueo tras vencer a</label>
                        <select
                          value={activeFighter.unlockAfterBossId ?? ''}
                          onChange={(e) =>
                            updateFighter((f) => ({
                              ...f,
                              unlockAfterBossId: e.target.value || null,
                            }))
                          }
                          className={inputCls}
                        >
                          <option value="">Desbloqueado desde el inicio</option>
                          {allBosses.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.name} (Nv.{b.level})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className={labelCls}>Escenario Firma</label>
                        <select
                          value={activeFighter.signatureStageId ?? ''}
                          onChange={(e) =>
                            updateFighter((f) => ({
                              ...f,
                              signatureStageId: e.target.value || undefined,
                            }))
                          }
                          className={inputCls}
                        >
                          <option value="">Ninguno (por defecto)</option>
                          {draft.stages.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-4 pt-1 text-xs">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={activeFighter.canJump}
                          onChange={(e) =>
                            updateFighter((f) => ({ ...f, canJump: e.target.checked }))
                          }
                        />
                        <span>Puede saltar (desactivar para regla Omnyr/Malver)</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={activeFighter.fireImmune}
                          onChange={(e) =>
                            updateFighter((f) => ({ ...f, fireImmune: e.target.checked }))
                          }
                        />
                        <span>Inmune al suelo en llamas</span>
                      </label>
                    </div>
                  </div>

                  {/* SECTION 2: STATS & WEAPONS */}
                  <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                    <h4 className="text-xs font-black uppercase tracking-widest text-emerald-400">
                      2. Estadísticas Base, Armas y Poderes
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div>
                        <label className={labelCls}>Vida Máxima</label>
                        <input
                          type="number"
                          min={20}
                          max={5000}
                          value={activeFighter.stats.maxHp}
                          onChange={(e) =>
                            updateFighter((f) => ({
                              ...f,
                              stats: { ...f.stats, maxHp: Math.max(20, Number(e.target.value) || 100) },
                            }))
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Fuerza (PF)</label>
                        <input
                          type="number"
                          min={50}
                          max={5000}
                          value={activeFighter.stats.strength}
                          onChange={(e) =>
                            updateFighter((f) => ({
                              ...f,
                              stats: { ...f.stats, strength: Math.max(50, Number(e.target.value) || 100) },
                            }))
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Velocidad (km/h)</label>
                        <input
                          type="number"
                          min={10}
                          max={500}
                          value={activeFighter.stats.speed}
                          onChange={(e) =>
                            updateFighter((f) => ({
                              ...f,
                              stats: { ...f.stats, speed: Math.max(10, Number(e.target.value) || 50) },
                            }))
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Resistencia (%)</label>
                        <input
                          type="number"
                          min={0}
                          max={250}
                          value={activeFighter.stats.resistance}
                          onChange={(e) =>
                            updateFighter((f) => ({
                              ...f,
                              stats: { ...f.stats, resistance: Math.max(0, Number(e.target.value) || 0) },
                            }))
                          }
                          className={inputCls}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className={labelCls}>Estilo de Ataque</label>
                        <select
                          value={activeFighter.attackStyle}
                          onChange={(e) =>
                            updateFighter((f) => ({
                              ...f,
                              attackStyle: e.target.value as AttackStyle,
                            }))
                          }
                          className={inputCls}
                        >
                          <option value="melee">Cuerpo a Cuerpo</option>
                          <option value="ranged">A Distancia</option>
                          <option value="hybrid">Híbrido (Cuerpo + Distancia)</option>
                        </select>
                      </div>
                      <div>
                        <label className={labelCls}>Modelo de Arma 3D</label>
                        <select
                          value={activeFighter.weaponType}
                          onChange={(e) =>
                            updateFighter((f) => ({
                              ...f,
                              weaponType: e.target.value as WeaponType,
                            }))
                          }
                          className={inputCls}
                        >
                          {WEAPON_OPTIONS.map((w) => (
                            <option key={w.value} value={w.value}>
                              {w.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className={labelCls}>Nombre del Arma</label>
                        <input
                          value={activeFighter.weaponLabel}
                          onChange={(e) =>
                            updateFighter((f) => ({ ...f, weaponLabel: e.target.value }))
                          }
                          className={inputCls}
                        />
                      </div>
                    </div>

                    <div>
                      <label className={labelCls}>Poderes (separados por coma)</label>
                      <input
                        value={activeFighter.powers.join(', ')}
                        onChange={(e) =>
                          updateFighter((f) => ({
                            ...f,
                            powers: e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          }))
                        }
                        className={inputCls}
                      />
                    </div>
                  </div>

                  {/* SECTION 3: ALL 11 ATTACK DAMAGES */}
                  <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                    <h4 className="text-xs font-black uppercase tracking-widest text-rose-400">
                      3. Daño Base de Ataques Normales y Especiales
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
                      {(
                        [
                          ['puno', 'Puño'],
                          ['patada', 'Patada'],
                          ['golpeEspecial', 'G. Especial'],
                          ['paralisis', 'Parálisis'],
                          ['agarre', 'Agarre'],
                          ['zancadilla', 'Zancadilla'],
                          ['super', 'Súper (10%)'],
                          ['especial', 'Especial (30%)'],
                          ['espectacular', 'Espect. (50%)'],
                          ['desesperacion', 'Desesp. (70%)'],
                          ['fatality', 'Fatálity (100%)'],
                        ] as Array<[keyof FighterDefinition['attacks'], string]>
                      ).map(([key, label]) => (
                        <div key={key}>
                          <label className={labelCls}>{label}</label>
                          <input
                            type="number"
                            min={1}
                            max={500}
                            value={activeFighter.attacks[key]}
                            onChange={(e) =>
                              updateFighter((f) => ({
                                ...f,
                                attacks: {
                                  ...f.attacks,
                                  [key]: Math.max(1, Number(e.target.value) || 1),
                                },
                              }))
                            }
                            className={inputCls}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* SECTION 4: 3D APPEARANCE */}
                  <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                    <h4 className="text-xs font-black uppercase tracking-widest text-sky-400">
                      4. Apariencia 3D y Accesorios
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                      {(
                        [
                          ['primaryColor', 'Primario'],
                          ['secondaryColor', 'Secundario'],
                          ['accentColor', 'Acento'],
                          ['skinTone', 'Piel'],
                          ['auraColor', 'Aura / Poder'],
                        ] as const
                      ).map(([field, lbl]) => (
                        <div key={field}>
                          <label className={labelCls}>{lbl}</label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={activeFighter.appearance[field]}
                              onChange={(e) =>
                                updateFighter((f) => ({
                                  ...f,
                                  appearance: { ...f.appearance, [field]: e.target.value },
                                }))
                              }
                              className="w-8 h-8 rounded bg-transparent border border-slate-700 cursor-pointer shrink-0"
                            />
                            <input
                              value={activeFighter.appearance[field]}
                              onChange={(e) =>
                                updateFighter((f) => ({
                                  ...f,
                                  appearance: { ...f.appearance, [field]: e.target.value },
                                }))
                              }
                              className={inputCls}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div>
                        <label className={labelCls}>
                          Altura ({activeFighter.appearance.heightScale.toFixed(2)}x)
                        </label>
                        <input
                          type="range"
                          min={0.75}
                          max={1.45}
                          step={0.02}
                          value={activeFighter.appearance.heightScale}
                          onChange={(e) =>
                            updateFighter((f) => ({
                              ...f,
                              appearance: { ...f.appearance, heightScale: Number(e.target.value) },
                            }))
                          }
                          className="w-full accent-amber-400"
                        />
                      </div>
                      <div>
                        <label className={labelCls}>
                          Contextura ({activeFighter.appearance.buildScale.toFixed(2)}x)
                        </label>
                        <input
                          type="range"
                          min={0.75}
                          max={1.5}
                          step={0.02}
                          value={activeFighter.appearance.buildScale}
                          onChange={(e) =>
                            updateFighter((f) => ({
                              ...f,
                              appearance: { ...f.appearance, buildScale: Number(e.target.value) },
                            }))
                          }
                          className="w-full accent-amber-400"
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Sombrero / Casco</label>
                        <select
                          value={activeFighter.appearance.hasHat ?? ''}
                          onChange={(e) =>
                            updateFighter((f) => ({
                              ...f,
                              appearance: {
                                ...f.appearance,
                                hasHat: (e.target.value || undefined) as FighterDefinition['appearance']['hasHat'],
                              },
                            }))
                          }
                          className={inputCls}
                        >
                          {HAT_OPTIONS.map((h) => (
                            <option key={h.value} value={h.value}>
                              {h.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className={labelCls}>Estilo de Alas</label>
                        <select
                          value={activeFighter.appearance.wingStyle ?? 'angel'}
                          disabled={!activeFighter.appearance.hasWings}
                          onChange={(e) =>
                            updateFighter((f) => ({
                              ...f,
                              appearance: {
                                ...f.appearance,
                                wingStyle: e.target.value as 'angel' | 'demon' | 'spectral',
                              },
                            }))
                          }
                          className={inputCls}
                        >
                          {WING_OPTIONS.map((w) => (
                            <option key={w.value} value={w.value}>
                              {w.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3 text-xs pt-1">
                      {(
                        [
                          ['hasWings', 'Alas 3D'],
                          ['hasHalo', 'Aureola'],
                          ['hasHorns', 'Cuernos'],
                          ['hasCape', 'Capa'],
                          ['extraArms', '4 Brazos (Roger)'],
                          ['isFloating', 'Levita / Flota'],
                          ['isMechanical', 'Cuerpo Mecánico'],
                          ['isSkull', 'Calavera'],
                        ] as const
                      ).map(([prop, lbl]) => (
                        <label key={prop} className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(activeFighter.appearance[prop])}
                            onChange={(e) =>
                              updateFighter((f) => ({
                                ...f,
                                appearance: {
                                  ...f.appearance,
                                  [prop]: e.target.checked,
                                  ...(prop === 'hasWings' && e.target.checked && !f.appearance.wingStyle
                                    ? { wingStyle: 'angel' }
                                    : {}),
                                },
                              }))
                            }
                          />
                          <span>{lbl}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* SECTION 5: AI PROFILE */}
                  <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                    <h4 className="text-xs font-black uppercase tracking-widest text-purple-400">
                      5. Personalidad de Inteligencia Artificial (0% – 100%)
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                      {(
                        [
                          ['aggression', 'Agresión'],
                          ['dashRate', 'Telep / Dash'],
                          ['shieldRate', 'Escudo'],
                          ['specialRate', 'Especiales'],
                          ['jumpRate', 'Saltos'],
                        ] as const
                      ).map(([field, lbl]) => (
                        <div key={field}>
                          <label className={labelCls}>
                            {lbl} ({Math.round(activeFighter.aiProfile[field] * 100)}%)
                          </label>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.02}
                            value={activeFighter.aiProfile[field]}
                            onChange={(e) =>
                              updateFighter((f) => ({
                                ...f,
                                aiProfile: { ...f.aiProfile, [field]: Number(e.target.value) },
                              }))
                            }
                            className="w-full accent-purple-400"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 2: ESCENARIOS                                               */}
          {/* =============================================================== */}
          {tab === 'stages' && (
            <div className="h-full grid grid-cols-1 md:grid-cols-[270px_1fr]">
              {/* Left list */}
              <div className="flex flex-col min-h-0 border-r border-slate-800 bg-slate-950/60">
                <div className="p-2.5 border-b border-slate-800">
                  <button
                    onClick={handleAddStage}
                    className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> NUEVO ESCENARIO
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto custom-scroll p-2 space-y-1.5">
                  {draft.stages.map((s) => {
                    const active = activeStage?.id === s.id;
                    return (
                      <button
                        key={s.id}
                        onClick={() => setSelectedStageId(s.id)}
                        className={`w-full p-2.5 rounded-lg border text-left transition cursor-pointer ${
                          active
                            ? 'bg-amber-500/20 border-amber-400 text-white'
                            : 'bg-slate-900/60 hover:bg-slate-800/80 border-slate-800 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold truncate">{s.name}</span>
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: s.floorAccentColor }}
                          />
                        </div>
                        <div className="text-[10px] text-amber-300/90 truncate mt-0.5">
                          {s.ruleLabel}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          Grav: {s.physics.gravityMultiplier}x ·{' '}
                          {s.physics.burningFloor ? 'Suelo en llamas' : 'Suelo seguro'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right editor */}
              {activeStage && (
                <div className="h-full overflow-y-auto custom-scroll p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
                    <div>
                      <h3 className="font-display text-lg font-black text-white">
                        {activeStage.name}{' '}
                        <span className="text-xs font-mono text-slate-400">({activeStage.id})</span>
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Configura la arquitectura 3D, iluminación, colores y físicas únicas de la arena.
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        onClick={() => {
                          onSaveConfig(draft);
                          setDirty(false);
                          onTestStage(activeStage.id);
                        }}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-400/60 text-emerald-200 text-xs font-bold cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" /> Probar Escenario
                      </button>
                      <button
                        onClick={handleDuplicateStage}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" /> Duplicar
                      </button>
                      <button
                        onClick={handleDeleteStage}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-950/70 hover:bg-red-900/80 border border-red-500/50 text-red-200 text-xs font-bold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Eliminar
                      </button>
                    </div>
                  </div>

                  {/* Stage Identity */}
                  <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                    <h4 className="text-xs font-black uppercase tracking-widest text-amber-400">
                      1. Datos y Arquitectura 3D
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div>
                        <label className={labelCls}>Nombre del Escenario</label>
                        <input
                          value={activeStage.name}
                          onChange={(e) => updateStage((s) => ({ ...s, name: e.target.value }))}
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Subtítulo</label>
                        <input
                          value={activeStage.subtitle}
                          onChange={(e) => updateStage((s) => ({ ...s, subtitle: e.target.value }))}
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Bando</label>
                        <select
                          value={activeStage.faction}
                          onChange={(e) =>
                            updateStage((s) => ({ ...s, faction: e.target.value as Faction }))
                          }
                          className={inputCls}
                        >
                          <option value="cielo">Cielo</option>
                          <option value="infierno">Infierno</option>
                          <option value="tierra">Tierra</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className={labelCls}>Arquitectura / Tema 3D</label>
                        <select
                          value={activeStage.theme}
                          onChange={(e) =>
                            updateStage((s) => ({
                              ...s,
                              theme: e.target.value as StageDefinition['theme'],
                            }))
                          }
                          className={inputCls}
                        >
                          {STAGE_THEME_OPTIONS.map((t) => (
                            <option key={t.value} value={t.value}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className={labelCls}>Etiqueta de Regla (HUD)</label>
                        <input
                          value={activeStage.ruleLabel}
                          onChange={(e) =>
                            updateStage((s) => ({ ...s, ruleLabel: e.target.value }))
                          }
                          className={inputCls}
                        />
                      </div>
                    </div>

                    <div>
                      <label className={labelCls}>Descripción de la Regla</label>
                      <input
                        value={activeStage.ruleDescription}
                        onChange={(e) =>
                          updateStage((s) => ({ ...s, ruleDescription: e.target.value }))
                        }
                        className={inputCls}
                      />
                    </div>
                  </div>

                  {/* Stage Physics */}
                  <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                    <h4 className="text-xs font-black uppercase tracking-widest text-orange-400">
                      2. Físicas Únicas del Escenario
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <div>
                        <label className={labelCls}>
                          Gravedad ({activeStage.physics.gravityMultiplier.toFixed(2)}x)
                        </label>
                        <input
                          type="range"
                          min={0.15}
                          max={2.0}
                          step={0.05}
                          value={activeStage.physics.gravityMultiplier}
                          onChange={(e) =>
                            updateStage((s) => ({
                              ...s,
                              physics: { ...s.physics, gravityMultiplier: Number(e.target.value) },
                            }))
                          }
                          className="w-full accent-sky-400"
                        />
                        <span className="text-[10px] text-slate-400">0.24x = Gravedad Cero</span>
                      </div>
                      <div>
                        <label className={labelCls}>
                          Impulso de Salto ({activeStage.physics.jumpBoost.toFixed(2)}x)
                        </label>
                        <input
                          type="range"
                          min={0.5}
                          max={2.0}
                          step={0.05}
                          value={activeStage.physics.jumpBoost}
                          onChange={(e) =>
                            updateStage((s) => ({
                              ...s,
                              physics: { ...s.physics, jumpBoost: Number(e.target.value) },
                            }))
                          }
                          className="w-full accent-emerald-400"
                        />
                      </div>
                      <div>
                        <label className={labelCls}>
                          Velocidad ({activeStage.physics.moveSpeedMultiplier.toFixed(2)}x)
                        </label>
                        <input
                          type="range"
                          min={0.5}
                          max={2.0}
                          step={0.05}
                          value={activeStage.physics.moveSpeedMultiplier}
                          onChange={(e) =>
                            updateStage((s) => ({
                              ...s,
                              physics: {
                                ...s.physics,
                                moveSpeedMultiplier: Number(e.target.value),
                              },
                            }))
                          }
                          className="w-full accent-amber-400"
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Tamaño Arena (X / Z)</label>
                        <div className="flex gap-1.5">
                          <input
                            type="number"
                            min={6}
                            max={20}
                            step={0.5}
                            value={activeStage.physics.arenaRadiusX}
                            onChange={(e) =>
                              updateStage((s) => ({
                                ...s,
                                physics: {
                                  ...s.physics,
                                  arenaRadiusX: Math.max(6, Number(e.target.value) || 11.5),
                                },
                              }))
                            }
                            className={inputCls}
                          />
                          <input
                            type="number"
                            min={2.5}
                            max={10}
                            step={0.5}
                            value={activeStage.physics.arenaRadiusZ}
                            onChange={(e) =>
                              updateStage((s) => ({
                                ...s,
                                physics: {
                                  ...s.physics,
                                  arenaRadiusZ: Math.max(2.5, Number(e.target.value) || 4.5),
                                },
                              }))
                            }
                            className={inputCls}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 items-end">
                      <label className="flex items-center gap-2 text-xs font-bold text-orange-300 cursor-pointer pb-1.5">
                        <input
                          type="checkbox"
                          checked={activeStage.physics.burningFloor}
                          onChange={(e) =>
                            updateStage((s) => ({
                              ...s,
                              physics: { ...s.physics, burningFloor: e.target.checked },
                            }))
                          }
                        />
                        <span>Suelo en Llamas Activo (Regla Malver)</span>
                      </label>
                      <div>
                        <label className={labelCls}>Segundos antes de quemarse</label>
                        <input
                          type="number"
                          min={0.5}
                          max={20}
                          step={0.1}
                          disabled={!activeStage.physics.burningFloor}
                          value={activeStage.physics.floorBurnInterval}
                          onChange={(e) =>
                            updateStage((s) => ({
                              ...s,
                              physics: {
                                ...s.physics,
                                floorBurnInterval: Math.max(0.5, Number(e.target.value) || 2),
                              },
                            }))
                          }
                          className={inputCls}
                        />
                      </div>
                      <div>
                        <label className={labelCls}>Daño por quemadura</label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          disabled={!activeStage.physics.burningFloor}
                          value={activeStage.physics.floorBurnDamage}
                          onChange={(e) =>
                            updateStage((s) => ({
                              ...s,
                              physics: {
                                ...s.physics,
                                floorBurnDamage: Math.max(1, Number(e.target.value) || 8),
                              },
                            }))
                          }
                          className={inputCls}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Stage Colors */}
                  <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                    <h4 className="text-xs font-black uppercase tracking-widest text-sky-400">
                      3. Colores e Iluminación 3D
                    </h4>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {(
                        [
                          ['skyTopColor', 'Cielo / Fondo'],
                          ['fogColor', 'Niebla'],
                          ['floorColor', 'Color del Suelo'],
                          ['floorAccentColor', 'Acento / Borde'],
                          ['ambientLightColor', 'Luz Ambiental'],
                          ['keyLightColor', 'Luz Principal'],
                        ] as const
                      ).map(([field, lbl]) => (
                        <div key={field}>
                          <label className={labelCls}>{lbl}</label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={activeStage[field]}
                              onChange={(e) =>
                                updateStage((s) => ({ ...s, [field]: e.target.value }))
                              }
                              className="w-8 h-8 rounded bg-transparent border border-slate-700 cursor-pointer shrink-0"
                            />
                            <input
                              value={activeStage[field]}
                              onChange={(e) =>
                                updateStage((s) => ({ ...s, [field]: e.target.value }))
                              }
                              className={inputCls}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB: COMBOS DE PODERES ESPECIALES Y TELEPORTACIÓN               */}
          {/* =============================================================== */}
          {tab === 'combos' && (
            <div className="h-full overflow-y-auto custom-scroll p-4 space-y-4">
              {/* Teleportation & Timing Settings */}
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-widest text-purple-400">
                      1. Teleportación (Doble Toque) y Ventana de Combos
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      Presionar 2 veces atrás retrocede; 2 veces adelante avanza (en teclado y en joystick deslizable).
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      commitDraft({
                        ...draft,
                        combos: JSON.parse(JSON.stringify(DEFAULT_COMBO_SETTINGS)),
                      });
                      showToast('Combos restaurados a los predeterminados');
                    }}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Restaurar Combos
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <label className="flex items-center gap-2 text-xs font-bold text-purple-200 cursor-pointer pb-1.5">
                    <input
                      type="checkbox"
                      checked={draft.combos.doubleTapTeleportEnabled}
                      onChange={(e) =>
                        commitDraft({
                          ...draft,
                          combos: {
                            ...draft.combos,
                            doubleTapTeleportEnabled: e.target.checked,
                          },
                        })
                      }
                    />
                    <span>Teleportar con 2× Dirección</span>
                  </label>
                  <div>
                    <label className={labelCls}>
                      Ventana Doble Toque ({draft.combos.doubleTapWindowMs} ms)
                    </label>
                    <input
                      type="number"
                      min={160}
                      max={700}
                      step={20}
                      value={draft.combos.doubleTapWindowMs}
                      onChange={(e) =>
                        commitDraft({
                          ...draft,
                          combos: {
                            ...draft.combos,
                            doubleTapWindowMs: Math.max(160, Number(e.target.value) || 340),
                          },
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>
                      Ventana de Combinación ({draft.combos.comboWindowMs} ms)
                    </label>
                    <input
                      type="number"
                      min={700}
                      max={4000}
                      step={50}
                      value={draft.combos.comboWindowMs}
                      onChange={(e) =>
                        commitDraft({
                          ...draft,
                          combos: {
                            ...draft.combos,
                            comboWindowMs: Math.max(700, Number(e.target.value) || 1850),
                          },
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>

              {/* 5 Editable Power Move Combinations */}
              <div className="space-y-3">
                {POWER_TIERS.map((p) => {
                  const rule = draft.combos.moves[p.tier];
                  const updateMove = (
                    fn: (r: { tokens: ComboToken[]; orderMode: ComboOrderMode }) => {
                      tokens: ComboToken[];
                      orderMode: ComboOrderMode;
                    }
                  ) => {
                    commitDraft({
                      ...draft,
                      combos: {
                        ...draft.combos,
                        moves: {
                          ...draft.combos.moves,
                          [p.tier]: fn(rule),
                        },
                      },
                    });
                  };

                  return (
                    <div
                      key={p.tier}
                      className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="px-2 py-0.5 rounded text-xs font-black uppercase text-slate-950"
                            style={{ backgroundColor: p.color }}
                          >
                            {p.label} ({p.energyCost}%)
                          </span>
                          <span className="text-xs font-mono font-bold text-slate-200">
                            {formatComboRule(rule)}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            value={rule.orderMode}
                            onChange={(e) =>
                              updateMove((r) => ({
                                ...r,
                                orderMode: e.target.value as ComboOrderMode,
                              }))
                            }
                            className="px-2 py-1 rounded-lg bg-slate-950 border border-slate-700 text-[11px] font-bold text-amber-200"
                          >
                            <option value="sequence">En orden exacto</option>
                            <option value="anyOrder">En aleatorio (cualquier orden)</option>
                          </select>
                          <button
                            onClick={() => updateMove((r) => ({ ...r, tokens: [] }))}
                            className="px-2 py-1 rounded-lg bg-red-950/70 hover:bg-red-900 border border-red-500/40 text-[11px] font-bold text-red-200 cursor-pointer"
                          >
                            Limpiar
                          </button>
                          <button
                            onClick={() =>
                              updateMove(() =>
                                JSON.parse(JSON.stringify(DEFAULT_COMBO_SETTINGS.moves[p.tier as PowerMoveTier]))
                              )
                            }
                            className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-slate-300 cursor-pointer"
                          >
                            Defecto
                          </button>
                        </div>
                      </div>

                      {/* Current Token Chain (click pill to remove) */}
                      <div className="flex items-center flex-wrap gap-1.5 min-h-[34px] p-2 rounded-lg bg-slate-950/90 border border-slate-800">
                        {rule.tokens.length === 0 ? (
                          <span className="text-[11px] text-slate-500 italic">
                            Sin teclas asignadas — agrega pasos abajo (se podrá activar con el botón del HUD)
                          </span>
                        ) : (
                          rule.tokens.map((tok, i) => (
                            <React.Fragment key={`${tok}-${i}`}>
                              {i > 0 && (
                                <span className="text-slate-600 text-xs font-bold">
                                  {rule.orderMode === 'anyOrder' ? '+' : '→'}
                                </span>
                              )}
                              <button
                                onClick={() =>
                                  updateMove((r) => ({
                                    ...r,
                                    tokens: r.tokens.filter((_, idx) => idx !== i),
                                  }))
                                }
                                title="Clic para quitar este paso"
                                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-red-900/70 border border-amber-400/50 text-xs font-black text-amber-200 flex items-center gap-1 cursor-pointer"
                              >
                                {formatComboToken(tok)}
                                <X className="w-3 h-3 opacity-70" />
                              </button>
                            </React.Fragment>
                          ))
                        )}
                      </div>

                      {/* Palette to append new tokens */}
                      <div className="flex items-center flex-wrap gap-1">
                        <span className="text-[10px] font-bold uppercase text-slate-400 mr-1">
                          Agregar tecla:
                        </span>
                        {COMBO_TOKEN_OPTIONS.map((opt) => (
                          <button
                            key={opt.token}
                            onClick={() =>
                              updateMove((r) =>
                                r.tokens.length >= 8
                                  ? r
                                  : { ...r, tokens: [...r.tokens, opt.token] }
                              )
                            }
                            title={opt.label}
                            className="px-2 py-1 rounded bg-slate-950 hover:bg-amber-500 hover:text-slate-950 border border-slate-700 text-[10px] font-extrabold text-slate-200 transition cursor-pointer"
                          >
                            + {opt.shortLabel}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 3: PÁGINA, REGLAS GLOBALES Y PROGRESO                       */}
          {/* =============================================================== */}
          {tab === 'page' && (
            <div className="h-full overflow-y-auto custom-scroll p-4 space-y-4">
              {/* Page branding */}
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-widest text-amber-400">
                  1. Personalización de la Página y Menú Principal
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={labelCls}>Título Principal en Pantalla</label>
                    <input
                      value={draft.page.gameTitle}
                      onChange={(e) =>
                        commitDraft({
                          ...draft,
                          page: { ...draft.page, gameTitle: e.target.value },
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Título de la Pestaña del Navegador</label>
                    <input
                      value={draft.page.browserTitle}
                      onChange={(e) =>
                        commitDraft({
                          ...draft,
                          page: { ...draft.page, browserTitle: e.target.value },
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Subtítulo / Descripción del Menú</label>
                  <textarea
                    rows={2}
                    value={draft.page.subtitle}
                    onChange={(e) =>
                      commitDraft({
                        ...draft,
                        page: { ...draft.page, subtitle: e.target.value },
                      })
                    }
                    className={inputCls}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(['cielo', 'tierra', 'infierno'] as const).map((fac) => (
                    <div key={fac}>
                      <label className={labelCls}>Nombre visible Bando {fac}</label>
                      <input
                        value={draft.page.factionLabels[fac]}
                        onChange={(e) =>
                          commitDraft({
                            ...draft,
                            page: {
                              ...draft.page,
                              factionLabels: {
                                ...draft.page.factionLabels,
                                [fac]: e.target.value,
                              },
                            },
                          })
                        }
                        className={inputCls}
                      />
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {(
                    [
                      ['titleGradientFrom', 'Degradado Título (Inicio)'],
                      ['titleGradientVia', 'Degradado Título (Centro)'],
                      ['titleGradientTo', 'Degradado Título (Fin)'],
                    ] as const
                  ).map(([field, lbl]) => (
                    <div key={field}>
                      <label className={labelCls}>{lbl}</label>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={draft.page[field]}
                          onChange={(e) =>
                            commitDraft({
                              ...draft,
                              page: { ...draft.page, [field]: e.target.value },
                            })
                          }
                          className="w-8 h-8 rounded bg-transparent border border-slate-700 cursor-pointer shrink-0"
                        />
                        <input
                          value={draft.page[field]}
                          onChange={(e) =>
                            commitDraft({
                              ...draft,
                              page: { ...draft.page, [field]: e.target.value },
                            })
                          }
                          className={inputCls}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center pt-1">
                  <label className="flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.page.showShowcaseChallenges}
                      onChange={(e) =>
                        commitDraft({
                          ...draft,
                          page: { ...draft.page, showShowcaseChallenges: e.target.checked },
                        })
                      }
                    />
                    <span>Mostrar accesos rápidos a Omnyr y Malver en el menú</span>
                  </label>
                  <div>
                    <label className={labelCls}>Nota personalizada en el pie de página (opcional)</label>
                    <input
                      value={draft.page.footerNote}
                      placeholder="Ej: Creado por Jomer · v1.0 APK"
                      onChange={(e) =>
                        commitDraft({
                          ...draft,
                          page: { ...draft.page, footerNote: e.target.value },
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>

              {/* Global Combat Rules */}
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-widest text-sky-400">
                  2. Reglas Globales de Combate y Supervivencia
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                  <div>
                    <label className={labelCls}>Duración Parálisis (s)</label>
                    <input
                      type="number"
                      step={0.1}
                      min={0.2}
                      max={10}
                      value={draft.rules.paralysisDuration}
                      onChange={(e) =>
                        commitDraft({
                          ...draft,
                          rules: { ...draft.rules, paralysisDuration: Number(e.target.value) || 1.3 },
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Cooldown Parálisis (s)</label>
                    <input
                      type="number"
                      step={0.5}
                      min={1}
                      max={30}
                      value={draft.rules.paralysisCooldown}
                      onChange={(e) =>
                        commitDraft({
                          ...draft,
                          rules: { ...draft.rules, paralysisCooldown: Number(e.target.value) || 10 },
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Cooldown G.Especial (s)</label>
                    <input
                      type="number"
                      step={0.2}
                      min={0.2}
                      max={15}
                      value={draft.rules.specialHitCooldown}
                      onChange={(e) =>
                        commitDraft({
                          ...draft,
                          rules: { ...draft.rules, specialHitCooldown: Number(e.target.value) || 2 },
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Duración Ronda (s)</label>
                    <input
                      type="number"
                      min={20}
                      max={300}
                      value={draft.rules.roundDuration}
                      onChange={(e) =>
                        commitDraft({
                          ...draft,
                          rules: { ...draft.rules, roundDuration: Number(e.target.value) || 99 },
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Frecuencia Ítems (s)</label>
                    <input
                      type="number"
                      step={0.5}
                      min={2}
                      max={30}
                      value={draft.rules.pickupSpawnInterval}
                      onChange={(e) =>
                        commitDraft({
                          ...draft,
                          rules: {
                            ...draft.rules,
                            pickupSpawnInterval: Number(e.target.value) || 8.5,
                          },
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Multiplicador Daño</label>
                    <input
                      type="number"
                      step={0.1}
                      min={0.2}
                      max={5}
                      value={draft.rules.damageMultiplier}
                      onChange={(e) =>
                        commitDraft({
                          ...draft,
                          rules: { ...draft.rules, damageMultiplier: Number(e.target.value) || 1 },
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Multiplicador Energía</label>
                    <input
                      type="number"
                      step={0.1}
                      min={0.2}
                      max={5}
                      value={draft.rules.energyGainMultiplier}
                      onChange={(e) =>
                        commitDraft({
                          ...draft,
                          rules: {
                            ...draft.rules,
                            energyGainMultiplier: Number(e.target.value) || 1,
                          },
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Secuaces Iniciales</label>
                    <input
                      type="number"
                      min={1}
                      max={6}
                      value={draft.rules.survivalMinionBaseCount}
                      onChange={(e) =>
                        commitDraft({
                          ...draft,
                          rules: {
                            ...draft.rules,
                            survivalMinionBaseCount: Math.max(1, Number(e.target.value) || 2),
                          },
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Secuaces Máximos</label>
                    <input
                      type="number"
                      min={1}
                      max={8}
                      value={draft.rules.survivalMinionMaxCount}
                      onChange={(e) =>
                        commitDraft({
                          ...draft,
                          rules: {
                            ...draft.rules,
                            survivalMinionMaxCount: Math.max(1, Number(e.target.value) || 4),
                          },
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>

              {/* Save Progress & High Scores Management */}
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-widest text-emerald-400">
                  3. Progreso de Desbloqueos y Récords Locales
                </h4>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      onUpdateProgress({
                        ...progress,
                        defeatedBossIds: draft.fighters
                          .filter((f) => f.role === 'maestro')
                          .map((f) => f.id),
                      });
                      showToast('Todos los Jefes marcados como derrotados');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-400/50 text-emerald-200 text-xs font-bold cursor-pointer"
                  >
                    Desbloquear Todos los Personajes
                  </button>
                  <button
                    onClick={() => {
                      onUpdateProgress({
                        ...progress,
                        defeatedBossIds: [],
                        creatorUnlockAll: false,
                        highestAdventureStage: 1,
                      });
                      showToast('Desbloqueos reiniciados al Nivel 1');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                  >
                    Reiniciar a Nivel 1
                  </button>
                  <button
                    onClick={() => {
                      onClearHighScores();
                      showToast('Tabla de récords limpiada');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-red-950/70 hover:bg-red-900/80 border border-red-500/50 text-red-200 text-xs font-bold cursor-pointer"
                  >
                    Borrar Todos los Récords ({highScores.length})
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className={labelCls}>Mejor Puntuación Guardada</label>
                    <input
                      type="number"
                      min={0}
                      value={progress.bestScore}
                      onChange={(e) =>
                        onUpdateProgress({
                          ...progress,
                          bestScore: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Mejor Oleada Supervivencia</label>
                    <input
                      type="number"
                      min={0}
                      value={progress.bestSurvivalWave}
                      onChange={(e) =>
                        onUpdateProgress({
                          ...progress,
                          bestSurvivalWave: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className={inputCls}
                    />
                  </div>
                </div>

                {highScores.length > 0 && (
                  <div className="pt-2 space-y-1">
                    <div className={labelCls}>Eliminar récords individuales</div>
                    <div className="max-h-36 overflow-y-auto custom-scroll space-y-1">
                      {highScores.map((s) => (
                        <div
                          key={s.id}
                          className="flex items-center justify-between px-2.5 py-1.5 rounded bg-slate-950 border border-slate-800 text-xs"
                        >
                          <span>
                            <b>{s.fighterName}</b> · {s.score.toLocaleString()} pts ({s.title})
                          </span>
                          <button
                            onClick={() => onDeleteHighScore(s.id)}
                            className="text-red-400 hover:text-red-300 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 4: TORRE DE AVENTURA Y TÍTULOS POR PUNTUACIÓN               */}
          {/* =============================================================== */}
          {tab === 'adventure' && (
            <div className="h-full overflow-y-auto custom-scroll p-4 space-y-5">
              {/* Adventure Ladder */}
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-black uppercase tracking-widest text-amber-400">
                      Torre de Combates del Modo Aventura ({draft.adventureLadder.length} etapas)
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      Cambia el orden, rival, escenario o agrega nuevos combates a la historia.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      onClick={handleAutoBuildLadder}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-600/25 hover:bg-sky-600/40 border border-sky-400/50 text-sky-200 text-xs font-bold cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Auto-generar (Comunes → Jefe)
                    </button>
                    <button
                      onClick={handleAddLadderEncounter}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Agregar Combate
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 max-h-[42vh] overflow-y-auto custom-scroll pr-1">
                  {draft.adventureLadder.map((enc, idx) => (
                    <div
                      key={`${idx}-${enc.enemyId}`}
                      className="grid grid-cols-1 sm:grid-cols-[44px_64px_1fr_1fr_1fr_auto] gap-1.5 items-center p-2 rounded-lg bg-slate-950/90 border border-slate-800"
                    >
                      <div className="text-xs font-mono font-bold text-amber-300 text-center">
                        #{idx + 1}
                      </div>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        title="Nivel"
                        value={enc.level}
                        onChange={(e) => {
                          const lvl = Math.max(1, Number(e.target.value) || 1);
                          const arr = draft.adventureLadder.map((item, i) =>
                            i === idx ? { ...item, level: lvl } : item
                          );
                          commitDraft({ ...draft, adventureLadder: arr });
                        }}
                        className={inputCls}
                      />
                      <select
                        value={enc.enemyId}
                        onChange={(e) => {
                          const f = draft.fighters.find((x) => x.id === e.target.value);
                          const arr = draft.adventureLadder.map((item, i) =>
                            i === idx
                              ? {
                                  ...item,
                                  enemyId: e.target.value,
                                  isBoss: f?.role === 'maestro',
                                  label: f
                                    ? `${f.role === 'maestro' ? 'JEFE ' : ''}Nivel ${item.level} · ${f.name}`
                                    : item.label,
                                }
                              : item
                          );
                          commitDraft({ ...draft, adventureLadder: arr });
                        }}
                        className={inputCls}
                      >
                        {draft.fighters.map((f) => (
                          <option key={f.id} value={f.id}>
                            Nv.{f.level} · {f.name} ({f.role === 'maestro' ? 'JEFE' : 'Común'})
                          </option>
                        ))}
                      </select>
                      <select
                        value={enc.stageId}
                        onChange={(e) => {
                          const arr = draft.adventureLadder.map((item, i) =>
                            i === idx ? { ...item, stageId: e.target.value } : item
                          );
                          commitDraft({ ...draft, adventureLadder: arr });
                        }}
                        className={inputCls}
                      >
                        {draft.stages.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                      <input
                        value={enc.label}
                        onChange={(e) => {
                          const arr = draft.adventureLadder.map((item, i) =>
                            i === idx ? { ...item, label: e.target.value } : item
                          );
                          commitDraft({ ...draft, adventureLadder: arr });
                        }}
                        className={inputCls}
                      />
                      <div className="flex items-center gap-1 justify-end">
                        <button
                          onClick={() => moveLadderItem(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-200 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => moveLadderItem(idx, 1)}
                          disabled={idx === draft.adventureLadder.length - 1}
                          className="p-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-30 text-slate-200 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (draft.adventureLadder.length <= 1) return;
                            const arr = draft.adventureLadder
                              .filter((_, i) => i !== idx)
                              .map((e, i) => ({ ...e, stageNumber: i + 1 }));
                            commitDraft({ ...draft, adventureLadder: arr });
                          }}
                          className="p-1 rounded bg-red-950/70 hover:bg-red-900 text-red-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Titles Editor */}
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase tracking-widest text-sky-400 flex items-center gap-1.5">
                    <Award className="w-4 h-4" /> Títulos de Jugador por Puntuación
                  </h4>
                  <button
                    onClick={handleAddTitle}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-black cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Agregar Título
                  </button>
                </div>

                <div className="space-y-1.5">
                  {draft.titles.map((t, idx) => (
                    <div
                      key={t.id}
                      className="grid grid-cols-1 sm:grid-cols-[70px_1fr_130px_110px_auto] gap-2 items-center p-2 rounded-lg bg-slate-950 border border-slate-800"
                    >
                      <input
                        value={t.badge}
                        onChange={(e) => {
                          const arr = draft.titles.map((x, i) =>
                            i === idx ? { ...x, badge: e.target.value } : x
                          );
                          commitDraft({ ...draft, titles: arr });
                        }}
                        placeholder="Insignia"
                        className={inputCls}
                      />
                      <input
                        value={t.name}
                        onChange={(e) => {
                          const arr = draft.titles.map((x, i) =>
                            i === idx ? { ...x, name: e.target.value } : x
                          );
                          commitDraft({ ...draft, titles: arr });
                        }}
                        className={inputCls}
                      />
                      <input
                        type="number"
                        min={0}
                        step={500}
                        value={t.minScore}
                        onChange={(e) => {
                          const arr = draft.titles.map((x, i) =>
                            i === idx
                              ? { ...x, minScore: Math.max(0, Number(e.target.value) || 0) }
                              : x
                          );
                          commitDraft({ ...draft, titles: arr });
                        }}
                        className={inputCls}
                      />
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={t.color}
                          onChange={(e) => {
                            const arr = draft.titles.map((x, i) =>
                              i === idx ? { ...x, color: e.target.value } : x
                            );
                            commitDraft({ ...draft, titles: arr });
                          }}
                          className="w-7 h-7 rounded bg-transparent border border-slate-700 cursor-pointer shrink-0"
                        />
                        <span className="text-[11px] font-mono text-slate-400">{t.color}</span>
                      </div>
                      <button
                        onClick={() => {
                          if (draft.titles.length <= 1) return;
                          commitDraft({
                            ...draft,
                            titles: draft.titles.filter((_, i) => i !== idx),
                          });
                        }}
                        className="p-1.5 rounded bg-red-950/70 hover:bg-red-900 text-red-300 cursor-pointer justify-self-end"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 5: IMPORTAR / EXPORTAR JSON Y RESTAURAR                     */}
          {/* =============================================================== */}
          {tab === 'backup' && (
            <div className="h-full overflow-y-auto custom-scroll p-4 space-y-4">
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-widest text-amber-400">
                  Exportar Respaldo Completo (Listo para tu APK)
                </h4>
                <p className="text-xs text-slate-300">
                  Descarga o copia toda tu configuración personalizada (página, reglas, personajes, escenarios, torre de aventura y títulos) en formato JSON para guardarla o moverla a otro dispositivo.
                </p>
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/40 text-[11px] text-amber-200 leading-relaxed">
                  <b>Importante sobre el almacenamiento:</b> Los cambios guardados con el botón{' '}
                  <b>GUARDAR CAMBIOS</b> se almacenan en el <b>localStorage de este navegador</b> (cache local).
                  Por eso no se ven desde otro navegador o dispositivo. Para que todo el mundo vea tus cambios en Vercel/APK,{' '}
                  <b>exporta el JSON aquí</b> y luego dime <b>"aplica este JSON como valores por defecto"</b> para que lo incorpore directamente en el código del juego y se publique para todos.
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={handleDownloadJson}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer"
                  >
                    <Download className="w-4 h-4" /> Descargar JSON
                  </button>
                  <button
                    onClick={handleCopyJson}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                  >
                    <Copy className="w-4 h-4" /> Copiar JSON
                  </button>
                  <label className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600/25 hover:bg-sky-600/40 border border-sky-400/50 text-sky-200 text-xs font-bold cursor-pointer">
                    <Upload className="w-4 h-4" /> Subir Archivo JSON
                    <input
                      type="file"
                      accept="application/json,.json"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2.5">
                <h4 className="text-xs font-black uppercase tracking-widest text-sky-400">
                  Pegar e Importar JSON Manualmente
                </h4>
                <textarea
                  rows={6}
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder='Pega aquí tu JSON exportado de CielInfier 3D...'
                  className={`${inputCls} font-mono text-[11px]`}
                />
                <button
                  onClick={() => handleImportJsonText(importText)}
                  disabled={!importText.trim()}
                  className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-black cursor-pointer"
                >
                  Importar y Aplicar JSON
                </button>
              </div>

              <div className="p-4 rounded-xl bg-red-950/25 border border-red-500/35 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-widest text-red-400">
                  Restaurar Valores Originales de Fábrica
                </h4>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleResetSection('page')}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Restaurar Página y Reglas
                  </button>
                  <button
                    onClick={() => handleResetSection('fighters')}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Restaurar Personajes
                  </button>
                  <button
                    onClick={() => handleResetSection('stages')}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Restaurar Escenarios
                  </button>
                  <button
                    onClick={() => handleResetSection('adventure')}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Restaurar Aventura y Títulos
                  </button>
                  <button
                    onClick={() => handleResetSection('all')}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600/30 hover:bg-red-600/50 border border-red-400/60 text-red-100 text-xs font-black cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> RESTAURAR TODO
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* TAB 6: SEGURIDAD DEL ADMIN Y CUENTAS REGISTRADAS                */}
          {/* =============================================================== */}
          {tab === 'security' && (
            <div className="h-full overflow-y-auto custom-scroll p-4 space-y-4">
              {/* Admin Credentials Changer */}
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-widest text-amber-400">
                  1. Credenciales Privadas del Administrador
                </h4>
                <p className="text-xs text-slate-400">
                  El Panel Admin y el Modo Creador están ocultos al público. Para abrir el acceso secreto en móvil o PC puedes: tocar <b>5 veces seguidas el título principal</b>, presionar <b>Ctrl + Shift + A</b>, o entrar con <b>#admin</b> en la URL.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className={labelCls}>Nuevo Usuario Admin</label>
                    <input
                      value={adminNewUser}
                      onChange={(e) => setAdminNewUser(e.target.value)}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Nueva Contraseña Admin</label>
                    <input
                      type="password"
                      value={adminNewPass}
                      onChange={(e) => setAdminNewPass(e.target.value)}
                      placeholder="Escribe nueva contraseña..."
                      className={inputCls}
                    />
                  </div>
                  <button
                    onClick={() => {
                      const res = updateAdminCredentials(adminNewUser, adminNewPass);
                      if (!res.ok) {
                        showToast(res.error ?? 'Error al guardar credenciales');
                      } else {
                        setAdminNewPass('');
                        showToast('Credenciales de Administrador actualizadas');
                      }
                    }}
                    className="py-2 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black cursor-pointer"
                  >
                    Actualizar Acceso Admin
                  </button>
                </div>
              </div>

              {/* Registered Players Management */}
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                <h4 className="text-xs font-black uppercase tracking-widest text-sky-400">
                  2. Jugadores Registrados ({registeredUsers.length})
                </h4>
                {registeredUsers.length === 0 ? (
                  <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-400">
                    Aún no hay cuentas de jugadores registradas en este dispositivo.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {registeredUsers.map((u) => (
                      <div
                        key={u.id}
                        className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs"
                      >
                        <div>
                          <div className="font-black text-white">
                            @{u.username}{' '}
                            <span className="text-[10px] font-normal text-slate-400">
                              (desde {u.createdAt})
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            Récord: <b className="text-emerald-300">{u.progress.bestScore.toLocaleString()}</b> ·
                            Logros: <b className="text-sky-300">{u.unlockedAchievementIds.length}</b> ·
                            Puntos disp.: <b className="text-amber-300">{u.upgradePoints} PTS</b>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              const next = grantPointsToUserById(u.id, 10);
                              setRegisteredUsers(next);
                              onAccountsChanged?.();
                              showToast(`+10 PTS otorgados a @${u.username}`);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-200 text-[11px] font-bold cursor-pointer"
                          >
                            +10 PTS
                          </button>
                          <button
                            onClick={() => {
                              const next = deleteUserAccountById(u.id);
                              setRegisteredUsers(next);
                              onAccountsChanged?.();
                              showToast(`Cuenta @${u.username} eliminada`);
                            }}
                            className="p-1.5 rounded-lg bg-red-950/70 hover:bg-red-900 border border-red-500/40 text-red-300 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
