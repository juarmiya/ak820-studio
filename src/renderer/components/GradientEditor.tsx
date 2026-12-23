import React from 'react';
import { Trash2 } from 'lucide-react';
import { GradientStop } from '../../shared/types';
import { STUDIO_GRADIENT_PRESETS } from '../../shared/chromaComposer';

interface GradientEditorProps {
  stops: GradientStop[];
  onChange: (stops: GradientStop[]) => void;
}

export const GradientEditor: React.FC<GradientEditorProps> = ({ stops, onChange }) => {
  const [selectedIdx, setSelectedIdx] = React.useState(0);
  const safeStops =
    stops && stops.length >= 2
      ? stops
      : [
          { pos: 0, color: '#F59E0B' },
          { pos: 100, color: '#00FFD9' },
        ];
  const sorted = [...safeStops].sort((a, b) => a.pos - b.pos);
  const activeIdx = Math.min(selectedIdx, sorted.length - 1);
  const activeStop = sorted[activeIdx];

  const cssGradient = `linear-gradient(90deg, ${sorted
    .map((s) => `${s.color} ${s.pos}%`)
    .join(', ')})`;

  const handleBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = Math.max(0, Math.min(100, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const next = [...sorted, { pos, color: activeStop?.color || '#F59E0B' }].sort(
      (a, b) => a.pos - b.pos,
    );
    onChange(next);
    const newIdx = next.findIndex((s) => s.pos === pos);
    if (newIdx >= 0) setSelectedIdx(newIdx);
  };

  const updateStop = (patch: Partial<GradientStop>) => {
    const next = sorted.map((s, i) => (i === activeIdx ? { ...s, ...patch } : s));
    onChange(next);
  };

  const removeStop = () => {
    if (sorted.length <= 2) return;
    const next = sorted.filter((_, i) => i !== activeIdx);
    onChange(next);
    setSelectedIdx(Math.max(0, activeIdx - 1));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold tracking-[0.16em] text-[#8A8A8A] uppercase">
          COLOR / GRADIENTE
        </span>
        <span className="text-[10px] text-[#777]">Clic en la barra para añadir nodo</span>
      </div>

      {/* Gradient Bar */}
      <div className="space-y-1.5">
        <div
          onClick={handleBarClick}
          style={{ background: cssGradient }}
          className="h-6 w-full rounded border border-[#3A3A3A] cursor-crosshair"
        />

        {/* Stop Markers */}
        <div className="relative h-5 w-full">
          {sorted.map((s, i) => (
            <button
              key={`${i}-${s.pos}`}
              type="button"
              onClick={() => setSelectedIdx(i)}
              style={{ left: `${s.pos}%`, backgroundColor: s.color }}
              className={`absolute top-0.5 -translate-x-1/2 w-3.5 h-3.5 rounded-sm border-2 transition-transform ${
                i === activeIdx ? 'border-white scale-125 z-10' : 'border-[#222]'
              }`}
              title={`Nodo ${s.pos}% (${s.color})`}
            />
          ))}
        </div>
      </div>

      {/* Selected Stop Editor */}
      {activeStop && (
        <div className="p-2.5 rounded bg-[#101010] border border-[#282828] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={activeStop.color}
              onChange={(e) => updateStop({ color: e.target.value.toUpperCase() })}
              className="w-8 h-7 rounded bg-transparent border border-[#333] cursor-pointer"
            />
            <span className="font-mono text-[11px] text-white">{activeStop.color}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="number"
              min={0}
              max={100}
              value={activeStop.pos}
              onChange={(e) =>
                updateStop({ pos: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })
              }
              className="w-12 bg-[#181818] border border-[#333] rounded px-1.5 py-0.5 text-[11px] font-mono text-white text-right"
            />
            <span className="text-[10px] text-[#777]">%</span>
            {sorted.length > 2 && (
              <button
                type="button"
                onClick={removeStop}
                className="p-1 text-[#777] hover:text-red-400"
                title="Eliminar nodo"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Gradient Presets */}
      <div className="space-y-1.5">
        <div className="text-[10px] text-[#777] uppercase tracking-wider font-semibold">
          Presets de gradiente
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {STUDIO_GRADIENT_PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              title={p.name}
              onClick={() => {
                onChange(p.stops.map((s) => ({ ...s })));
                setSelectedIdx(0);
              }}
              style={{
                background: `linear-gradient(90deg, ${p.stops
                  .map((s) => `${s.color} ${s.pos}%`)
                  .join(', ')})`,
              }}
              className="h-5 rounded-sm border border-white/20 hover:border-white transition-all"
            />
          ))}
        </div>
      </div>
    </div>
  );
};
