import React from 'react';
import { ExternalLink, Info, Plus, Trash2 } from 'lucide-react';
import {
  AppSettings,
  CustomLedKey,
  LedEffectState,
  LightingPreset,
} from '../../shared/types';
import { LIGHTING_MODES, STUDIO_SWATCHES } from '../../shared/lightingModes';
import { KeyboardVisual } from '../components/KeyboardVisual';
import { SynapseToggle } from '../components/SynapseToggle';

interface LightingViewProps {
  connected: boolean;
  effect: LedEffectState;
  customLeds: Map<number, CustomLedKey>;
  settings: AppSettings;
  onChangeEffect: (next: LedEffectState) => void;
  onSaveSettings: (next: AppSettings) => void;
  onOpenChromaStudio: () => void;
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  return {
    r: parseInt(clean.slice(0, 2), 16) || 0,
    g: parseInt(clean.slice(2, 4), 16) || 0,
    b: parseInt(clean.slice(4, 6), 16) || 0,
  };
}

export const LightingView: React.FC<LightingViewProps> = ({
  connected,
  effect,
  customLeds,
  settings,
  onChangeEffect,
  onSaveSettings,
  onOpenChromaStudio,
}) => {
  const [presetName, setPresetName] = React.useState('');
  const currentDef = LIGHTING_MODES.find((m) => m.id === effect.mode) ?? LIGHTING_MODES[0];

  const update = (patch: Partial<LedEffectState>) => {
    onChangeEffect({ ...effect, ...patch });
  };

  const handleSavePreset = () => {
    const trimmed = presetName.trim();
    if (!trimmed) return;
    const nextPreset: LightingPreset = {
      id: `preset-${Date.now()}`,
      name: trimmed,
      effect: { ...effect },
    };
    onSaveSettings({ ...settings, presets: [...settings.presets, nextPreset] });
    setPresetName('');
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <KeyboardVisual mode="preview" effect={effect} customLeds={customLeds} />

      {/* Exact AK820 Studio Two-Column Lighting Panel */}
      <div className="grid grid-cols-12 gap-5">
        {/* Left Column: BRILLO + EFECTOS RÁPIDOS / AVANZADOS */}
        <div className="col-span-6 space-y-5">
          {/* BRILLO */}
          <div className="rounded bg-[#161616] border border-[#282828] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold tracking-[0.16em] text-studio-accent uppercase">
                BRILLO
              </span>
              <SynapseToggle
                checked={effect.brightness > 0}
                disabled={!connected}
                onChange={(on) => update({ brightness: on ? 5 : 0 })}
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-xs text-[#AAA]">
                <span>Intensidad LED</span>
                <span className="font-mono text-white font-bold">
                  {effect.brightness === 0 ? '0%' : `${Math.round((effect.brightness / 6) * 100)}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={6}
                step={1}
                disabled={!connected}
                value={Math.min(6, effect.brightness)}
                onChange={(e) => update({ brightness: Number(e.target.value) })}
                className="w-full studio-slider"
              />
            </div>
          </div>

          {/* EFECTOS */}
          <div className="rounded bg-[#161616] border border-[#282828] p-5 space-y-4">
            <span className="text-xs font-bold tracking-[0.16em] text-studio-accent uppercase block">
              EFECTOS
            </span>

            {/* Quick Effects */}
            <div className="p-4 rounded bg-[#121212] border border-studio-accent/50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  Efectos rápidos
                </span>
                <span className="w-2.5 h-2.5 rounded-full bg-studio-accent" />
              </div>

              <select
                disabled={!connected}
                value={effect.mode}
                onChange={(e) => {
                  const nextMode = Number(e.target.value);
                  update({
                    mode: nextMode,
                    brightness: effect.brightness === 0 ? 6 : Math.min(6, effect.brightness),
                    speed: Math.max(1, Math.min(6, effect.speed || 3)),
                  });
                }}
                className="w-full bg-[#1C1C1C] border border-[#343434] focus:border-studio-accent rounded px-3 py-2 text-xs text-white outline-none"
              >
                {LIGHTING_MODES.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.synapseName} — {m.description}
                  </option>
                ))}
              </select>

              {currentDef.isReactive && (
                <div className="flex items-start gap-2 p-2.5 rounded bg-[#24190A] border border-studio-accent/40 text-[11px] text-[#FDE68A]">
                  <Info className="w-4 h-4 text-studio-accent shrink-0 mt-0.5" />
                  <span>
                    <strong>Efecto reactivo:</strong> el teclado permanece apagado en reposo y se
                    ilumina automáticamente cada vez que pulsas una tecla.
                  </span>
                </div>
              )}
            </div>

            {/* Advanced Effects -> RGB Studio */}
            <div className="p-4 rounded bg-[#121212] border border-[#282828] flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-white uppercase tracking-wider">
                  Efectos avanzados
                </div>
                <div className="text-[11px] text-[#8A8A8A] mt-0.5">
                  Personaliza capas y colores tecla por tecla en RGB Studio
                </div>
              </div>
              <button
                onClick={onOpenChromaStudio}
                className="px-3.5 py-2 rounded bg-[#1C1C1C] hover:bg-[#252525] border border-studio-accent/60 text-studio-accent text-[11px] font-bold tracking-wider uppercase flex items-center gap-1.5 shrink-0"
              >
                RGB STUDIO
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: PROPIEDADES DEL EFECTO + COLOR + PRESETS */}
        <div className="col-span-6 space-y-5">
          <div className="rounded bg-[#161616] border border-[#282828] p-5 space-y-5">
            <span className="text-xs font-bold tracking-[0.16em] text-studio-accent uppercase block">
              CONFIGURACIÓN · {currentDef.synapseName}
            </span>

            {currentDef.supportsColor && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">Color</span>
                  {currentDef.supportsRainbow && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#9A9A9A]">Color aleatorio / RGB</span>
                      <SynapseToggle
                        checked={effect.colorMode === 1}
                        disabled={!connected}
                        onChange={(v) => update({ colorMode: v ? 1 : 0 })}
                      />
                    </div>
                  )}
                </div>

                {effect.colorMode === 0 && (
                  <>
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        disabled={!connected}
                        value={rgbToHex(effect.red, effect.green, effect.blue)}
                        onChange={(e) => {
                          const { r, g, b } = hexToRgb(e.target.value);
                          update({ red: r, green: g, blue: b, colorMode: 0 });
                        }}
                        className="w-12 h-9 rounded bg-transparent border border-[#333] cursor-pointer"
                      />
                      <span className="font-mono text-xs bg-[#111] border border-[#303030] px-3 py-1.5 rounded text-white">
                        {rgbToHex(effect.red, effect.green, effect.blue)}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {STUDIO_SWATCHES.map((s) => (
                        <button
                          key={s.hex}
                          disabled={!connected}
                          title={s.name}
                          onClick={() => update({ red: s.r, green: s.g, blue: s.b, colorMode: 0 })}
                          style={{ backgroundColor: s.hex }}
                          className="w-6 h-6 rounded-sm border border-white/20 hover:scale-110 transition-transform"
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {currentDef.supportsSpeed && (
              <div className="space-y-2 pt-2 border-t border-[#262626]">
                <div className="flex justify-between text-xs">
                  <span className="text-[#CCCCCC]">Velocidad de animación</span>
                  <span className="font-mono text-studio-accent font-bold">
                    Nivel {Math.min(6, Math.max(1, effect.speed))} / 6
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={6}
                  step={1}
                  disabled={!connected}
                  value={Math.min(6, Math.max(1, effect.speed))}
                  onChange={(e) => update({ speed: Number(e.target.value) })}
                  className="w-full studio-slider"
                />
              </div>
            )}

            {currentDef.supportsDirection && (
              <div className="space-y-2 pt-2 border-t border-[#262626]">
                <span className="text-xs text-[#CCCCCC] block">Dirección</span>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { v: 0, label: 'Izquierda → Derecha' },
                    { v: 1, label: 'Derecha → Izquierda' },
                  ].map((d) => (
                    <button
                      key={d.v}
                      disabled={!connected}
                      onClick={() => update({ direction: d.v })}
                      className={`py-2 rounded text-xs font-semibold border transition-all ${
                        effect.direction === d.v
                          ? 'bg-[#261B0B] border-studio-accent text-studio-accent'
                          : 'bg-[#121212] border-[#2C2C2C] text-[#9A9A9A] hover:text-white'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Presets */}
          <div className="rounded bg-[#161616] border border-[#282828] p-5 space-y-3">
            <span className="text-xs font-bold tracking-[0.16em] text-[#9A9A9A] uppercase block">
              PRESETS GUARDADOS
            </span>
            <div className="flex gap-2">
              <input
                type="text"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder="Nombre del preset..."
                className="flex-1 bg-[#111] border border-[#303030] focus:border-studio-accent rounded px-3 py-1.5 text-xs text-white outline-none"
              />
              <button
                onClick={handleSavePreset}
                className="px-3.5 py-1.5 rounded bg-studio-accent hover:bg-studio-accentHover text-black text-xs font-bold flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> GUARDAR
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {settings.presets.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#121212] border border-[#2D2D2D] text-xs"
                >
                  <button
                    disabled={!connected}
                    onClick={() => onChangeEffect(p.effect)}
                    className="text-white hover:text-studio-accent"
                  >
                    {p.name}
                  </button>
                  <button
                    onClick={() =>
                      onSaveSettings({
                        ...settings,
                        presets: settings.presets.filter((x) => x.id !== p.id),
                      })
                    }
                    className="text-[#777] hover:text-red-400"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
