import React, { useEffect, useState } from 'react';
import { Keyboard, RotateCcw, X } from 'lucide-react';
import { CONTROL_METADATA, DEFAULT_KEY_BINDINGS, formatKeyCode } from '../data/controls';
import { ControlAction, KeyBindings } from '../types/game';

interface ControlsModalProps {
  bindings: KeyBindings;
  onChange: (next: KeyBindings) => void;
  onClose: () => void;
}

export const ControlsModal: React.FC<ControlsModalProps> = ({ bindings, onChange, onClose }) => {
  const [listeningAction, setListeningAction] = useState<ControlAction | null>(null);

  useEffect(() => {
    if (!listeningAction) return;
    const handleKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setListeningAction(null);
        return;
      }
      onChange({
        ...bindings,
        [listeningAction]: e.code,
      });
      setListeningAction(null);
    };
    window.addEventListener('keydown', handleKey, { capture: true });
    return () => window.removeEventListener('keydown', handleKey, { capture: true });
  }, [listeningAction, bindings, onChange]);

  const groups: Array<{ id: 'direction' | 'action' | 'power'; title: string }> = [
    { id: 'direction', title: 'Controles de Dirección (Movimiento 3D)' },
    { id: 'action', title: 'Controles de Acción Marcial' },
    { id: 'power', title: '5 Botones de Poder Especial (% de Energía)' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3">
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl bg-slate-950 border border-amber-500/40 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-slate-900/70">
          <div className="flex items-center gap-2.5">
            <Keyboard className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display text-lg font-bold text-white">CONTROLES MODIFICABLES</h2>
              <p className="text-xs text-slate-400">
                Haz clic en cualquier acción y presiona la nueva tecla que prefieras.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onChange({ ...DEFAULT_KEY_BINDINGS })}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 border border-slate-700"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restaurar
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto custom-scroll space-y-5">
          {groups.map((grp) => (
            <div key={grp.id}>
              <h3 className="text-xs font-bold uppercase tracking-widest text-amber-400 mb-2">
                {grp.title}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {CONTROL_METADATA.filter((m) => m.group === grp.id).map((meta) => {
                  const isListening = listeningAction === meta.action;
                  return (
                    <div
                      key={meta.action}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-800"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{meta.label}</div>
                        <div className="text-[10px] text-slate-400 truncate">{meta.description}</div>
                      </div>
                      <button
                        onClick={() => setListeningAction(meta.action)}
                        className={`shrink-0 min-w-[78px] px-2.5 py-1.5 rounded-lg text-xs font-black tracking-wider border transition ${
                          isListening
                            ? 'bg-amber-500 text-slate-950 border-amber-300 animate-pulse'
                            : 'bg-slate-950 hover:bg-slate-800 text-amber-300 border-amber-500/40'
                        }`}
                      >
                        {isListening ? 'TECLA...' : formatKeyCode(bindings[meta.action])}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
