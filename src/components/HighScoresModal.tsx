import React from 'react';
import { Award, ShieldCheck, Trophy, X } from 'lucide-react';
import { HighScoreEntry, PlayerTitle, SaveProgress } from '../types/game';
import { getTitleForScoreFromList } from '../utils/gameConfig';

interface HighScoresModalProps {
  scores: HighScoreEntry[];
  titles: PlayerTitle[];
  progress: SaveProgress;
  onClose: () => void;
}

export const HighScoresModal: React.FC<HighScoresModalProps> = ({
  scores,
  titles,
  progress,
  onClose,
}) => {
  const bestTitle = getTitleForScoreFromList(progress.bestScore, titles);

  const formatModeLabel = (s: HighScoreEntry) => {
    if (s.mode === 'adventure') return `Aventura (Et.${s.stageReached})`;
    if (s.mode === 'survival') return `Supervivencia (Ol.${s.stageReached})`;
    return 'Duelo 3D';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3">
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-2xl bg-slate-950 border border-amber-500/40 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-900/70">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                TABLA DE RÉCORDS Y TÍTULOS MARCIALES
              </h2>
              <p className="text-xs text-slate-400">
                Tu Mejor Título:{' '}
                <span className="font-bold" style={{ color: bestTitle.color }}>
                  {bestTitle.name}
                </span>{' '}
                · Récord Personal: {progress.bestScore.toLocaleString()} pts
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto custom-scroll space-y-5">
          {/* LOCAL HIGH SCORES TABLE */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-amber-400 mb-2">
              Clasificación de Guerreros y Visitantes
            </h3>
            {scores.length === 0 ? (
              <div className="p-6 text-center rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-400">
                Aún no hay puntuaciones registradas. ¡Juega cualquier combate y deja tu nombre en la tabla!
              </div>
            ) : (
              <div className="rounded-xl border border-slate-800 overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[540px]">
                  <thead className="bg-slate-900 text-slate-400 uppercase text-[10px]">
                    <tr>
                      <th className="px-3 py-2.5">#</th>
                      <th className="px-3 py-2.5">Jugador</th>
                      <th className="px-3 py-2.5">Personaje</th>
                      <th className="px-3 py-2.5">Modo de Juego</th>
                      <th className="px-3 py-2.5">Título Obtenido</th>
                      <th className="px-3 py-2.5 text-right">Puntos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 bg-slate-950">
                    {scores.map((s, idx) => (
                      <tr key={s.id} className="hover:bg-slate-900/60">
                        <td className="px-3 py-2 font-mono font-bold text-amber-300">{idx + 1}</td>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-1.5">
                            <span className="font-extrabold text-white">
                              {s.playerName || 'Visitante'}
                            </span>
                            {s.isRegistered && (
                              <span
                                title="Usuario Registrado"
                                className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-sky-500/20 border border-sky-400/40 text-[9px] font-bold text-sky-300"
                              >
                                <ShieldCheck className="w-2.5 h-2.5" /> CUENTA
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-3 py-2 font-semibold text-amber-100">{s.fighterName}</td>
                        <td className="px-3 py-2 text-[11px] text-slate-300">
                          {formatModeLabel(s)}
                        </td>
                        <td className="px-3 py-2 font-semibold text-amber-300">{s.title}</td>
                        <td className="px-3 py-2 text-right font-mono font-bold text-emerald-300">
                          {s.score.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* PLAYER TITLES PROGRESSION */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-sky-400 mb-2 flex items-center gap-1.5">
              <Award className="w-4 h-4" /> Escalera de Títulos por Puntuación
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[...titles]
                .sort((a, b) => a.minScore - b.minScore)
                .map((t) => {
                  const earned = progress.bestScore >= t.minScore;
                  return (
                    <div
                      key={t.id}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl border ${
                        earned
                          ? 'bg-slate-900/90 border-amber-500/40'
                          : 'bg-slate-950/60 border-slate-800/70 opacity-60'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="w-6 h-6 rounded-md flex items-center justify-center text-[11px] font-black bg-slate-950 border"
                          style={{ color: t.color, borderColor: t.color }}
                        >
                          {t.badge}
                        </span>
                        <span
                          className="text-xs font-bold"
                          style={{ color: earned ? t.color : '#94a3b8' }}
                        >
                          {t.name}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">
                        {t.minScore.toLocaleString()} pts
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
