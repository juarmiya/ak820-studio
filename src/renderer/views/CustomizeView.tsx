import React from 'react';
import {
  Ban,
  ChevronDown,
  ChevronRight,
  Gamepad2,
  Keyboard,
  Mouse,
  Music,
  Play,
  RotateCcw,
  Save,
  Sparkles,
} from 'lucide-react';
import { GameModeState, KeyBindingEntry, MacroDef } from '../../shared/types';
import { AK820_ROWS } from '../../shared/ak820Layout';
import {
  CODE_TO_HID,
  HID_KEYS,
  hidCodeToLabel,
  MOUSE_ACTIONS,
  MULTIMEDIA_ACTIONS,
} from '../../shared/hidKeycodes';
import { KeyboardVisual } from '../components/KeyboardVisual';
import { SynapseToggle } from '../components/SynapseToggle';

interface CustomizeViewProps {
  connected: boolean;
  gameMode: GameModeState;
  macros: MacroDef[];
  normalBindings: Map<number, KeyBindingEntry>;
  fnBindings: Map<number, KeyBindingEntry>;
  onChangeGameMode: (next: GameModeState) => void;
  onSaveBindings: (next: Map<number, KeyBindingEntry>, fnLayer: boolean) => Promise<void>;
}

type CategoryId = 'default' | 'keyboard' | 'mouse' | 'macro' | 'multimedia' | 'disable';

