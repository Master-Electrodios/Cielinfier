import React from 'react';
import { Award, Trophy, X } from 'lucide-react';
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3">
      <div className="w-full max-w-2xl max-h-[86vh] flex flex-col rounded-2xl bg-slate-950 border border-amber-500/40 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-900/70">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display text-lg font-bold text-white">RÉCORDS Y TÍTULOS MARCIALES</h2>
              <p className="text-xs text-slate-400">
                Mejor Título:{' '}
                <span className="font-bold" style={{ color: bestTitle.color }}>
                  {bestTitle.name}
                </span>{' '}
                · Récord: {progress.bestScore.toLocaleString()} pts
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto custom-scroll space-y-5">
          {/* LOCAL HIGH SCORES TABLE */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-amber-400 mb-2">
              Tabla Local de Puntuaciones
            </h3>
            {scores.length === 0 ? (
              <div className="p-6 text-center rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-400">
                Aún no hay puntuaciones registradas. ¡Completa un combate en Aventura o Supervivencia!
              </div>
            ) : (
              <div className="rounded-xl border border-slate-800 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900 text-slate-400 uppercase text-[10px]">
                    <tr>
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Luchador</th>
                      <th className="px-3 py-2">Modo</th>
                      <th className="px-3 py-2">Título</th>
                      <th className="px-3 py-2 text-right">Puntos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 bg-slate-950">
                    {scores.map((s, idx) => (
                      <tr key={s.id} className="hover:bg-slate-900/60">
                        <td className="px-3 py-2 font-mono font-bold text-amber-300">{idx + 1}</td>
                        <td className="px-3 py-2 font-bold text-white">{s.fighterName}</td>
                        <td className="px-3 py-2 uppercase text-[10px] text-slate-400">
                          {s.mode === 'adventure' ? `Avent. Et.${s.stageReached}` : s.mode === 'survival' ? `Superv. Ol.${s.stageReached}` : 'Duelo'}
                        </td>
                        <td className="px-3 py-2 text-amber-200">{s.title}</td>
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
              {[...titles].sort((a, b) => a.minScore - b.minScore).map((t) => {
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
                      <span className="text-xs font-bold" style={{ color: earned ? t.color : '#94a3b8' }}>
                        {t.name}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">{t.minScore.toLocaleString()} pts</span>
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
