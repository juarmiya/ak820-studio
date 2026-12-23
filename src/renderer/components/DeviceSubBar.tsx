import React from 'react';
import { Copy, Download, MoreHorizontal, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { AppSettings } from '../../shared/types';

export type DeviceSubTab = 'customize' | 'lighting' | 'tft' | 'power';

interface DeviceSubBarProps {
  activeSubTab: DeviceSubTab;
  onSelectSubTab: (t: DeviceSubTab) => void;
  settings: AppSettings;
  onSelectProfile: (profileId: string) => void;
  onCreateProfile: (name: string) => void;
  onDuplicateProfile: () => void;
  onRenameProfile: (newName: string) => void;
  onDeleteProfile: () => void;
  onExportProfile: () => void;
  onImportProfile: () => void;
}

const SUB_TABS: { id: DeviceSubTab; label: string }[] = [
  { id: 'customize', label: 'PERSONALIZAR' },
  { id: 'lighting', label: 'ILUMINACIÓN' },
  { id: 'tft', label: 'PANTALLA TFT' },
  { id: 'power', label: 'ENERGÍA' },
];

export const DeviceSubBar: React.FC<DeviceSubBarProps> = ({
  activeSubTab,
  onSelectSubTab,
  settings,
  onSelectProfile,
  onCreateProfile,
  onDuplicateProfile,
  onRenameProfile,
  onDeleteProfile,
  onExportProfile,
  onImportProfile,
}) => {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [modalMode, setModalMode] = React.useState<'create' | 'rename' | null>(null);
  const [nameInput, setNameInput] = React.useState('');

  const activeProfile = settings.profiles.find((p) => p.id === settings.activeProfileId);

  const openCreate = () => {
    setMenuOpen(false);
    setNameInput(`Perfil ${settings.profiles.length + 1}`);
    setModalMode('create');
  };

  const openRename = () => {
    setMenuOpen(false);
    setNameInput(activeProfile?.name || '');
    setModalMode('rename');
  };

  const submitModal = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    if (modalMode === 'create') onCreateProfile(trimmed);
    else if (modalMode === 'rename') onRenameProfile(trimmed);
    setModalMode(null);
  };

  return (
    <>
      <div className="h-11 bg-[#111111] border-b border-[#242424] flex items-center justify-between px-6 shrink-0 relative">
        <div className="flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-studio-accent shadow-[0_0_6px_#F59E0B]" />
          <span className="text-xs font-bold tracking-[0.14em] text-white uppercase">
            AJAZZ AK820 PRO
          </span>
        </div>

        <div className="flex items-center h-full gap-1">
          {SUB_TABS.map((t) => {
            const active = activeSubTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => onSelectSubTab(t.id)}
                className={`h-full px-4 text-[11px] font-bold tracking-[0.14em] transition-colors relative flex items-center ${
                  active ? 'text-studio-accent' : 'text-[#8C8C8C] hover:text-white'
                }`}
              >
                {t.label}
                {active && <span className="absolute left-3 right-3 bottom-0 h-[2px] bg-studio-accent" />}
              </button>
            );
          })}
        </div>

        {/* AK820 Studio Profile Selector + Context Menu */}
        <div className="flex items-center gap-2 relative">
          <span className="text-[10px] font-bold tracking-[0.14em] text-[#7E7E7E] uppercase">
            PERFIL
          </span>
          <select
            value={settings.activeProfileId}
            onChange={(e) => onSelectProfile(e.target.value)}
            className="bg-[#1A1A1A] border border-[#333333] focus:border-studio-accent rounded px-2.5 py-1 text-xs text-white outline-none min-w-[150px]"
          >
            {settings.profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <button
            onClick={openCreate}
            title="Crear nuevo perfil"
            className="w-7 h-7 rounded bg-[#1A1A1A] hover:bg-[#252525] border border-[#333333] hover:border-studio-accent/60 flex items-center justify-center text-[#AAA] hover:text-studio-accent"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setMenuOpen((o) => !o)}
            title="Opciones de perfil"
            className="w-7 h-7 rounded bg-[#1A1A1A] hover:bg-[#252525] border border-[#333333] hover:border-studio-accent/60 flex items-center justify-center text-[#AAA] hover:text-white"
          >
            <MoreHorizontal className="w-3.5 h-3.5" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-9 w-48 rounded bg-[#181818] border border-[#333] shadow-2xl py-1 z-40 text-xs">
              <button
                onClick={openCreate}
                className="w-full px-3 py-2 text-left hover:bg-[#242424] flex items-center gap-2 text-white"
              >
                <Plus className="w-3.5 h-3.5 text-studio-accent" /> Añadir perfil
              </button>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  onDuplicateProfile();
                }}
                className="w-full px-3 py-2 text-left hover:bg-[#242424] flex items-center gap-2 text-white"
              >
                <Copy className="w-3.5 h-3.5 text-[#AAA]" /> Duplicar perfil
              </button>
              <button
                onClick={openRename}
                className="w-full px-3 py-2 text-left hover:bg-[#242424] flex items-center gap-2 text-white"
              >
                <Pencil className="w-3.5 h-3.5 text-[#AAA]" /> Renombrar
              </button>
              <div className="my-1 border-t border-[#2A2A2A]" />
              <button
                onClick={() => {
                  setMenuOpen(false);
                  onExportProfile();
                }}
                className="w-full px-3 py-2 text-left hover:bg-[#242424] flex items-center gap-2 text-white"
              >
                <Download className="w-3.5 h-3.5 text-[#AAA]" /> Exportar (.json)
              </button>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  onImportProfile();
                }}
                className="w-full px-3 py-2 text-left hover:bg-[#242424] flex items-center gap-2 text-white"
              >
                <Upload className="w-3.5 h-3.5 text-[#AAA]" /> Importar (.json)
              </button>
              {settings.profiles.length > 1 && (
                <>
                  <div className="my-1 border-t border-[#2A2A2A]" />
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onDeleteProfile();
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-[#2A1616] flex items-center gap-2 text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Eliminar perfil
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Create / Rename Profile Modal */}
      {modalMode && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-50">
          <form
            onSubmit={submitModal}
            className="w-80 rounded bg-[#161616] border border-studio-accent/50 p-5 space-y-4 shadow-2xl"
          >
            <div className="text-xs font-bold tracking-[0.14em] text-studio-accent uppercase">
              {modalMode === 'create' ? 'CREAR NUEVO PERFIL' : 'RENOMBRAR PERFIL'}
            </div>
            <input
              autoFocus
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Ej: Valorant, CS2, Nocturno..."
              className="w-full bg-[#101010] border border-[#333] focus:border-studio-accent rounded px-3 py-2 text-xs text-white outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="px-3 py-1.5 rounded bg-[#222] text-xs text-[#AAA] hover:text-white"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded bg-studio-accent hover:bg-studio-accentHover text-black text-xs font-bold uppercase"
              >
                Guardar
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
};
