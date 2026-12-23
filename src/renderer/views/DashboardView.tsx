import React from 'react';
import {
  BatteryCharging,
  Clock,
  Keyboard,
  Monitor,
  Palette,
  Play,
  Radio,
  Sparkles,
  Usb,
} from 'lucide-react';
import {
  AppSettings,
  CustomLedKey,
  DeviceInfo,
  LedEffectState,
  LightingPreset,
} from '../../shared/types';
import { LIGHTING_MODES } from '../../shared/lightingModes';
import { KeyboardVisual } from '../components/KeyboardVisual';
import { TopSection } from '../components/SynapseTopBar';
import { DeviceSubTab } from '../components/DeviceSubBar';

interface DashboardViewProps {
  device: DeviceInfo;
  effect: LedEffectState | null;
  customLeds: Map<number, CustomLedKey>;
  settings: AppSettings;
  onOpenDevice: (subTab: DeviceSubTab) => void;
  onNavigateTop: (section: TopSection) => void;
  onApplyPreset: (preset: LightingPreset) => void;
  onSyncClock: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  device,
  effect,
  customLeds,
  settings,
  onOpenDevice,
  onNavigateTop,
  onApplyPreset,
  onSyncClock,
}) => {
  const activeModeName =
    LIGHTING_MODES.find((m) => m.id === effect?.mode)?.synapseName ?? `Modo ${effect?.mode ?? '--'}`;

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-8">
      {/* Devices Section (AK820 Studio Dashboard style) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[11px] font-bold tracking-[0.18em] text-[#8E8E8E] uppercase">
            DISPOSITIVOS
          </h2>
          <button
            onClick={onSyncClock}
            disabled={!device.connected}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#181818] hover:bg-[#222] border border-[#2E2E2E] hover:border-studio-accent/60 text-[11px] font-semibold text-white transition-all disabled:opacity-40"
          >
            <Clock className="w-3.5 h-3.5 text-studio-accent" />
            SINCRONIZAR HORA TFT
          </button>
        </div>

        <div
          onClick={() => onOpenDevice('customize')}
          className="group cursor-pointer rounded bg-[#161616] hover:bg-[#1B1B1B] border border-[#2A2A2A] hover:border-studio-accent/70 p-6 transition-all space-y-5"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded bg-[#1F1609] border border-studio-accent/50 flex items-center justify-center">
                <Keyboard className="w-5 h-5 text-studio-accent" />
              </div>
              <div>
                <div className="text-base font-bold text-white group-hover:text-studio-accent transition-colors">
                  AJAZZ AK820 PRO
                </div>
                <div className="flex items-center gap-2 text-xs text-[#8A8A8A]">
                  {device.connectionType === '2.4G' ? (
                    <Radio className="w-3.5 h-3.5 text-studio-accent" />
                  ) : (
                    <Usb className="w-3.5 h-3.5 text-studio-accent" />
                  )}
                  <span>
                    {device.connected
                      ? `${device.connectionType === '2.4G' ? 'Dongle 2.4 GHz' : 'USB Directo'} · FW v${device.version}`
                      : device.sleeping
                        ? 'En reposo 2.4 GHz (pulsa una tecla)'
                        : 'Desconectado'}
                  </span>
                  <span>·</span>
                  <span>Efecto: {activeModeName}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {device.connected && (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded bg-[#111] border border-[#2A2A2A]">
                  <BatteryCharging className="w-4 h-4 text-studio-accent" />
                  <span className="font-mono text-xs font-bold text-white">
                    {device.batteryLevel}%
                  </span>
                </div>
              )}
              <span className="px-4 py-2 rounded bg-studio-accent text-black text-[11px] font-bold tracking-[0.12em] uppercase">
                CONFIGURAR
              </span>
            </div>
          </div>

          <KeyboardVisual mode="preview" effect={effect} customLeds={customLeds} />
        </div>
      </section>

      {/* Modules Grid (AK820 Studio Style) */}
      <section className="space-y-3">
        <h2 className="text-[11px] font-bold tracking-[0.18em] text-[#8E8E8E] uppercase">
          MÓDULOS
        </h2>
        <div className="grid grid-cols-4 gap-4">
          {[
            {
              title: 'RGB STUDIO',
              desc: 'Capas de iluminación y pintado tecla por tecla',
              icon: Palette,
              onClick: () => onNavigateTop('chroma'),
            },
            {
              title: 'PANTALLA TFT',
              desc: 'Subir GIFs 128×128, reloj y monitor CPU/GPU',
              icon: Monitor,
              onClick: () => onOpenDevice('tft'),
            },
            {
              title: 'MACROS',
              desc: 'Graba y asigna secuencias a cualquier tecla',
              icon: Play,
              onClick: () => onNavigateTop('macros'),
            },
            {
              title: 'EFECTOS RÁPIDOS',
              desc: '19 efectos RGB integrados y presets propios',
              icon: Sparkles,
              onClick: () => onOpenDevice('lighting'),
            },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.title}
                onClick={m.onClick}
                className="text-left p-5 rounded bg-[#161616] hover:bg-[#1C1C1C] border border-[#2A2A2A] hover:border-studio-accent/60 transition-all group space-y-3"
              >
                <div className="w-9 h-9 rounded bg-[#211709] border border-studio-accent/40 flex items-center justify-center">
                  <Icon className="w-4 h-4 text-studio-accent" />
                </div>
                <div>
                  <div className="text-xs font-bold tracking-[0.12em] text-white group-hover:text-studio-accent">
                    {m.title}
                  </div>
                  <p className="text-[11px] text-[#8A8A8A] mt-1">{m.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quick Presets */}
      <section className="space-y-3">
        <h2 className="text-[11px] font-bold tracking-[0.18em] text-[#8E8E8E] uppercase">
          PERFILES RÁPIDOS DE ILUMINACIÓN
        </h2>
        <div className="grid grid-cols-3 gap-4">
          {settings.presets.map((preset) => {
            const bg =
              preset.effect.colorMode === 1 || preset.effect.mode === 8
                ? 'linear-gradient(135deg, #F59E0B, #00FFD9, #9D00FF)'
                : `rgb(${preset.effect.red}, ${preset.effect.green}, ${preset.effect.blue})`;
            return (
              <button
                key={preset.id}
                disabled={!device.connected}
                onClick={() => onApplyPreset(preset)}
                className="flex items-center gap-3 p-4 rounded bg-[#161616] hover:bg-[#1C1C1C] border border-[#2A2A2A] hover:border-studio-accent/60 transition-all text-left disabled:opacity-40"
              >
                <span
                  className="w-4 h-4 rounded-full border border-white/25 shrink-0"
                  style={{ background: bg }}
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">{preset.name}</div>
                  <div className="text-[11px] text-[#8A8A8A]">
                    {LIGHTING_MODES.find((x) => x.id === preset.effect.mode)?.synapseName}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
