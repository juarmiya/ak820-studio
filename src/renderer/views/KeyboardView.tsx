import React from 'react';
import { BatteryCharging, Laptop, ShieldAlert, Zap } from 'lucide-react';
import { DeviceInfo, GameModeState } from '../../shared/types';
import { SynapseToggle } from '../components/SynapseToggle';

interface KeyboardViewProps {
  device: DeviceInfo;
  gameMode: GameModeState;
  onChangeGameMode: (next: GameModeState) => void;
}

const SLEEP_OPTIONS = [
  { val: 1, label: '1 min' },
  { val: 3, label: '3 min' },
  { val: 5, label: '5 min' },
  { val: 10, label: '10 min' },
  { val: 30, label: '30 min' },
  { val: 0, label: 'Nunca' },
];

const DEBOUNCE_OPTIONS = [
  { val: 1, label: '1 ms', desc: 'Ultra' },
  { val: 2, label: '2 ms', desc: 'Gaming' },
  { val: 3, label: '3 ms', desc: 'Rápido' },
  { val: 4, label: '4 ms', desc: 'Estable' },
  { val: 5, label: '5 ms', desc: 'Fábrica' },
];

export const KeyboardView: React.FC<KeyboardViewProps> = ({
  device,
  gameMode,
  onChangeGameMode,
}) => {
  const update = (patch: Partial<GameModeState>) => {
    onChangeGameMode({ ...gameMode, ...patch });
  };

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      {/* Battery Hero Bar */}
      <div className="rounded bg-[#161616] border border-[#282828] p-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded bg-[#211709] border border-studio-accent/50 flex items-center justify-center">
            <BatteryCharging className="w-6 h-6 text-studio-accent" />
          </div>
          <div>
            <div className="text-[11px] font-bold tracking-[0.16em] text-studio-accent uppercase">
              ESTADO DE BATERÍA INALÁMBRICA
            </div>
            <div className="text-2xl font-bold text-white mt-0.5">
              {device.connected ? `${device.batteryLevel}%` : '--'}
              <span className="text-xs font-normal text-[#8A8A8A] ml-2">
                {device.connected
                  ? device.chargeStatus === 1
                    ? 'Cargando'
                    : 'En batería (2.4 GHz)'
                  : 'Desconectado'}
              </span>
            </div>
          </div>
        </div>
        <div className="w-64 h-3 bg-[#242424] rounded-sm overflow-hidden border border-[#333]">
          <div
            className="h-full bg-studio-accent transition-all"
            style={{ width: `${device.connected ? device.batteryLevel : 0}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-5">
        {/* Wireless Power Saving */}
        <div className="rounded bg-[#161616] border border-[#282828] p-5 space-y-4">
          <div className="text-xs font-bold tracking-[0.16em] text-studio-accent uppercase">
            AHORRO DE ENERGÍA INALÁMBRICO
          </div>
          <p className="text-xs text-[#8A8A8A]">
            Entrar en modo de suspensión tras un periodo de inactividad en 2.4 GHz:
          </p>
          <div className="grid grid-cols-3 gap-2">
            {SLEEP_OPTIONS.map((opt) => (
              <button
                key={opt.val}
                disabled={!device.connected}
                onClick={() => update({ sleepTime: opt.val })}
                className={`py-2.5 rounded text-xs font-bold border transition-all disabled:opacity-40 ${
                  gameMode.sleepTime === opt.val
                    ? 'bg-[#261B0B] border-studio-accent text-studio-accent'
                    : 'bg-[#121212] border-[#2C2C2C] text-[#9A9A9A] hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* OS Mode & NKRO */}
        <div className="rounded bg-[#161616] border border-[#282828] p-5 space-y-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold tracking-[0.16em] text-studio-accent uppercase">
              <Laptop className="w-4 h-4" />
              MODO DE SISTEMA OPERATIVO
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { val: 0, label: 'Windows' },
                { val: 1, label: 'macOS' },
              ].map((os) => (
                <button
                  key={os.val}
                  disabled={!device.connected}
                  onClick={() => update({ systemMode: os.val })}
                  className={`py-2.5 rounded text-xs font-bold border transition-all disabled:opacity-40 ${
                    gameMode.systemMode === os.val
                      ? 'bg-[#261B0B] border-studio-accent text-studio-accent'
                      : 'bg-[#121212] border-[#2C2C2C] text-[#9A9A9A] hover:text-white'
                  }`}
                >
                  {os.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-[#262626]">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              <ShieldAlert className="w-4 h-4 text-studio-accent" />
              Anti-Ghosting completo (N-Key Rollover)
            </div>
            <SynapseToggle
              checked={gameMode.nkroSwitch === 1}
              disabled={!device.connected}
              onChange={(v) => update({ nkroSwitch: v ? 1 : 0 })}
            />
          </div>
        </div>
      </div>

      {/* Low-Latency Debounce (keyDelay) Card */}
      <div className="rounded bg-[#161616] border border-[#282828] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold tracking-[0.16em] text-studio-accent uppercase">
              <Zap className="w-4 h-4" />
              TIEMPO DE RESPUESTA DE TECLA (DEBOUNCE / INPUT LAG)
            </div>
            <p className="text-xs text-[#8A8A8A] mt-1">
              Se guarda por perfil: pon <strong>2 ms</strong> en tu perfil de juego (y vincúlalo en{' '}
              <strong>Juegos Vinculados</strong>) y deja <strong>5 ms</strong> en tu perfil normal.
            </p>
          </div>
          <button
            disabled={!device.connected}
            onClick={() =>
              update({
                keyDelay: 2,
                nkroSwitch: 1,
                isDisableWinKey: true,
              })
            }
            className="px-3.5 py-2 rounded bg-studio-accent hover:bg-studio-accentHover text-black text-[11px] font-bold tracking-wider uppercase disabled:opacity-40"
          >
            ACTIVAR MODO GAMING (2ms + NKRO)
          </button>
        </div>

        <div className="grid grid-cols-5 gap-2.5">
          {DEBOUNCE_OPTIONS.map((opt) => (
            <button
              key={opt.val}
              disabled={!device.connected}
              onClick={() => update({ keyDelay: opt.val })}
              className={`py-2.5 px-2 rounded border transition-all disabled:opacity-40 ${
                gameMode.keyDelay === opt.val
                  ? 'bg-[#261B0B] border-studio-accent text-studio-accent'
                  : 'bg-[#121212] border-[#2C2C2C] text-[#9A9A9A] hover:text-white'
              }`}
            >
              <div className="text-xs font-bold">{opt.label}</div>
              <div className="text-[10px] opacity-80">{opt.desc}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
