import React from 'react';
import { AppWindow, FolderOpen, Gamepad2, Plus, Trash2 } from 'lucide-react';
import { AppSettings, LinkedGame } from '../../shared/types';
import { SynapseToggle } from '../components/SynapseToggle';

interface LinkedGamesViewProps {
  settings: AppSettings;
  onSaveSettings: (next: AppSettings) => void;
  onToast: (msg: string, ok?: boolean) => void;
}

export const LinkedGamesView: React.FC<LinkedGamesViewProps> = ({
  settings,
  onSaveSettings,
  onToast,
}) => {
  const [showRunning, setShowRunning] = React.useState(false);
  const [runningExes, setRunningExes] = React.useState<string[]>([]);
  const [search, setSearch] = React.useState('');

  const addGame = (name: string, exeName: string, exePath?: string) => {
    if (settings.linkedGames.some((g) => g.exeName.toLowerCase() === exeName.toLowerCase())) {
      onToast(`${exeName} ya está vinculado`, false);
      return;
    }
    const created: LinkedGame = {
      id: `game-${Date.now()}`,
      name,
      exeName,
      exePath,
      profileId: settings.activeProfileId || settings.profiles[0]?.id || '',
      enabled: true,
    };
    onSaveSettings({
      ...settings,
      linkedGames: [...settings.linkedGames, created],
    });
    onToast(`Juego "${name}" vinculado`, true);
  };

  const handlePickExe = async () => {
    const picked = await window.ajazz.pickExecutable();
    if (picked) {
      addGame(picked.name, picked.exeName, picked.exePath);
    }
  };

  const handleOpenRunning = async () => {
    const list = await window.ajazz.listRunningProcesses();
    setRunningExes(list);
    setShowRunning(true);
  };

  const updateGame = (id: string, patch: Partial<LinkedGame>) => {
    onSaveSettings({
      ...settings,
      linkedGames: settings.linkedGames.map((g) => (g.id === id ? { ...g, ...patch } : g)),
    });
  };

  const deleteGame = (id: string) => {
    onSaveSettings({
      ...settings,
      linkedGames: settings.linkedGames.filter((g) => g.id !== id),
    });
  };

  const filteredRunning = runningExes.filter((e) =>
    e.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold tracking-[0.18em] text-studio-accent uppercase">
            SYNAPSE · CAMBIO AUTOMÁTICO DE PERFIL
          </div>
          <h1 className="text-2xl font-bold text-white mt-0.5">Juegos y Aplicaciones Vinculados</h1>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => void handleOpenRunning()}
            className="flex items-center gap-2 px-3.5 py-2 rounded bg-[#181818] hover:bg-[#222] border border-[#303030] hover:border-studio-accent/60 text-xs font-semibold text-white"
          >
            <AppWindow className="w-4 h-4 text-studio-accent" />
            ELEGIR APP ABIERTA
          </button>
          <button
            onClick={() => void handlePickExe()}
            className="flex items-center gap-2 px-4 py-2 rounded bg-studio-accent hover:bg-studio-accentHover text-black text-xs font-bold tracking-wider uppercase"
          >
            <FolderOpen className="w-4 h-4" />
            AÑADIR JUEGO (.EXE)
          </button>
        </div>
      </div>

      {/* Global Auto-Switch Card */}
      <div className="rounded bg-[#161616] border border-[#282828] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <SynapseToggle
            checked={settings.linkedGamesEnabled}
            onChange={(v) => onSaveSettings({ ...settings, linkedGamesEnabled: v })}
          />
          <div>
            <div className="text-xs font-bold text-white uppercase tracking-wider">
              Activar cambio automático de perfil
            </div>
            <div className="text-[11px] text-[#8A8A8A]">
              Al abrir un juego vinculado, tu AK820 Pro cambiará automáticamente de luces y Modo Juego por 2.4 GHz
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="text-[11px] text-[#8A8A8A] uppercase font-bold tracking-wider">
            Al cerrar juego, volver a:
          </span>
          <select
            value={settings.defaultProfileId}
            onChange={(e) => onSaveSettings({ ...settings, defaultProfileId: e.target.value })}
            className="bg-[#111] border border-[#333] focus:border-studio-accent rounded px-3 py-1.5 text-xs text-white outline-none"
          >
            {settings.profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Linked Games List */}
      <div className="space-y-2.5">
        {settings.linkedGames.length === 0 ? (
          <div className="rounded bg-[#141414] border border-dashed border-[#2C2C2C] p-12 text-center space-y-2">
            <Gamepad2 className="w-10 h-10 text-studio-accent/70 mx-auto" />
            <div className="text-sm font-semibold text-white">No tienes juegos vinculados todavía</div>
            <p className="text-xs text-[#8A8A8A] max-w-md mx-auto">
              Pulsa <span className="text-studio-accent font-semibold">AÑADIR JUEGO (.EXE)</span> o{' '}
              <span className="text-white font-semibold">ELEGIR APP ABIERTA</span> para asociar un
              perfil de RGB Studio / iluminación a tus juegos favoritos.
            </p>
          </div>
        ) : (
          settings.linkedGames.map((game) => (
            <div
              key={game.id}
              className="rounded bg-[#161616] border border-[#282828] hover:border-[#3A3A3A] p-4 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded bg-[#1F1609] border border-studio-accent/40 flex items-center justify-center shrink-0">
                  <Gamepad2 className="w-5 h-5 text-studio-accent" />
                </div>
                <div className="min-w-0">
                  <input
                    type="text"
                    value={game.name}
                    onChange={(e) => updateGame(game.id, { name: e.target.value })}
                    className="bg-transparent text-sm font-bold text-white outline-none border-b border-transparent focus:border-studio-accent"
                  />
                  <div className="text-[11px] font-mono text-[#7E7E7E] truncate">
                    {game.exeName} {game.exePath ? `· ${game.exePath}` : ''}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold tracking-wider uppercase text-[#8A8A8A]">
                    PERFIL:
                  </span>
                  <select
                    value={game.profileId}
                    onChange={(e) => updateGame(game.id, { profileId: e.target.value })}
                    className="bg-[#111] border border-[#333] focus:border-studio-accent rounded px-3 py-1.5 text-xs text-white outline-none min-w-[150px]"
                  >
                    {settings.profiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <SynapseToggle
                  checked={game.enabled}
                  onChange={(v) => updateGame(game.id, { enabled: v })}
                />

                <button
                  onClick={() => deleteGame(game.id)}
                  className="p-1.5 text-[#777] hover:text-red-400"
                  title="Eliminar vínculo"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal: Pick from Running Processes */}
      {showRunning && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-6">
          <div className="w-full max-w-lg rounded bg-[#161616] border border-studio-accent/50 shadow-2xl flex flex-col max-h-[75vh]">
            <div className="p-4 border-b border-[#262626] flex items-center justify-between">
              <span className="text-xs font-bold tracking-[0.14em] text-studio-accent uppercase">
                SELECCIONAR PROCESO ACTIVO (.EXE)
              </span>
              <button
                onClick={() => setShowRunning(false)}
                className="text-xs text-[#888] hover:text-white"
              >
                Cerrar
              </button>
            </div>
            <div className="p-3 border-b border-[#242424]">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar juego o app (ej. valorant, cs2, chrome...)"
                className="w-full bg-[#101010] border border-[#333] focus:border-studio-accent rounded px-3 py-2 text-xs text-white outline-none"
              />
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filteredRunning.map((exe) => (
                <button
                  key={exe}
                  onClick={() => {
                    addGame(exe.replace(/\.exe$/i, ''), exe);
                    setShowRunning(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded hover:bg-[#2C200D] flex items-center justify-between text-xs text-white"
                >
                  <span className="font-mono">{exe}</span>
                  <Plus className="w-3.5 h-3.5 text-studio-accent" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
