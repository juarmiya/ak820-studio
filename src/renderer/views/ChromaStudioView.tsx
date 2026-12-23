import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  CircleDot,
  Copy,
  Download,
  Eraser,
  Eye,
  EyeOff,
  Flame,
  Gamepad2,
  Layers,
  MoreHorizontal,
  MousePointer2,
  PaintBucket,
  Paintbrush,
  Pause,
  Pencil,
  Play,
  Plus,
  Radio,
  RefreshCw,
  RotateCw,
  Save,
  Sparkles,
  Square,
  Trash2,
  Upload,
  Waves,
  Wind,
  Zap,
} from 'lucide-react';
import { AppSettings, ChromaLayer, ChromaLayerType, CustomLedKey } from '../../shared/types';
import { ALL_LED_IDS, ARROW_LED_IDS, FROW_LED_IDS, WASD_LED_IDS } from '../../shared/ak820Layout';
import {
  BORDER_LED_IDS,
  chromaMapToArray,
  evaluateChromaFrame,
  STUDIO_GRADIENT_PRESETS,
} from '../../shared/chromaComposer';
import { STUDIO_SWATCHES } from '../../shared/lightingModes';
import { KeyboardVisual } from '../components/KeyboardVisual';
import { AngleWheel } from '../components/AngleWheel';
import { GradientEditor } from '../components/GradientEditor';
import { SynapseToggle } from '../components/SynapseToggle';

interface ChromaStudioViewProps {
  connected: boolean;
  settings: AppSettings;
  layers: ChromaLayer[];
  customLeds: Map<number, CustomLedKey>;
  streaming: boolean;
  onSelectProfile: (profileId: string) => void;
  onCreateProfile: (name: string) => void;
  onDuplicateProfile: () => void;
  onRenameProfile: (newName: string) => void;
  onDeleteProfile: () => void;
  onExportProfile: () => void;
  onImportProfile: () => void;
  onOpenLinkedGames: () => void;
  onToggleStream: () => Promise<void>;
  onChangeLayers: (next: ChromaLayer[]) => void;
  onReloadFromKeyboard: () => Promise<void>;
  onApplyToKeyboard: (leds: CustomLedKey[]) => Promise<void>;
}

const CHROMA_EFFECT_CATALOG: {
  type: ChromaLayerType;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { type: 'static', label: 'Estático', icon: Square },
  { type: 'breathing', label: 'Respiración', icon: Wind },
  { type: 'wave', label: 'Onda', icon: Waves },
  { type: 'wheel', label: 'Rueda', icon: RotateCw },
  { type: 'spectrum', label: 'Ciclo espectro', icon: CircleDot },
  { type: 'starlight', label: 'Luz estelar', icon: Sparkles },
  { type: 'fire', label: 'Fuego', icon: Flame },
  { type: 'reactive', label: 'Reactivo', icon: Zap },
  { type: 'ripple', label: 'Onda expansiva', icon: Radio },
];

function getEffectMeta(type: ChromaLayerType) {
  return (
    CHROMA_EFFECT_CATALOG.find((e) => e.type === type) ?? {
      type: 'static' as ChromaLayerType,
      label: 'Estático',
      icon: Square,
    }
  );
}

