import React, { useMemo, useState } from 'react';
import {
  ArrowUpCircle,
  Award,
  CheckCircle2,
  Crown,
  Lock,
  LogIn,
  LogOut,
  Sparkles,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { isFighterUnlocked } from '../data/characters';
import {
  FighterDefinition,
  GameConfig,
  SaveProgress,
  UpgradeableAttribute,
  UserAccount,
} from '../types/game';
import {
  ACHIEVEMENTS,
  applyFighterUpgrades,
  ATTRIBUTE_UPGRADE_META,
  EMPTY_STAT_UPGRADES,
  evaluateUserAchievements,
  getAttributeUpgradeCost,
  getTitleCombatRewardPoints,
  getTitleUnlockPoints,
  isUsernameTaken,
  loginUserAccount,
  registerUserAccount,
  saveUserAccount,
} from '../utils/accounts';
import { getTitleForScoreFromList } from '../utils/gameConfig';

export type AccountModalTab = 'profile' | 'upgrades' | 'achievements';

interface PlayerAccountModalProps {
  config: GameConfig;
  account: UserAccount | null;
  guestProgress: SaveProgress;
  initialTab?: AccountModalTab;
  initialFighterId?: string;
  onAuthSuccess: (account: UserAccount) => void;
  onAccountUpdated: (account: UserAccount) => void;
  onLogout: () => void;
  onClose: () => void;
}

export const PlayerAccountModal: React.FC<PlayerAccountModalProps> = ({
  config,
  account,
  guestProgress,
  initialTab = 'profile',
  initialFighterId,
  onAuthSuccess,
  onAccountUpdated,
  onLogout,
  onClose,
}) => {
  const [tab, setTab] = useState<AccountModalTab>(account ? initialTab : 'profile');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('register');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [migrateGuest, setMigrateGuest] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const unlockedFighters = useMemo(() => {
    if (!account) return [];
    return config.fighters
      .filter((f) => isFighterUnlocked(f, account.progress))
      .sort((a, b) => a.level - b.level || (a.role === 'comun' ? -1 : 1));
  }, [account, config.fighters]);

  const [selectedFighterId, setSelectedFighterId] = useState<string>(
    initialFighterId && unlockedFighters.some((f) => f.id === initialFighterId)
      ? initialFighterId
      : unlockedFighters[0]?.id ?? config.fighters[0]?.id ?? ''
  );

  const selectedBaseFighter: FighterDefinition | undefined =
    unlockedFighters.find((f) => f.id === selectedFighterId) ?? unlockedFighters[0];

  const cleanTypedUser = username.trim();
  const usernameTakenLive =
    authMode === 'register' && cleanTypedUser.length >= 3 ? isUsernameTaken(cleanTypedUser) : false;

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (authMode === 'register') {
      if (password !== confirmPassword) {
        setError('Las contraseñas no coinciden.');
        return;
      }
      const res = registerUserAccount(
        username,
        password,
        config.titles,
        migrateGuest ? guestProgress : undefined
      );
      if (!res.ok || !res.account) {
        setError(res.error ?? 'No se pudo completar el registro.');
        return;
      }
      onAuthSuccess(res.account);
      setTab('upgrades');
    } else {
      const res = loginUserAccount(username, password);
      if (!res.ok || !res.account) {
        setError(res.error ?? 'Error al iniciar sesión.');
        return;
      }
      onAuthSuccess(res.account);
    }
  };

  const handleUpgradeAttribute = (attr: UpgradeableAttribute) => {
    if (!account || !selectedBaseFighter) return;
    const currentUpgrades = account.fighterUpgrades[selectedBaseFighter.id] ?? {
      ...EMPTY_STAT_UPGRADES,
    };
    const currentRank = currentUpgrades[attr];
    const cost = getAttributeUpgradeCost(selectedBaseFighter, currentRank);
    if (account.upgradePoints < cost) return;

    const nextFighterUpgrades = {
      ...account.fighterUpgrades,
      [selectedBaseFighter.id]: {
        ...currentUpgrades,
        [attr]: currentRank + 1,
      },
    };

    const draftAccount: UserAccount = {
      ...account,
      upgradePoints: account.upgradePoints - cost,
      fighterUpgrades: nextFighterUpgrades,
    };

    const { updatedAccount } = evaluateUserAchievements(draftAccount);
    saveUserAccount(updatedAccount);
    onAccountUpdated(updatedAccount);
  };

  const sortedTitles = useMemo(
    () => [...config.titles].sort((a, b) => a.minScore - b.minScore),
    [config.titles]
  );

  const activeTitle = account
    ? getTitleForScoreFromList(account.progress.bestScore, config.titles)
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-3">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-slate-950 border border-sky-500/40 shadow-2xl overflow-hidden">
        {/* HEADER */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-slate-800 bg-slate-900/80">
          <div className="flex items-center gap-2.5">
            <UserCheck className="w-5 h-5 text-sky-400" />
            <div>
              <h2 className="font-display text-base sm:text-lg font-black text-white">
                {account ? `PERFIL DE GUERRERO · @${account.username}` : 'CUENTA DE JUGADOR (OPCIONAL)'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {account
                  ? `Puntos de Mejora disponibles: ${account.upgradePoints} PTS · Logros: ${account.unlockedAchievementIds.length}/${ACHIEVEMENTS.length}`
                  : 'Puedes jugar y guardar récords sin registrarte, o crear cuenta única para Logros y Mejoras.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {account && (
              <span className="px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-400/60 text-amber-300 text-xs font-black">
                ⚡ {account.upgradePoints} PTS
              </span>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* NAVIGATION TABS WHEN LOGGED IN */}
        {account && (
          <div className="flex items-center gap-1.5 px-5 py-2 bg-slate-900/50 border-b border-slate-800 overflow-x-auto">
            <button
              onClick={() => setTab('profile')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                tab === 'profile'
                  ? 'bg-sky-500 text-slate-950 border-sky-300'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:bg-slate-800'
              }`}
            >
              Resumen & Títulos
            </button>
            <button
              onClick={() => setTab('upgrades')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer flex items-center gap-1 ${
                tab === 'upgrades'
                  ? 'bg-amber-500 text-slate-950 border-amber-300'
                  : 'bg-slate-950 text-amber-200 border-slate-800 hover:bg-slate-800'
              }`}
            >
              <ArrowUpCircle className="w-3.5 h-3.5" />
              Mejorar Personajes ({account.upgradePoints} PTS)
            </button>
            <button
              onClick={() => setTab('achievements')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer flex items-center gap-1 ${
                tab === 'achievements'
                  ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                  : 'bg-slate-950 text-emerald-200 border-slate-800 hover:bg-slate-800'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              Mis Logros ({account.unlockedAchievementIds.length}/{ACHIEVEMENTS.length})
            </button>
          </div>
        )}

        {/* MODAL BODY */}
        <div className="flex-1 min-h-0 overflow-y-auto custom-scroll p-4 sm:p-5">
          {/* =============================================================== */}
          {/* GUEST VIEW: REGISTER OR LOGIN                                   */}
          {/* =============================================================== */}
          {!account && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
              <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-500/15 border border-sky-400/40 text-sky-300 text-[11px] font-bold">
                  <Sparkles className="w-3.5 h-3.5" /> 100% Opcional
                </div>
                <h3 className="font-display text-lg font-black text-white">
                  ¿Por qué crear tu cuenta de guerrero?
                </h3>
                <ul className="space-y-2 text-xs text-slate-300">
                  <li className="flex items-start gap-2">
                    <span className="text-amber-400 font-bold">✦</span>
                    <span>
                      <b>Nombre de Usuario Único:</b> Tus récords se publican automáticamente con tu identidad verificada.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-emerald-400 font-bold">✦</span>
                    <span>
                      <b>Registro de Logros:</b> Desbloquea los 12 trofeos oficiales derrotando Maestros y superando oleadas de Supervivencia.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-purple-400 font-bold">✦</span>
                    <span>
                      <b>Puntos por Título Acumulables:</b> Cada título obtenido te otorga puntos para subir la Vida, Fuerza, Velocidad, Resistencia y Ataque de cualquier personaje que hayas desbloqueado.
                    </span>
                  </li>
                </ul>
                <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] text-slate-400">
                  Nota: Si prefieres jugar como <b>Visitante</b>, no necesitas registrarte; al terminar cualquier partida podrás escribir tu nombre directamente en la Tabla de Récords.
                </div>
              </div>

              <form
                onSubmit={handleAuthSubmit}
                className="p-4 rounded-2xl bg-slate-900/85 border border-slate-800 space-y-3"
              >
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-950 border border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('register');
                      setError(null);
                    }}
                    className={`py-2 rounded-lg text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer ${
                      authMode === 'register'
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Registrarse
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthMode('login');
                      setError(null);
                    }}
                    className={`py-2 rounded-lg text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer ${
                      authMode === 'login'
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <LogIn className="w-3.5 h-3.5" /> Iniciar Sesión
                  </button>
                </div>

                {error && (
                  <div className="p-2.5 rounded-xl bg-red-950/75 border border-red-500/60 text-xs font-semibold text-red-200">
                    {error}
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Nombre de Usuario Único
                    </label>
                    {authMode === 'register' && cleanTypedUser.length >= 3 && (
                      <span
                        className={`text-[10px] font-bold ${
                          usernameTakenLive ? 'text-red-400' : 'text-emerald-400'
                        }`}
                      >
                        {usernameTakenLive ? '✗ Ya está en uso' : '✓ Disponible'}
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Ej: GuerreroZ_99"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 focus:outline-none text-xs text-white"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                    Contraseña
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 4 caracteres"
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 focus:outline-none text-xs text-white"
                  />
                </div>

                {authMode === 'register' && (
                  <>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                        Confirmar Contraseña
                      </label>
                      <input
                        type="password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Repite la contraseña"
                        className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 focus:border-sky-400 focus:outline-none text-xs text-white"
                      />
                    </div>

                    {(guestProgress.bestScore > 0 || guestProgress.defeatedBossIds.length > 0) && (
                      <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer pt-1">
                        <input
                          type="checkbox"
                          checked={migrateGuest}
                          onChange={(e) => setMigrateGuest(e.target.checked)}
                        />
                        <span>
                          Conservar mi progreso actual de visitante ({guestProgress.defeatedBossIds.length} jefes,{' '}
                          {guestProgress.bestScore.toLocaleString()} pts)
                        </span>
                      </label>
                    )}
                  </>
                )}

                <button
                  type="submit"
                  disabled={authMode === 'register' && usernameTakenLive}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-sky-400 to-blue-600 hover:brightness-110 disabled:opacity-40 text-slate-950 font-black text-xs uppercase tracking-wider cursor-pointer"
                >
                  {authMode === 'register' ? 'Crear Cuenta y Recibir Puntos' : 'Entrar a mi Cuenta'}
                </button>
              </form>
            </div>
          )}

          {/* =============================================================== */}
          {/* LOGGED-IN TAB 1: PROFILE & TITLE REWARDS                        */}
          {/* =============================================================== */}
          {account && tab === 'profile' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                  <div className="text-[10px] uppercase text-slate-400 font-bold">Puntos Disponibles</div>
                  <div className="text-xl font-black text-amber-300 font-mono mt-0.5">
                    {account.upgradePoints} PTS
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                  <div className="text-[10px] uppercase text-slate-400 font-bold">Puntos Acumulados</div>
                  <div className="text-xl font-black text-emerald-300 font-mono mt-0.5">
                    {account.totalPointsEarned} PTS
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                  <div className="text-[10px] uppercase text-slate-400 font-bold">Mejor Récord</div>
                  <div className="text-xl font-black text-sky-300 font-mono mt-0.5">
                    {account.progress.bestScore.toLocaleString()}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                  <div className="text-[10px] uppercase text-slate-400 font-bold">Título Actual</div>
                  <div
                    className="text-sm font-black truncate mt-1"
                    style={{ color: activeTitle?.color ?? '#fff' }}
                  >
                    {activeTitle?.name}
                  </div>
                </div>
              </div>

              {/* Title Points Reward Table */}
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2.5">
                <h3 className="text-xs font-black uppercase tracking-widest text-amber-400">
                  Títulos Obtenidos y Recompensa de Puntos Acumulables
                </h3>
                <p className="text-[11px] text-slate-400">
                  Recibes un bono grande al alcanzar cada nuevo Título por primera vez, más puntos adicionales acumulables en cada victoria según el Título obtenido en tu partida.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {sortedTitles.map((t, idx) => {
                    const earned = account.earnedTitleIds.includes(t.id);
                    const unlockBonus = getTitleUnlockPoints(idx);
                    const matchBonus = getTitleCombatRewardPoints(idx);
                    return (
                      <div
                        key={t.id}
                        className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border ${
                          earned
                            ? 'bg-slate-950/90 border-amber-500/45'
                            : 'bg-slate-950/45 border-slate-800/70 opacity-65'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span
                              className="text-xs font-black"
                              style={{ color: earned ? t.color : '#94a3b8' }}
                            >
                              {t.name}
                            </span>
                            {earned && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Req: {t.minScore.toLocaleString()} pts
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-[11px] font-bold text-amber-300">
                            +{unlockBonus} PTS desbloqueo
                          </div>
                          <div className="text-[10px] text-emerald-300">
                            +{matchBonus} PTS / victoria
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-[11px] text-slate-500">
                  Miembro desde: {account.createdAt} · Victorias: {account.totalMatchesWon}
                </span>
                <button
                  onClick={() => {
                    onLogout();
                    onClose();
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-950/60 hover:bg-red-900/70 border border-red-500/40 text-red-200 text-xs font-bold cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" /> Cerrar Sesión (Volver a Visitante)
                </button>
              </div>
            </div>
          )}

          {/* =============================================================== */}
          {/* LOGGED-IN TAB 2: CHARACTER ATTRIBUTE UPGRADES                   */}
          {/* =============================================================== */}
          {account && tab === 'upgrades' && (
            <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-4">
              {/* Left: Unlocked Fighters Picker */}
              <div className="space-y-1.5 max-h-[58vh] overflow-y-auto custom-scroll pr-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Personajes Desbloqueados ({unlockedFighters.length}/{config.fighters.length})
                </div>
                {unlockedFighters.map((f) => {
                  const up = account.fighterUpgrades[f.id];
                  const totalRanks = up
                    ? up.hp + up.strength + up.speed + up.resistance + up.attackPower
                    : 0;
                  const active = selectedBaseFighter?.id === f.id;
                  return (
                    <button
                      key={f.id}
                      onClick={() => setSelectedFighterId(f.id)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition cursor-pointer ${
                        active
                          ? 'bg-amber-500/20 border-amber-400 text-white'
                          : 'bg-slate-900/70 hover:bg-slate-800 border-slate-800 text-slate-300'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1 text-xs font-bold truncate">
                          {f.role === 'maestro' && (
                            <Crown className="w-3 h-3 text-amber-400 shrink-0" />
                          )}
                          <span className="truncate">{f.name}</span>
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Nv.{f.level} · {f.role === 'maestro' ? 'Maestro' : 'Común'}
                        </div>
                      </div>
                      {totalRanks > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/25 border border-emerald-400/50 text-[10px] font-black text-emerald-300">
                          +{totalRanks}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Right: Attribute Upgrade Forge */}
              {selectedBaseFighter && (
                <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4">
                  {(() => {
                    const currentUpgrades = account.fighterUpgrades[selectedBaseFighter.id] ?? {
                      ...EMPTY_STAT_UPGRADES,
                    };
                    const boosted = applyFighterUpgrades(selectedBaseFighter, currentUpgrades);
                    const baseCostPreview = getAttributeUpgradeCost(selectedBaseFighter, 0);

                    return (
                      <>
                        <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-800">
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-display text-xl font-black text-white">
                                {selectedBaseFighter.name}
                              </h3>
                              <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-[10px] font-bold text-amber-300">
                                Nivel {selectedBaseFighter.level} ·{' '}
                                {selectedBaseFighter.role === 'maestro' ? 'MAESTRO' : 'Común'}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              Costo base por nivel y rango ({selectedBaseFighter.role === 'maestro' ? 'Maestro pide más puntos' : 'Personaje Común'}):{' '}
                              <b className="text-amber-300">{baseCostPreview} PTS</b> inicial.
                            </p>
                          </div>

                          <div className="px-3 py-1.5 rounded-xl bg-slate-950 border border-amber-400/50 text-right">
                            <div className="text-[9px] uppercase text-slate-400 font-bold">
                              Tus Puntos
                            </div>
                            <div className="text-base font-mono font-black text-amber-300">
                              {account.upgradePoints} PTS
                            </div>
                          </div>
                        </div>

                        {/* Current Effective Stats Summary */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                          <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                            <div className="text-[10px] text-slate-400">Vida</div>
                            <div className="font-bold text-emerald-300">
                              {boosted.stats.maxHp}{' '}
                              {currentUpgrades.hp > 0 && (
                                <span className="text-[10px] text-emerald-400">
                                  (+{boosted.stats.maxHp - selectedBaseFighter.stats.maxHp})
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                            <div className="text-[10px] text-slate-400">Fuerza</div>
                            <div className="font-bold text-orange-300">
                              {boosted.stats.strength} PF{' '}
                              {currentUpgrades.strength > 0 && (
                                <span className="text-[10px] text-emerald-400">
                                  (+{boosted.stats.strength - selectedBaseFighter.stats.strength})
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                            <div className="text-[10px] text-slate-400">Velocidad</div>
                            <div className="font-bold text-sky-300">
                              {boosted.stats.speed} km/h{' '}
                              {currentUpgrades.speed > 0 && (
                                <span className="text-[10px] text-emerald-400">
                                  (+{boosted.stats.speed - selectedBaseFighter.stats.speed})
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                            <div className="text-[10px] text-slate-400">Resistencia</div>
                            <div className="font-bold text-purple-300">
                              {boosted.stats.resistance}%{' '}
                              {currentUpgrades.resistance > 0 && (
                                <span className="text-[10px] text-emerald-400">
                                  (+{boosted.stats.resistance - selectedBaseFighter.stats.resistance}%)
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* 5 Upgrade Rows */}
                        <div className="space-y-2">
                          {ATTRIBUTE_UPGRADE_META.map((meta) => {
                            const rank = currentUpgrades[meta.key];
                            const cost = getAttributeUpgradeCost(selectedBaseFighter, rank);
                            const canAfford = account.upgradePoints >= cost;
                            return (
                              <div
                                key={meta.key}
                                className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-950/90 border border-slate-800"
                              >
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span
                                      className="text-xs font-extrabold"
                                      style={{ color: meta.color }}
                                    >
                                      {meta.label}
                                    </span>
                                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-300">
                                      Rango {rank}
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-slate-400">
                                    Mejora por nivel: <b className="text-slate-200">{meta.bonusPerRankLabel}</b>
                                  </div>
                                </div>

                                <button
                                  onClick={() => handleUpgradeAttribute(meta.key)}
                                  disabled={!canAfford}
                                  className={`px-3 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition ${
                                    canAfford
                                      ? 'bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 text-slate-950 cursor-pointer shadow'
                                      : 'bg-slate-900 border border-slate-800 text-slate-500 cursor-not-allowed'
                                  }`}
                                >
                                  <ArrowUpCircle className="w-4 h-4" />
                                  Mejorar · {cost} PTS
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          {/* =============================================================== */}
          {/* LOGGED-IN TAB 3: ACHIEVEMENTS                                   */}
          {/* =============================================================== */}
          {account && tab === 'achievements' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ACHIEVEMENTS.map((ach) => {
                const isUnlocked = account.unlockedAchievementIds.includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border transition ${
                      isUnlocked
                        ? 'bg-slate-900/90 border-emerald-500/45 shadow-md'
                        : 'bg-slate-950/60 border-slate-800/80 opacity-60'
                    }`}
                  >
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center text-xl shrink-0 border"
                      style={{
                        borderColor: isUnlocked ? ach.color : '#334155',
                        backgroundColor: isUnlocked ? `${ach.color}22` : '#0f172a',
                      }}
                    >
                      {isUnlocked ? ach.badge : <Lock className="w-4 h-4 text-slate-500" />}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="text-xs font-black truncate"
                          style={{ color: isUnlocked ? ach.color : '#94a3b8' }}
                        >
                          {ach.title}
                        </span>
                        {isUnlocked && (
                          <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-[9px] font-bold text-emerald-300">
                            LOGRADO
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                        {ach.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
