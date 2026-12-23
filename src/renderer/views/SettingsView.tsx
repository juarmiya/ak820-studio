import React from 'react';
import { Info, Settings as SettingsIcon, ShieldAlert } from 'lucide-react';
import { AppSettings, DeviceInfo } from '../../shared/types';

interface SettingsViewProps {
  device: DeviceInfo;
  settings: AppSettings;
  onSaveSettings: (next: AppSettings) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  device,
  settings,
  onSaveSettings,
}) => {
  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-studio-accent">
          Preferencias de AK820 Studio
        </p>
        <h1 className="text-2xl font-bold text-white mt-0.5">Ajustes de la aplicación</h1>
      </div>

      <div className="rounded-xl bg-studio-card border border-studio-border p-5 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <SettingsIcon className="w-4 h-4 text-studio-accent" />
          Comportamiento general
        </div>

        <label className="flex items-center justify-between p-3 rounded-lg bg-[#141414] border border-studio-border cursor-pointer">
          <div>
            <div className="text-xs font-semibold text-white">Minimizar a la bandeja del sistema</div>
            <div className="text-[11px] text-studio-muted">
              Al cerrar la ventana, sigue abierta junto al reloj de Windows mostrando la batería
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.minimizeToTray}
            onChange={(e) => onSaveSettings({ ...settings, minimizeToTray: e.target.checked })}
            className="accent-[#F59E0B] w-4 h-4"
          />
        </label>

        <label className="flex items-center justify-between p-3 rounded-lg bg-[#141414] border border-studio-border cursor-pointer">
          <div>
            <div className="text-xs font-semibold text-white">Sincronizar hora TFT al conectar</div>
            <div className="text-[11px] text-studio-muted">
              Actualiza automáticamente la fecha y hora de la pantalla TFT al detectar el teclado
            </div>
          </div>
          <input
            type="checkbox"
            checked={settings.autoSyncClock}
            onChange={(e) => onSaveSettings({ ...settings, autoSyncClock: e.target.checked })}
            className="accent-[#F59E0B] w-4 h-4"
          />
        </label>
      </div>

      <div className="rounded-xl bg-studio-card border border-studio-border p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Info className="w-4 h-4 text-studio-accent" />
          Diagnóstico HID del dispositivo
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs font-mono">
          <div className="p-2.5 rounded bg-[#141414] border border-studio-border flex justify-between">
            <span className="text-studio-muted">Estado</span>
            <span className={device.connected ? 'text-studio-accent' : 'text-red-400'}>
              {device.connected ? 'CONECTADO' : 'DESCONECTADO'}
            </span>
          </div>
          <div className="p-2.5 rounded bg-[#141414] border border-studio-border flex justify-between">
            <span className="text-studio-muted">Transporte</span>
            <span className="text-white">{device.connectionType}</span>
          </div>
          <div className="p-2.5 rounded bg-[#141414] border border-studio-border flex justify-between">
            <span className="text-studio-muted">Dongle / USB ID</span>
            <span className="text-white">
              {device.vid ? `0x${device.vid.toString(16).toUpperCase()}:0x${device.pid.toString(16).toUpperCase()}` : '--'}
            </span>
          </div>
          <div className="p-2.5 rounded bg-[#141414] border border-studio-border flex justify-between">
            <span className="text-studio-muted">Teclado Real</span>
            <span className="text-white">
              {device.devicePid ? `0x${device.deviceVid.toString(16).toUpperCase()}:0x${device.devicePid.toString(16).toUpperCase()} (v${device.version})` : '--'}
            </span>
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-studio-card border border-studio-border p-5 space-y-2.5">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <ShieldAlert className="w-4 h-4 text-studio-accent" />
          Acerca de AK820 Studio · Aviso legal
        </div>
        <p className="text-xs text-[#BDBDBD] leading-relaxed">
          <strong className="text-white">AK820 Studio v1.0.0</strong> es una herramienta de código abierto
          (licencia MIT) desarrollada por la comunidad para controlar el teclado mecánico Ajazz AK820 Pro.
        </p>
        <p className="text-[11px] text-studio-muted leading-relaxed">
          Este proyecto no es oficial y no está afiliado, respaldado ni patrocinado por Ajazz ni por ningún
          otro fabricante de periféricos. Todas las marcas comerciales mencionadas pertenecen a sus respectivos
          propietarios. El software se proporciona &laquo;tal cual&raquo;, sin garantía de ningún tipo.
        </p>
      </div>
    </div>
  );
};