export const ChromaStudioView: React.FC<ChromaStudioViewProps> = ({
  connected,
  settings,
  layers,
  streaming,
  onSelectProfile,
  onCreateProfile,
  onDuplicateProfile,
  onRenameProfile,
  onDeleteProfile,
  onExportProfile,
  onImportProfile,
  onOpenLinkedGames,
  onToggleStream,
  onChangeLayers,
  onReloadFromKeyboard,
  onApplyToKeyboard,
}) => {
  const activeProfile =
    settings.profiles.find((p) => p.id === settings.activeProfileId) ?? settings.profiles[0];
  const profileName = activeProfile?.name || 'Predeterminado';

  const [profileMenuOpen, setProfileMenuOpen] = React.useState(false);
  const [profileModal, setProfileModal] = React.useState<'create' | 'rename' | null>(null);
  const [profileNameInput, setProfileNameInput] = React.useState('');

  const [activeLayerId, setActiveLayerId] = React.useState<string>(
    layers[layers.length - 1]?.id ?? '',
  );
  const [tool, setTool] = React.useState<'select' | 'brush' | 'eraser'>('select');
  const [playing, setPlaying] = React.useState(true);
  const [zoom, setZoom] = React.useState(100);
  const [timeSec, setTimeSec] = React.useState(0);
  const [applying, setApplying] = React.useState(false);

  // Marquee selection box state
  const canvasRef = React.useRef<HTMLDivElement | null>(null);
  const [marquee, setMarquee] = React.useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null>(null);

  React.useEffect(() => {
    if (!layers.some((l) => l.id === activeLayerId) && layers.length > 0) {
      setActiveLayerId(layers[layers.length - 1].id);
    }
  }, [layers, activeLayerId]);

  // 24 FPS live RGB Studio animation preview
  React.useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      if (dt >= 0.04) {
        last = now;
        setTimeSec((t) => t + dt);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const activeLayer = layers.find((l) => l.id === activeLayerId) ?? layers[0];
  const liveFrame = React.useMemo(
    () => evaluateChromaFrame(layers, timeSec),
    [layers, timeSec],
  );

  const patchActiveLayer = (patch: Partial<ChromaLayer>) => {
    if (!activeLayer) return;
    onChangeLayers(layers.map((l) => (l.id === activeLayer.id ? { ...l, ...patch } : l)));
  };

  const handleKeyInteract = (ledId: number) => {
    if (ledId < 0 || !activeLayer) return;
    const set = new Set(activeLayer.ledIds);
    if (tool === 'eraser') {
      set.delete(ledId);
    } else if (tool === 'brush') {
      set.add(ledId);
    } else {
      // select tool toggles key in active layer
      if (set.has(ledId)) set.delete(ledId);
      else set.add(ledId);
    }
    patchActiveLayer({ ledIds: Array.from(set) });
  };

  const handleZone = (ids: number[], replace = false) => {
    if (!activeLayer) return;
    const nextIds = replace ? ids : Array.from(new Set([...activeLayer.ledIds, ...ids]));
    patchActiveLayer({ ledIds: nextIds });
  };

  const handleAddEffect = (type: ChromaLayerType) => {
    const meta = getEffectMeta(type);
    const created: ChromaLayer = {
      id: `layer-${Date.now()}`,
      name: meta.label,
      visible: true,
      type,
      colorHex: type === 'fire' ? '#FF6A00' : '#F59E0B',
      secondaryColorHex: '#00FFD9',
      gradientStops:
        type === 'fire'
          ? STUDIO_GRADIENT_PRESETS[2].stops.map((s) => ({ ...s }))
          : STUDIO_GRADIENT_PRESETS[0].stops.map((s) => ({ ...s })),
      angle: 0,
      width: 100,
      speed: 5,
      clockwise: true,
      randomColor: false,
      opacity: 100,
      ledIds: [...ALL_LED_IDS],
    };
    onChangeLayers([...layers, created]);
    setActiveLayerId(created.id);
  };

  const handleDuplicateLayer = (layer: ChromaLayer) => {
    const copy: ChromaLayer = {
      ...layer,
      id: `layer-${Date.now()}`,
      name: `${layer.name} (copia)`,
      ledIds: [...layer.ledIds],
      gradientStops: layer.gradientStops ? layer.gradientStops.map((s) => ({ ...s })) : undefined,
    };
    onChangeLayers([...layers, copy]);
    setActiveLayerId(copy.id);
  };

  const handleMoveLayer = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= layers.length) return;
    const next = [...layers];
    const [item] = next.splice(idx, 1);
    next.splice(target, 0, item);
    onChangeLayers(next);
  };

  const handleDeleteLayer = (id: string) => {
    if (layers.length <= 1) return;
    const next = layers.filter((l) => l.id !== id);
    onChangeLayers(next);
    if (activeLayerId === id) setActiveLayerId(next[next.length - 1].id);
  };

  // Marquee drag selection on canvas
  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (tool !== 'select' || (e.target as HTMLElement).closest('button')) return;
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setMarquee({ x1: x, y1: y, x2: x, y2: y });
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!marquee || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    setMarquee({
      ...marquee,
      x2: e.clientX - rect.left,
      y2: e.clientY - rect.top,
    });
  };

  const handleCanvasMouseUp = () => {
    if (!marquee || !canvasRef.current || !activeLayer) {
      setMarquee(null);
      return;
    }
    const cRect = canvasRef.current.getBoundingClientRect();
    const minX = Math.min(marquee.x1, marquee.x2) + cRect.left;
    const maxX = Math.max(marquee.x1, marquee.x2) + cRect.left;
    const minY = Math.min(marquee.y1, marquee.y2) + cRect.top;
    const maxY = Math.max(marquee.y1, marquee.y2) + cRect.top;

    if (maxX - minX > 8 && maxY - minY > 8) {
      const buttons = canvasRef.current.querySelectorAll('button[data-led-id]');
      const picked: number[] = [];
      buttons.forEach((btn) => {
        const b = btn.getBoundingClientRect();
        const overlap = b.right >= minX && b.left <= maxX && b.bottom >= minY && b.top <= maxY;
        if (overlap) {
          const id = Number(btn.getAttribute('data-led-id'));
          if (!Number.isNaN(id) && id >= 0) picked.push(id);
        }
      });
      if (picked.length > 0) {
        patchActiveLayer({ ledIds: picked });
      }
    }
    setMarquee(null);
  };

  const handleApply = async () => {
    setApplying(true);
    try {
      const frame = evaluateChromaFrame(layers, timeSec);
      await onApplyToKeyboard(chromaMapToArray(frame));
    } finally {
      setApplying(false);
    }
  };

  const activeMeta = activeLayer ? getEffectMeta(activeLayer.type) : getEffectMeta('static');

  const openCreateProfileModal = () => {
    setProfileMenuOpen(false);
    setProfileNameInput(`Perfil RGB ${settings.profiles.length + 1}`);
    setProfileModal('create');
  };

  const openRenameProfileModal = () => {
    setProfileMenuOpen(false);
    setProfileNameInput(profileName);
    setProfileModal('rename');
  };

  const submitProfileModal = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = profileNameInput.trim();
    if (!trimmed) return;
    if (profileModal === 'create') onCreateProfile(trimmed);
    else if (profileModal === 'rename') onRenameProfile(trimmed);
    setProfileModal(null);
  };

  return (
    <div className="flex flex-col h-full min-h-0 bg-[#0C0C0C]">
      {/* RGB STUDIO TOP PROFILE BAR (RGB Studio) */}
      <div className="h-11 px-4 bg-[#111111] border-b border-[#242424] flex items-center justify-between shrink-0 relative">
        <div className="flex items-center gap-3">
          <span className="text-[11px] font-bold tracking-[0.16em] text-studio-accent uppercase">
            RGB STUDIO
          </span>
          <span className="text-[#333]">|</span>
          <span className="text-[10px] font-bold tracking-[0.14em] text-[#8A8A8A] uppercase">
            PERFIL CHROMA
          </span>

          <select
            value={settings.activeProfileId}
            onChange={(e) => onSelectProfile(e.target.value)}
            className="bg-[#1A1A1A] border border-[#343434] focus:border-studio-accent rounded px-2.5 py-1 text-xs font-semibold text-white outline-none min-w-[170px]"
          >
            {settings.profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <button
            onClick={openCreateProfileModal}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#261B0A] hover:bg-[#38270E] border border-studio-accent/60 text-studio-accent text-[11px] font-bold"
            title="Crear nuevo perfil RGB"
          >
            <Plus className="w-3.5 h-3.5" /> NUEVO PERFIL
          </button>

          <div className="relative">
            <button
              onClick={() => setProfileMenuOpen((o) => !o)}
              className="w-7 h-7 rounded bg-[#1A1A1A] hover:bg-[#252525] border border-[#333] flex items-center justify-center text-[#AAA] hover:text-white"
              title="Más opciones de perfil"
            >
              <MoreHorizontal className="w-3.5 h-3.5" />
            </button>
            {profileMenuOpen && (
              <div className="absolute left-0 top-9 w-48 rounded bg-[#181818] border border-[#333] shadow-2xl py-1 z-50 text-xs">
                <button
                  onClick={openCreateProfileModal}
                  className="w-full px-3 py-2 text-left hover:bg-[#242424] flex items-center gap-2 text-white"
                >
                  <Plus className="w-3.5 h-3.5 text-studio-accent" /> Nuevo perfil
                </button>
                <button
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onDuplicateProfile();
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#242424] flex items-center gap-2 text-white"
                >
                  <Copy className="w-3.5 h-3.5 text-[#AAA]" /> Duplicar perfil
                </button>
                <button
                  onClick={openRenameProfileModal}
                  className="w-full px-3 py-2 text-left hover:bg-[#242424] flex items-center gap-2 text-white"
                >
                  <Pencil className="w-3.5 h-3.5 text-[#AAA]" /> Renombrar
                </button>
                <div className="my-1 border-t border-[#2A2A2A]" />
                <button
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onExportProfile();
                  }}
                  className="w-full px-3 py-2 text-left hover:bg-[#242424] flex items-center gap-2 text-white"
                >
                  <Download className="w-3.5 h-3.5 text-[#AAA]" /> Exportar (.json)
                </button>
                <button
                  onClick={() => {
                    setProfileMenuOpen(false);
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
                        setProfileMenuOpen(false);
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

        <button
          onClick={onOpenLinkedGames}
          className="flex items-center gap-1.5 px-3 py-1 rounded bg-[#181818] hover:bg-[#222] border border-[#303030] hover:border-studio-accent/60 text-[11px] font-semibold text-white transition-all"
        >
          <Gamepad2 className="w-3.5 h-3.5 text-studio-accent" />
          VINCULAR PERFIL A JUEGO
        </button>
      </div>

      {/* MAIN 3-PANEL RGB STUDIO WORKSPACE */}
      <div className="flex flex-1 min-h-0">
      {/* LEFT PANEL: EFFECT LAYERS (top) + ADD EFFECT (bottom) — RGB Studio */}
      <aside className="w-64 bg-[#141414] border-r border-[#242424] flex flex-col shrink-0">
        {/* Top half: Effect Layers */}
        <div className="flex-1 flex flex-col min-h-0 border-b border-[#242424]">
          <div className="px-4 py-3 border-b border-[#222] flex items-center justify-between">
            <span className="flex items-center gap-2 text-[11px] font-bold tracking-[0.15em] text-[#9A9A9A] uppercase">
              <Layers className="w-3.5 h-3.5 text-studio-accent" />
              CAPAS DE EFECTOS
            </span>
            <span className="text-[10px] font-mono text-[#666]">{layers.length}</span>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {[...layers].reverse().map((layer, revIdx) => {
              const realIdx = layers.length - 1 - revIdx;
              const active = layer.id === activeLayer?.id;
              const meta = getEffectMeta(layer.type);
              const Icon = meta.icon;
              return (
                <div
                  key={layer.id}
                  onClick={() => setActiveLayerId(layer.id)}
                  className={`px-2.5 py-2 rounded cursor-pointer border transition-all flex items-center justify-between gap-1.5 ${
                    active
                      ? 'bg-[#291D0B] border-studio-accent/70 text-white'
                      : 'bg-[#181818] border-[#252525] hover:border-[#3A3A3A] text-[#C0C0C0]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-studio-accent' : 'text-[#888]'}`} />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{layer.name}</div>
                      <div className="text-[10px] text-[#777] font-mono">
                        {layer.ledIds.length} teclas
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMoveLayer(realIdx, 1);
                      }}
                      disabled={realIdx === layers.length - 1}
                      className="p-0.5 text-[#777] hover:text-white disabled:opacity-20"
                      title="Subir capa"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMoveLayer(realIdx, -1);
                      }}
                      disabled={realIdx === 0}
                      className="p-0.5 text-[#777] hover:text-white disabled:opacity-20"
                      title="Bajar capa"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDuplicateLayer(layer);
                      }}
                      className="p-0.5 text-[#777] hover:text-studio-accent"
                      title="Duplicar"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onChangeLayers(
                          layers.map((l) => (l.id === layer.id ? { ...l, visible: !l.visible } : l)),
                        );
                      }}
                      className="p-0.5 text-[#888] hover:text-white"
                      title={layer.visible ? 'Ocultar' : 'Mostrar'}
                    >
                      {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                    {layers.length > 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteLayer(layer.id);
                        }}
                        className="p-0.5 text-[#888] hover:text-red-400"
                        title="Eliminar"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom half: ADD EFFECT Catalog (RGB Studio) */}
        <div className="p-3 bg-[#111111] space-y-2 shrink-0">
          <div className="text-[10px] font-bold tracking-[0.16em] text-[#8A8A8A] uppercase">
            AÑADIR EFECTO
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {CHROMA_EFFECT_CATALOG.map((eff) => {
              const Icon = eff.icon;
              return (
                <button
                  key={eff.type}
                  onClick={() => handleAddEffect(eff.type)}
                  className="px-2 py-1.5 rounded bg-[#181818] hover:bg-[#2E210D] border border-[#282828] hover:border-studio-accent/60 flex items-center gap-1.5 text-[11px] font-medium text-[#D0D0D0] hover:text-white transition-all text-left"
                >
                  <Icon className="w-3.5 h-3.5 text-studio-accent shrink-0" />
                  <span className="truncate">{eff.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* CENTER: RGB STUDIO CANVAS + TOOLBARS */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Floating Canvas Toolbar */}
        <div className="h-12 px-4 bg-[#121212] border-b border-[#242424] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setTool('select')}
              title="Seleccionar (clic o arrastrar caja)"
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-semibold transition-all ${
                tool === 'select'
                  ? 'bg-studio-accent text-black'
                  : 'text-[#AAA] hover:text-white hover:bg-[#222]'
              }`}
            >
              <MousePointer2 className="w-3.5 h-3.5" /> Seleccionar
            </button>
            <button
              onClick={() => setTool('brush')}
              title="Lápiz / Pincel (arrastrar sobre teclas)"
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-semibold transition-all ${
                tool === 'brush'
                  ? 'bg-studio-accent text-black'
                  : 'text-[#AAA] hover:text-white hover:bg-[#222]'
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5" /> Lápiz
            </button>
            <button
              onClick={() => setTool('eraser')}
              title="Borrador (quitar teclas de la capa)"
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-semibold transition-all ${
                tool === 'eraser'
                  ? 'bg-red-500 text-white'
                  : 'text-[#AAA] hover:text-white hover:bg-[#222]'
              }`}
            >
              <Eraser className="w-3.5 h-3.5" /> Borrador
            </button>

            <div className="w-px h-5 bg-[#2A2A2A] mx-1.5" />

            <button
              onClick={() => handleZone(ALL_LED_IDS, true)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded text-xs text-[#CCC] hover:text-white hover:bg-[#222]"
              title="Seleccionar todas las teclas"
            >
              <PaintBucket className="w-3.5 h-3.5 text-studio-accent" /> Todo
            </button>
            <button
              onClick={() => handleZone([], true)}
              className="px-2.5 py-1.5 rounded text-xs text-[#888] hover:text-red-400 hover:bg-[#222]"
            >
              Limpiar
            </button>
            <button
              onClick={() => handleZone(WASD_LED_IDS)}
              className="px-2 py-1 rounded bg-[#1B1B1B] hover:bg-[#262626] border border-[#2D2D2D] text-[10px] font-bold text-white"
            >
              WASD
            </button>
            <button
              onClick={() => handleZone(ARROW_LED_IDS)}
              className="px-2 py-1 rounded bg-[#1B1B1B] hover:bg-[#262626] border border-[#2D2D2D] text-[10px] font-bold text-white"
            >
              Flechas
            </button>
            <button
              onClick={() => handleZone(FROW_LED_IDS)}
              className="px-2 py-1 rounded bg-[#1B1B1B] hover:bg-[#262626] border border-[#2D2D2D] text-[10px] font-bold text-white"
            >
              F1–F12
            </button>
            <button
              onClick={() => handleZone(BORDER_LED_IDS)}
              className="px-2 py-1 rounded bg-[#1B1B1B] hover:bg-[#262626] border border-[#2D2D2D] text-[10px] font-bold text-white"
            >
              Borde
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPlaying((p) => !p)}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#1B1B1B] hover:bg-[#252525] border border-[#2E2E2E] text-[11px] font-semibold text-studio-accent"
              title="Pausar / Reanudar vista previa en vivo"
            >
              {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              {playing ? 'LIVE' : 'PAUSA'}
            </button>
            <select
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="bg-[#1B1B1B] border border-[#2E2E2E] rounded px-2 py-1 text-[11px] font-mono text-white outline-none"
            >
              <option value={85}>85%</option>
              <option value={100}>100%</option>
              <option value={110}>110%</option>
            </select>
          </div>
        </div>

        {/* Interactive Grid Canvas with Marquee Box */}
        <div
          ref={canvasRef}
          onMouseDown={handleCanvasMouseDown}
          onMouseMove={handleCanvasMouseMove}
          onMouseUp={handleCanvasMouseUp}
          className="flex-1 studio-grid-bg relative overflow-auto flex items-center justify-center p-6 select-none"
        >
          <div style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'center' }} className="w-full max-w-[920px]">
            <KeyboardVisual
              mode="paint"
              customLeds={liveFrame}
              selectedLedIds={new Set(activeLayer?.ledIds ?? [])}
              onKeyClick={handleKeyInteract}
              onKeyDragEnter={tool === 'select' ? undefined : handleKeyInteract}
            />
          </div>

          {marquee && (
            <div
              style={{
                left: Math.min(marquee.x1, marquee.x2),
                top: Math.min(marquee.y1, marquee.y2),
                width: Math.abs(marquee.x2 - marquee.x1),
                height: Math.abs(marquee.y2 - marquee.y1),
              }}
              className="absolute pointer-events-none border border-studio-accent bg-studio-accent/15"
            />
          )}
        </div>

        {/* Bottom Status Bar */}
        <div className="h-9 px-4 bg-[#111111] border-t border-[#222] flex items-center justify-between text-[11px] text-[#888] shrink-0">
          <span>
            Perfil: <strong className="text-white">{profileName}</strong> · Capa activa:{' '}
            <strong className="text-studio-accent">{activeLayer?.name}</strong> (
            {activeLayer?.ledIds.length ?? 0} teclas)
          </span>
          <button
            onClick={() => void onReloadFromKeyboard()}
            disabled={!connected}
            className="flex items-center gap-1 text-[#AAA] hover:text-studio-accent disabled:opacity-40"
          >
            <RefreshCw className="w-3 h-3" /> Leer mapa del teclado
          </button>
        </div>
      </div>

      {/* RIGHT PANEL: DYNAMIC EFFECT PROPERTIES — RGB Studio */}
      <aside className="w-[300px] bg-[#141414] border-l border-[#242424] flex flex-col justify-between shrink-0">
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {activeLayer && (
            <>
              {/* Effect Title & Layer Name */}
              <div className="pb-3 border-b border-[#242424] space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold tracking-[0.14em] text-studio-accent uppercase">
                  <activeMeta.icon className="w-4 h-4" />
                  {activeMeta.label}
                </div>
                <input
                  type="text"
                  value={activeLayer.name}
                  onChange={(e) => patchActiveLayer({ name: e.target.value })}
                  className="w-full bg-[#1C1C1C] border border-[#323232] focus:border-studio-accent rounded px-2.5 py-1.5 text-xs font-bold text-white outline-none"
                />
              </div>

              {/* Gradient Editor for Wave / Wheel / Fire */}
              {(activeLayer.type === 'wave' ||
                activeLayer.type === 'wheel' ||
                activeLayer.type === 'fire' ||
                activeLayer.type === 'gradient') && (
                <GradientEditor
                  stops={activeLayer.gradientStops || STUDIO_GRADIENT_PRESETS[0].stops}
                  onChange={(stops) => patchActiveLayer({ gradientStops: stops })}
                />
              )}

              {/* Angle Wheel for Wave */}
              {activeLayer.type === 'wave' && (
                <>
                  <div className="pt-2 border-t border-[#242424]">
                    <AngleWheel
                      angle={activeLayer.angle ?? 0}
                      onChange={(angle) => patchActiveLayer({ angle })}
                    />
                  </div>
                  <div className="space-y-1.5 pt-2 border-t border-[#242424]">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#AAA]">Ancho de onda</span>
                      <span className="font-mono text-studio-accent font-bold">
                        {activeLayer.width ?? 100}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={200}
                      step={5}
                      value={activeLayer.width ?? 100}
                      onChange={(e) => patchActiveLayer({ width: Number(e.target.value) })}
                      className="w-full studio-slider"
                    />
                  </div>
                </>
              )}

              {/* Direction for Wheel */}
              {activeLayer.type === 'wheel' && (
                <div className="space-y-2 pt-2 border-t border-[#242424]">
                  <span className="text-[10px] font-bold tracking-[0.16em] text-[#8A8A8A] uppercase">
                    DIRECCIÓN
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { cw: true, label: 'Horario' },
                      { cw: false, label: 'Antihorario' },
                    ].map((d) => (
                      <button
                        key={String(d.cw)}
                        onClick={() => patchActiveLayer({ clockwise: d.cw })}
                        className={`py-1.5 rounded text-xs font-semibold border ${
                          (activeLayer.clockwise ?? true) === d.cw
                            ? 'bg-[#261B0B] border-studio-accent text-studio-accent'
                            : 'bg-[#111] border-[#2C2C2C] text-[#9A9A9A]'
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Single Color Picker for Static / Breathing / Starlight / Reactive / Ripple / Border */}
              {(activeLayer.type === 'static' ||
                activeLayer.type === 'breathing' ||
                activeLayer.type === 'starlight' ||
                activeLayer.type === 'reactive' ||
                activeLayer.type === 'ripple' ||
                activeLayer.type === 'border') && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold tracking-[0.16em] text-[#8A8A8A] uppercase">
                      COLOR
                    </span>
                    {activeLayer.type === 'breathing' && (
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-[#9A9A9A]">Aleatorio</span>
                        <SynapseToggle
                          checked={Boolean(activeLayer.randomColor)}
                          onChange={(v) => patchActiveLayer({ randomColor: v })}
                        />
                      </div>
                    )}
                  </div>

                  {!activeLayer.randomColor && (
                    <>
                      <div className="flex items-center gap-3">
                        <input
                          type="color"
                          value={activeLayer.colorHex}
                          onChange={(e) =>
                            patchActiveLayer({ colorHex: e.target.value.toUpperCase() })
                          }
                          className="w-12 h-9 rounded bg-transparent border border-[#333] cursor-pointer"
                        />
                        <span className="font-mono text-xs bg-[#101010] border border-[#303030] px-2.5 py-1.5 rounded text-white">
                          {activeLayer.colorHex}
                        </span>
                      </div>
                      <div className="grid grid-cols-5 gap-1.5">
                        {STUDIO_SWATCHES.map((s) => (
                          <button
                            key={s.hex}
                            title={s.name}
                            onClick={() => patchActiveLayer({ colorHex: s.hex })}
                            style={{ backgroundColor: s.hex }}
                            className={`h-6 rounded-sm border-2 transition-transform hover:scale-105 ${
                              activeLayer.colorHex === s.hex ? 'border-white' : 'border-transparent'
                            }`}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Speed slider for animated effects */}
              {activeLayer.type !== 'static' &&
                activeLayer.type !== 'gradient' &&
                activeLayer.type !== 'border' && (
                  <div className="space-y-1.5 pt-2 border-t border-[#242424]">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#AAA]">Velocidad</span>
                      <span className="font-mono text-studio-accent font-bold">
                        {activeLayer.speed ?? 5} / 10
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      step={1}
                      value={activeLayer.speed ?? 5}
                      onChange={(e) => patchActiveLayer({ speed: Number(e.target.value) })}
                      className="w-full studio-slider"
                    />
                  </div>
                )}

              {/* Layer Opacity */}
              <div className="space-y-1.5 pt-2 border-t border-[#242424]">
                <div className="flex justify-between text-xs">
                  <span className="text-[#AAA]">Opacidad</span>
                  <span className="font-mono text-studio-accent font-bold">
                    {activeLayer.opacity ?? 100}%
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  value={activeLayer.opacity ?? 100}
                  onChange={(e) => patchActiveLayer({ opacity: Number(e.target.value) })}
                  className="w-full studio-slider"
                />
              </div>
            </>
          )}
        </div>

        {/* Save Button (RGB Studio) */}
        <div className="p-4 border-t border-[#242424] bg-[#111111]">
          <button
            disabled={!connected || applying}
            onClick={() => void handleApply()}
            className="w-full py-2.5 rounded bg-studio-accent hover:bg-studio-accentHover text-black text-xs font-bold tracking-[0.14em] uppercase flex items-center justify-center gap-2 shadow-[0_0_16px_rgba(245, 158, 11,0.35)] disabled:opacity-40"
          >
            <Save className="w-3.5 h-3.5" />
            {applying ? 'GUARDANDO...' : 'GUARDAR'}
          </button>
        </div>
      </aside>
      </div>

      {/* Create / Rename Profile Modal */}
      {profileModal && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-50">
          <form
            onSubmit={submitProfileModal}
            className="w-80 rounded bg-[#161616] border border-studio-accent/50 p-5 space-y-4 shadow-2xl"
          >
            <div className="text-xs font-bold tracking-[0.14em] text-studio-accent uppercase">
              {profileModal === 'create' ? 'CREAR NUEVO PERFIL CHROMA' : 'RENOMBRAR PERFIL'}
            </div>
            <input
              autoFocus
              type="text"
              value={profileNameInput}
              onChange={(e) => setProfileNameInput(e.target.value)}
              placeholder="Ej: Valorant, CS2, Cyberpunk..."
              className="w-full bg-[#101010] border border-[#333] focus:border-studio-accent rounded px-3 py-2 text-xs text-white outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setProfileModal(null)}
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
    </div>
  );
};
