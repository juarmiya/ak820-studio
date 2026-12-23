import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Circle,
  Clock,
  Plus,
  Save,
  Square,
  Trash2,
} from 'lucide-react';
import { MacroAction, MacroDef } from '../../shared/types';
import { CODE_TO_HID, hidCodeToLabel } from '../../shared/hidKeycodes';

interface MacrosViewProps {
  connected: boolean;
  macros: MacroDef[];
  onSaveMacros: (next: MacroDef[]) => Promise<void>;
}

export const MacrosView: React.FC<MacrosViewProps> = ({ connected, macros, onSaveMacros }) => {
  const [localMacros, setLocalMacros] = React.useState<MacroDef[]>(macros);
  const [selectedId, setSelectedId] = React.useState<number | null>(macros[0]?.macroId ?? null);
  const [recording, setRecording] = React.useState(false);
  const [delayMode, setDelayMode] = React.useState<'record' | 'fixed' | 'none'>('record');
  const [fixedDelay, setFixedDelay] = React.useState(50);
  const [saving, setSaving] = React.useState(false);
  const lastTimeRef = React.useRef<number>(0);

  React.useEffect(() => {
    setLocalMacros(macros);
    if (selectedId === null && macros.length > 0) {
      setSelectedId(macros[0].macroId);
    }
  }, [macros]);

  const activeMacro = localMacros.find((m) => m.macroId === selectedId) ?? null;

  React.useEffect(() => {
    if (!recording || selectedId === null) return;
    lastTimeRef.current = performance.now();

    const recordEvent = (e: KeyboardEvent, isPress: boolean) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.repeat) return;
      const hid = CODE_TO_HID[e.code];
      if (!hid) return;

      const now = performance.now();
      const rawDelta = Math.min(5000, Math.max(5, Math.round(now - lastTimeRef.current)));
      lastTimeRef.current = now;
      const delay = delayMode === 'none' ? 10 : delayMode === 'fixed' ? fixedDelay : rawDelta;

      const action: MacroAction = {
        isPress,
        actionType: 1,
        keyCode: hid,
        delay,
      };

      setLocalMacros((prev) =>
        prev.map((m) =>
          m.macroId === selectedId ? { ...m, actions: [...m.actions, action] } : m,
        ),
      );
    };

    const down = (e: KeyboardEvent) => recordEvent(e, true);
    const up = (e: KeyboardEvent) => recordEvent(e, false);
    window.addEventListener('keydown', down, true);
    window.addEventListener('keyup', up, true);
    return () => {
      window.removeEventListener('keydown', down, true);
      window.removeEventListener('keyup', up, true);
    };
  }, [recording, selectedId, delayMode, fixedDelay]);

  const handleAddMacro = () => {
    const used = new Set(localMacros.map((m) => m.macroId));
    let nextId = 0;
    while (used.has(nextId) && nextId < 99) nextId++;
    const created: MacroDef = {
      macroId: nextId,
      name: `Macro ${nextId + 1}`,
      actions: [],
    };
    setLocalMacros((prev) => [...prev, created]);
    setSelectedId(nextId);
  };

  const handleDeleteMacro = (id: number) => {
    const next = localMacros.filter((m) => m.macroId !== id);
    setLocalMacros(next);
    if (selectedId === id) setSelectedId(next[0]?.macroId ?? null);
  };

  const handleUpdateDelay = (actionIdx: number, delay: number) => {
    if (selectedId === null) return;
    setLocalMacros((prev) =>
      prev.map((m) =>
        m.macroId === selectedId
          ? {
              ...m,
              actions: m.actions.map((a, i) => (i === actionIdx ? { ...a, delay } : a)),
            }
          : m,
      ),
    );
  };

  const handleDeleteAction = (actionIdx: number) => {
    if (selectedId === null) return;
    setLocalMacros((prev) =>
      prev.map((m) =>
        m.macroId === selectedId
          ? { ...m, actions: m.actions.filter((_, i) => i !== actionIdx) }
          : m,
      ),
    );
  };

  const handleSaveAll = async () => {
    setSaving(true);
    try {
      await onSaveMacros(localMacros);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex h-full min-h-0">
      {/* Left Macros List (AK820 Studio Style) */}
      <aside className="w-64 bg-[#141414] border-r border-[#242424] flex flex-col shrink-0">
        <div className="p-4 border-b border-[#242424] flex items-center justify-between">
          <span className="text-[11px] font-bold tracking-[0.16em] text-[#9A9A9A] uppercase">
            LISTA DE MACROS
          </span>
          <button
            onClick={handleAddMacro}
            className="w-7 h-7 rounded bg-studio-accent hover:bg-studio-accentHover text-black flex items-center justify-center"
            title="Nueva Macro"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {localMacros.length === 0 ? (
            <div className="p-4 text-center text-xs text-[#777]">
              Pulsa <span className="text-studio-accent font-bold">+</span> para crear tu primera
              macro
            </div>
          ) : (
            localMacros.map((m) => {
              const active = m.macroId === selectedId;
              return (
                <div
                  key={m.macroId}
                  onClick={() => setSelectedId(m.macroId)}
                  className={`px-3 py-2.5 rounded cursor-pointer flex items-center justify-between border transition-all ${
                    active
                      ? 'bg-[#261B0B] border-studio-accent/60 text-white'
                      : 'bg-transparent border-transparent hover:bg-[#1C1C1C] text-[#BBBBBB]'
                  }`}
                >
                  <div>
                    <div className="text-xs font-semibold">{m.name}</div>
                    <div className="text-[10px] text-[#7E7E7E] font-mono">
                      Slot M{m.macroId + 1} · {m.actions.length} eventos
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteMacro(m.macroId);
                    }}
                    className="p-1 text-[#777] hover:text-red-400"
                    title="Eliminar macro"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        <div className="p-3 border-t border-[#242424]">
          <button
            disabled={!connected || saving}
            onClick={() => void handleSaveAll()}
            className="w-full py-2.5 rounded bg-studio-accent hover:bg-studio-accentHover text-black text-xs font-bold tracking-[0.12em] uppercase flex items-center justify-center gap-2 disabled:opacity-40"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'GUARDANDO...' : 'GUARDAR EN TECLADO'}
          </button>
        </div>
      </aside>

      {/* Center Timeline & Recorder */}
      <div className="flex-1 flex flex-col bg-[#0D0D0D] min-w-0">
        {!activeMacro ? (
          <div className="flex-1 flex items-center justify-center text-sm text-[#777]">
            Selecciona o crea una macro en el panel izquierdo
          </div>
        ) : (
          <>
            {/* Recorder Toolbar */}
            <div className="px-6 py-4 bg-[#121212] border-b border-[#242424] flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  value={activeMacro.name}
                  onChange={(e) =>
                    setLocalMacros((prev) =>
                      prev.map((m) =>
                        m.macroId === activeMacro.macroId ? { ...m, name: e.target.value } : m,
                      ),
                    )
                  }
                  className="bg-[#1B1B1B] border border-[#333] focus:border-studio-accent rounded px-3 py-1.5 text-sm font-bold text-white outline-none w-52"
                />
                <button
                  onClick={() => setRecording((r) => !r)}
                  className={`px-4 py-2 rounded text-xs font-bold tracking-[0.12em] uppercase flex items-center gap-2 transition-all ${
                    recording
                      ? 'bg-red-600 hover:bg-red-500 text-white animate-pulse'
                      : 'bg-[#2E200B] hover:bg-[#3D2A0F] border border-studio-accent text-studio-accent'
                  }`}
                >
                  {recording ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-current" /> DETENER GRABACIÓN
                    </>
                  ) : (
                    <>
                      <Circle className="w-3.5 h-3.5 fill-red-500 text-red-500" /> GRABAR
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-3 text-xs">
                <span className="text-[#8A8A8A] uppercase font-bold text-[10px] tracking-wider">
                  Retardo:
                </span>
                <select
                  value={delayMode}
                  onChange={(e) => setDelayMode(e.target.value as 'record' | 'fixed' | 'none')}
                  className="bg-[#1B1B1B] border border-[#333] rounded px-2.5 py-1.5 text-xs text-white outline-none"
                >
                  <option value="record">Grabar retardo real</option>
                  <option value="fixed">Retardo fijo (ms)</option>
                  <option value="none">Sin retardo (10ms)</option>
                </select>
                {delayMode === 'fixed' && (
                  <input
                    type="number"
                    min={10}
                    max={5000}
                    value={fixedDelay}
                    onChange={(e) => setFixedDelay(Number(e.target.value) || 50)}
                    className="w-20 bg-[#1B1B1B] border border-[#333] rounded px-2 py-1.5 text-xs font-mono text-white"
                  />
                )}
                <button
                  onClick={() =>
                    setLocalMacros((prev) =>
                      prev.map((m) =>
                        m.macroId === activeMacro.macroId ? { ...m, actions: [] } : m,
                      ),
                    )
                  }
                  className="px-3 py-1.5 rounded bg-[#1B1B1B] hover:bg-[#2A1717] border border-[#333] text-xs text-[#AAA] hover:text-red-400"
                >
                  Limpiar
                </button>
              </div>
            </div>

            {/* Event List */}
            <div className="flex-1 overflow-y-auto p-6">
              {activeMacro.actions.length === 0 ? (
                <div className="h-full border border-dashed border-[#2C2C2C] rounded flex flex-col items-center justify-center text-center p-8">
                  <div className="text-sm font-semibold text-white">
                    {recording
                      ? 'Escuchando teclado... pulsa las teclas de tu macro'
                      : 'Macro vacía'}
                  </div>
                  <p className="text-xs text-[#7E7E7E] mt-1 max-w-md">
                    Pulsa GRABAR, ejecuta la secuencia de teclas y luego haz clic en GUARDAR EN
                    TECLADO. Después podrás asignarla a cualquier tecla desde TECLADO → PERSONALIZAR.
                  </p>
                </div>
              ) : (
                <div className="max-w-2xl space-y-1.5">
                  {activeMacro.actions.map((act, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between px-4 py-2 rounded bg-[#161616] border border-[#262626] hover:border-[#3A3A3A]"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] font-mono text-[#666] w-6">#{idx + 1}</span>
                        {act.isPress ? (
                          <span className="flex items-center gap-1 text-[11px] font-bold text-studio-accent">
                            <ArrowDown className="w-3.5 h-3.5" /> PULSAR
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-[11px] font-bold text-[#9A9A9A]">
                            <ArrowUp className="w-3.5 h-3.5" /> SOLTAR
                          </span>
                        )}
                        <span className="px-2.5 py-0.5 rounded bg-[#222] border border-[#3A3A3A] text-xs font-mono font-bold text-white">
                          {hidCodeToLabel(act.keyCode)}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5 text-xs text-[#9A9A9A]">
                          <Clock className="w-3.5 h-3.5 text-studio-accent" />
                          <input
                            type="number"
                            min={1}
                            max={10000}
                            value={act.delay}
                            onChange={(e) => handleUpdateDelay(idx, Number(e.target.value) || 10)}
                            className="w-16 bg-[#101010] border border-[#303030] rounded px-1.5 py-0.5 text-xs font-mono text-white text-right"
                          />
                          <span>ms</span>
                        </div>
                        <button
                          onClick={() => handleDeleteAction(idx)}
                          className="text-[#666] hover:text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