export const CustomizeView: React.FC<CustomizeViewProps> = ({
  connected,
  gameMode,
  macros,
  normalBindings,
  fnBindings,
  onChangeGameMode,
  onSaveBindings,
}) => {
  const [layer, setLayer] = React.useState<'standard' | 'fn'>('standard');
  const [selectedKeyId, setSelectedKeyId] = React.useState<number | null>(34); // W by default
  const [openCat, setOpenCat] = React.useState<CategoryId>('keyboard');
  const [capturing, setCapturing] = React.useState(false);
  const [selectedHidCode, setSelectedHidCode] = React.useState(4);
  const [selectedMouseVal, setSelectedMouseVal] = React.useState(1);
  const [selectedMediaVal, setSelectedMediaVal] = React.useState(0x00cd);
  const [selectedMacroId, setSelectedMacroId] = React.useState(0);
  const [saving, setSaving] = React.useState(false);

  const activeBindings = layer === 'standard' ? normalBindings : fnBindings;
  const selectedKeyDef = AK820_ROWS.flat().find((k) => k.ledId === selectedKeyId);

  React.useEffect(() => {
    if (!capturing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const hid = CODE_TO_HID[e.code];
      if (hid) {
        setSelectedHidCode(hid);
        setCapturing(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [capturing]);

  const applyBinding = async (entry: KeyBindingEntry) => {
    if (selectedKeyId === null) return;
    setSaving(true);
    try {
      const next = new Map(activeBindings);
      next.set(selectedKeyId, entry);
      await onSaveBindings(next, layer === 'fn');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSelected = () => {
    if (selectedKeyId === null) return;
    if (openCat === 'default') {
      void applyBinding({ keyIndex: selectedKeyId, pageType: 0, param1: 0, param2: 0, param3: 0 });
    } else if (openCat === 'keyboard') {
      void applyBinding({
        keyIndex: selectedKeyId,
        pageType: 2,
        param1: 0,
        param2: selectedHidCode,
        param3: 0,
      });
    } else if (openCat === 'mouse') {
      void applyBinding({
        keyIndex: selectedKeyId,
        pageType: 1,
        param1: 1,
        param2: selectedMouseVal,
        param3: 0,
      });
    } else if (openCat === 'multimedia') {
      void applyBinding({
        keyIndex: selectedKeyId,
        pageType: 3,
        param1: selectedMediaVal & 0xff,
        param2: (selectedMediaVal >> 8) & 0xff,
        param3: 0,
      });
    } else if (openCat === 'macro') {
      void applyBinding({
        keyIndex: selectedKeyId,
        pageType: 6,
        param1: selectedMacroId,
        param2: 0,
        param3: 1,
      });
    } else if (openCat === 'disable') {
      void applyBinding({ keyIndex: selectedKeyId, pageType: 14, param1: 0, param2: 0, param3: 0 });
    }
  };

  const categories: { id: CategoryId; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'default', label: 'Predeterminado', icon: RotateCcw },
    { id: 'keyboard', label: 'Función de teclado', icon: Keyboard },
    { id: 'mouse', label: 'Función de ratón', icon: Mouse },
    { id: 'macro', label: 'Macro', icon: Play },
    { id: 'multimedia', label: 'Multimedia', icon: Music },
    { id: 'disable', label: 'Desactivar', icon: Ban },
  ];

  return (
    <div className="flex h-full min-h-0">
      {/* Left AK820 Studio Key Assignment Drawer */}
      <aside className="w-[300px] bg-[#141414] border-r border-[#242424] flex flex-col shrink-0">
        <div className="p-4 border-b border-[#242424]">
          <div className="text-[10px] font-bold tracking-[0.16em] text-[#8A8A8A] uppercase">
            ASIGNACIÓN DE TECLA · {layer === 'standard' ? 'ESTÁNDAR' : 'CAPA FN'}
          </div>
          <div className="mt-1.5 flex items-center justify-between">
            <span className="text-base font-bold text-white">
              {selectedKeyDef ? `Tecla ${selectedKeyDef.label}` : 'Selecciona una tecla'}
            </span>
            {selectedKeyId !== null && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#2E210D] text-studio-accent border border-studio-accent/40">
                ID #{selectedKeyId}
              </span>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-[#222222]">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const expanded = openCat === cat.id;
            return (
              <div key={cat.id}>
                <button
                  type="button"
                  onClick={() => setOpenCat(cat.id)}
                  className={`w-full px-4 py-3 flex items-center justify-between text-xs font-semibold transition-colors ${
                    expanded
                      ? 'bg-[#291D0B] text-studio-accent'
                      : 'text-[#CCCCCC] hover:bg-[#1A1A1A] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    {cat.label}
                  </span>
                  {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </button>

                {expanded && (
                  <div className="p-4 bg-[#101010] space-y-3">
                    {cat.id === 'default' && (
                      <p className="text-xs text-[#9A9A9A]">
                        Restaura esta tecla a su comportamiento original de fábrica en la capa{' '}
                        {layer === 'standard' ? 'Estándar' : 'Capa Fn'}.
                      </p>
                    )}

                    {cat.id === 'keyboard' && (
                      <div className="space-y-3">
                        <button
                          type="button"
                          onClick={() => setCapturing((c) => !c)}
                          className={`w-full py-2.5 px-3 rounded border text-xs font-semibold transition-all ${
                            capturing
                              ? 'bg-[#2E200B] border-studio-accent text-studio-accent animate-pulse'
                              : 'bg-[#191919] border-[#333] hover:border-studio-accent/60 text-white'
                          }`}
                        >
                          {capturing
                            ? 'Pulsa cualquier tecla ahora...'
                            : `Tecla elegida: ${hidCodeToLabel(selectedHidCode)} (clic para grabar)`}
                        </button>

                        <select
                          value={selectedHidCode}
                          onChange={(e) => setSelectedHidCode(Number(e.target.value))}
                          className="w-full bg-[#191919] border border-[#333] focus:border-studio-accent rounded px-2.5 py-2 text-xs text-white outline-none"
                        >
                          {HID_KEYS.map((k) => (
                            <option key={k.code} value={k.code}>
                              {k.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {cat.id === 'mouse' && (
                      <select
                        value={selectedMouseVal}
                        onChange={(e) => setSelectedMouseVal(Number(e.target.value))}
                        className="w-full bg-[#191919] border border-[#333] focus:border-studio-accent rounded px-2.5 py-2 text-xs text-white outline-none"
                      >
                        {MOUSE_ACTIONS.map((m) => (
                          <option key={m.value} value={m.value}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    )}

                    {cat.id === 'multimedia' && (
                      <select
                        value={selectedMediaVal}
                        onChange={(e) => setSelectedMediaVal(Number(e.target.value))}
                        className="w-full bg-[#191919] border border-[#333] focus:border-studio-accent rounded px-2.5 py-2 text-xs text-white outline-none"
                      >
                        {MULTIMEDIA_ACTIONS.map((m) => (
                          <option key={m.value} value={m.value}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                    )}

                    {cat.id === 'macro' && (
                      <div className="space-y-2">
                        {macros.length === 0 ? (
                          <p className="text-xs text-[#8A8A8A]">
                            No tienes macros guardadas. Ve a la pestaña superior{' '}
                            <span className="text-studio-accent font-semibold">MACROS</span> para
                            grabar una.
                          </p>
                        ) : (
                          <select
                            value={selectedMacroId}
                            onChange={(e) => setSelectedMacroId(Number(e.target.value))}
                            className="w-full bg-[#191919] border border-[#333] focus:border-studio-accent rounded px-2.5 py-2 text-xs text-white outline-none"
                          >
                            {macros.map((m) => (
                              <option key={m.macroId} value={m.macroId}>
                                {m.name} ({m.actions.length} pasos)
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    )}

                    {cat.id === 'disable' && (
                      <p className="text-xs text-[#9A9A9A]">
                        Inhabilita completamente esta tecla para evitar pulsaciones accidentales.
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="p-4 border-t border-[#242424] bg-[#121212]">
          <button
            type="button"
            disabled={!connected || selectedKeyId === null || saving}
            onClick={handleSaveSelected}
            className="w-full py-2.5 rounded bg-studio-accent hover:bg-studio-accentHover text-black text-xs font-bold tracking-[0.12em] uppercase flex items-center justify-center gap-2 transition-all disabled:opacity-40"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'GUARDANDO EN TECLADO...' : 'GUARDAR ASIGNACIÓN'}
          </button>
        </div>
      </aside>

      {/* Main Canvas Area */}
      <div className="flex-1 studio-grid-bg overflow-y-auto p-6 flex flex-col justify-between gap-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold tracking-[0.12em] text-white uppercase">
                HAZ CLIC EN CUALQUIER TECLA PARA PERSONALIZARLA
              </h2>
              <p className="text-xs text-[#8A8A8A] mt-0.5">
                Los cambios se escriben directamente en la memoria interna del AK820 Pro por 2.4 GHz
              </p>
            </div>

            {/* Standard / Capa Fn Switch */}
            <div className="flex items-center bg-[#141414] border border-[#2C2C2C] rounded p-1">
              <button
                type="button"
                onClick={() => setLayer('standard')}
                className={`px-3.5 py-1.5 rounded text-[11px] font-bold tracking-wider uppercase transition-all ${
                  layer === 'standard'
                    ? 'bg-studio-accent text-black'
                    : 'text-[#9A9A9A] hover:text-white'
                }`}
              >
                ESTÁNDAR
              </button>
              <button
                type="button"
                onClick={() => setLayer('fn')}
                className={`px-3.5 py-1.5 rounded text-[11px] font-bold tracking-wider uppercase flex items-center gap-1.5 transition-all ${
                  layer === 'fn'
                    ? 'bg-studio-accent text-black'
                    : 'text-[#9A9A9A] hover:text-white'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                CAPA FN
              </button>
            </div>
          </div>

          <KeyboardVisual
            mode="customize"
            bindings={activeBindings}
            selectedLedIds={selectedKeyId !== null ? new Set([selectedKeyId]) : new Set()}
            onKeyClick={(id) => setSelectedKeyId(id)}
          />
        </div>

        {/* Bottom Gaming Mode Bar (AK820 Studio Style) */}
        <div className="rounded bg-[#161616] border border-[#282828] p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded bg-[#261B0B] border border-studio-accent/40 flex items-center justify-center">
              <Gamepad2 className="w-5 h-5 text-studio-accent" />
            </div>
            <div>
              <div className="text-xs font-bold tracking-[0.12em] text-white uppercase">
                MODO JUEGO
              </div>
              <div className="text-[11px] text-[#8A8A8A]">
                Bloquea teclas de sistema para evitar interrupciones en partida
              </div>
            </div>
          </div>

          <div className="flex items-center gap-5">
            <button
              type="button"
              disabled={!connected}
              onClick={() =>
                onChangeGameMode({
                  ...gameMode,
                  isDisableWinKey: true,
                  nkroSwitch: 1,
                  keyDelay: 2,
                })
              }
              className="px-3 py-1.5 rounded bg-[#261B0A] hover:bg-[#38270E] border border-studio-accent/70 text-studio-accent text-[11px] font-bold tracking-wider uppercase disabled:opacity-40"
              title="Activa Debounce 2ms + Anti-Ghosting NKRO + Bloqueo tecla Win en este perfil"
            >
              1-CLIC GAMING ({gameMode.keyDelay || 5}ms · {gameMode.nkroSwitch === 1 ? 'NKRO ON' : 'NKRO OFF'})
            </button>

            {[
              { key: 'isDisableWinKey' as const, label: 'Tecla Windows' },
              { key: 'isDisableAltTab' as const, label: 'Alt + Tab' },
              { key: 'isDisableAltF4' as const, label: 'Alt + F4' },
            ].map((item) => (
              <div key={item.key} className="flex items-center gap-2.5">
                <span className="text-xs text-[#CCCCCC]">{item.label}</span>
                <SynapseToggle
                  checked={gameMode[item.key]}
                  disabled={!connected}
                  onChange={(v) => onChangeGameMode({ ...gameMode, [item.key]: v })}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
