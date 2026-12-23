import React from 'react';
import {
  BatteryCharging,
  BatteryFull,
  BatteryLow,
  BatteryMedium,
  Minus,
  Radio,
  RefreshCw,
  Settings,
  Square,
  Usb,
  WifiOff,
  X,
} from 'lucide-react';
import { DeviceInfo } from '../../shared/types';

export type TopSection = 'dashboard' | 'device' | 'chroma' | 'macros' | 'games' | 'settings';

interface SynapseTopBarProps {
  activeSection: TopSection;
  onSelectSection: (s: TopSection) => void;
  device: DeviceInfo;
  reconnecting: boolean;
  onReconnect: () => void;
}

const TOP_TABS: { id: TopSection; label: string }[] = [
  { id: 'dashboard', label: 'PANEL' },
  { id: 'device', label: 'TECLADO' },
  { id: 'chroma', label: 'RGB STUDIO' },
  { id: 'macros', label: 'MACROS' },
  { id: 'games', label: 'JUEGOS VINCULADOS' },
];

export const SynapseTopBar: React.FC<SynapseTopBarProps> = ({
  activeSection,
  onSelectSection,
  device,
  reconnecting,
  onReconnect,
}) => {
  const renderBatteryIcon = () => {
    if (device.chargeStatus === 1) return <BatteryCharging className="w-3.5 h-3.5 text-studio-accent" />;
    if (device.batteryLevel >= 70) return <BatteryFull className="w-3.5 h-3.5 text-studio-accent" />;
    if (device.batteryLevel >= 30) return <BatteryMedium className="w-3.5 h-3.5 text-yellow-400" />;
    return <BatteryLow className="w-3.5 h-3.5 text-red-500" />;
  };

  return (
    <header className="h-12 bg-[#000000] border-b border-[#222222] flex items-center justify-between px-4 titlebar-drag shrink-0">
      {/* Left: AK820 Studio Brand + Main Navigation */}
      <div className="flex items-center h-full gap-7">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md border border-studio-accent/70 bg-[#1B1307] flex items-center justify-center shadow-[0_0_12px_rgba(245,158,11,0.35)]">
            <svg viewBox="0 0 24 24" className="w-4 h-4 text-studio-accent" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="4" />
              <path d="M8.5 15.5L12 7.5l3.5 8" />
              <line x1="9.8" y1="13" x2="14.2" y2="13" />
              <line x1="8.5" y1="18.2" x2="15.5" y2="18.2" strokeWidth="1.8" />
            </svg>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[13px] font-bold tracking-[0.2em] text-studio-accent">AK820</span>
            <span className="text-[11px] font-semibold tracking-[0.18em] text-[#B8B8B8]">STUDIO</span>
          </div>
        </div>

        <nav className="flex items-center h-full gap-1 titlebar-no-drag">
          {TOP_TABS.map((t) => {
            const active = activeSection === t.id;
            return (
              <button
                key={t.id}
                onClick={() => onSelectSection(t.id)}
                className={`h-full px-4 text-[12px] font-semibold tracking-[0.12em] transition-colors relative flex items-center ${
                  active ? 'text-white' : 'text-[#8C8C8C] hover:text-[#DFDFDF]'
                }`}
              >
                {t.label}
                {active && (
                  <span className="absolute left-2 right-2 bottom-0 h-[2px] bg-studio-accent shadow-[0_0_8px_#F59E0B]" />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Right: Connection Status + Settings + Window Controls */}
      <div className="flex items-center gap-2 titlebar-no-drag">
        <div
          className={`flex items-center gap-2 px-2.5 py-1 rounded border text-[11px] ${
            device.connected
              ? 'bg-[#1A1308] border-studio-accent/40 text-white'
              : device.sleeping
                ? 'bg-[#1D180D] border-yellow-500/40 text-yellow-200'
                : 'bg-[#1B1111] border-red-500/40 text-red-300'
          }`}
        >
          {device.connected ? (
            device.connectionType === '2.4G' ? (
              <Radio className="w-3.5 h-3.5 text-studio-accent" />
            ) : (
              <Usb className="w-3.5 h-3.5 text-studio-accent" />
            )
          ) : device.sleeping ? (
            <Radio className="w-3.5 h-3.5 text-yellow-400" />
          ) : (
            <WifiOff className="w-3.5 h-3.5 text-red-400" />
          )}
          <span className="font-semibold">
            {device.connected
              ? device.connectionType === '2.4G'
                ? '2.4 GHz'
                : 'USB'
              : device.sleeping
                ? 'Reposo (pulsa tecla)'
                : 'Desconectado'}
          </span>
          {device.connected && (
            <>
              <span className="text-[#555]">|</span>
              {renderBatteryIcon()}
              <span className="font-mono font-semibold">{device.batteryLevel}%</span>
            </>
          )}
        </div>

        <button
          onClick={onReconnect}
          disabled={reconnecting}
          title="Reconectar AK820 Pro"
          className="w-8 h-8 flex items-center justify-center rounded hover:bg-[#1C1C1C] text-[#9A9A9A] hover:text-studio-accent transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${reconnecting ? 'animate-spin text-studio-accent' : ''}`} />
        </button>

        <button
          onClick={() => onSelectSection('settings')}
          title="Ajustes de AK820 Studio"
          className={`w-8 h-8 flex items-center justify-center rounded transition-colors ${
            activeSection === 'settings'
              ? 'bg-[#261B0B] text-studio-accent'
              : 'hover:bg-[#1C1C1C] text-[#9A9A9A] hover:text-white'
          }`}
        >
          <Settings className="w-4 h-4" />
        </button>

        <div className="w-px h-4 bg-[#262626] mx-1" />

        <button
          onClick={() => window.ajazz.windowMinimize()}
          className="w-8 h-8 flex items-center justify-center hover:bg-[#1E1E1E] text-[#9A9A9A] hover:text-white"
          title="Minimizar"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => window.ajazz.windowMaximize()}
          className="w-8 h-8 flex items-center justify-center hover:bg-[#1E1E1E] text-[#9A9A9A] hover:text-white"
          title="Maximizar"
        >
          <Square className="w-3 h-3" />
        </button>
        <button
          onClick={() => window.ajazz.windowClose()}
          className="w-8 h-8 flex items-center justify-center hover:bg-red-600 text-[#9A9A9A] hover:text-white"
          title="Cerrar"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
