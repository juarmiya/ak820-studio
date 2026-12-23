import React from 'react';
import { AK820_ROWS, KeyDef } from '../../shared/ak820Layout';
import { evaluateNativeEffectFrame } from '../../shared/chromaComposer';
import { CustomLedKey, KeyBindingEntry, LedEffectState } from '../../shared/types';
import { hidCodeToLabel, MOUSE_ACTIONS, MULTIMEDIA_ACTIONS } from '../../shared/hidKeycodes';

interface KeyboardVisualProps {
  mode: 'preview' | 'paint' | 'customize';
  effect?: LedEffectState | null;
  customLeds?: Map<number, CustomLedKey>;
  selectedLedIds?: Set<number>;
  bindings?: Map<number, KeyBindingEntry>;
  tftPreviewUrl?: string | null;
  onKeyClick?: (ledId: number, e?: React.MouseEvent) => void;
  onKeyDragEnter?: (ledId: number) => void;
}

export function formatBindingBadge(entry?: KeyBindingEntry): string | null {
  if (!entry || entry.pageType === 0) return null;
  if (entry.pageType === 14) return 'OFF';
  if (entry.pageType === 2) return hidCodeToLabel(entry.param2);
  if (entry.pageType === 1) {
    return MOUSE_ACTIONS.find((m) => m.value === entry.param2)?.name.slice(0, 6) ?? 'RATÓN';
  }
  if (entry.pageType === 3) {
    const code = entry.param1 | (entry.param2 << 8);
    return MULTIMEDIA_ACTIONS.find((m) => m.value === code)?.name.slice(0, 6) ?? 'MEDIA';
  }
  if (entry.pageType === 6) return `M${entry.param1 + 1}`;
  return 'CUSTOM';
}

export const KeyboardVisual: React.FC<KeyboardVisualProps> = ({
  mode,
  effect,
  customLeds,
  selectedLedIds,
  bindings,
  tftPreviewUrl,
  onKeyClick,
  onKeyDragEnter,
}) => {
  const [mouseDown, setMouseDown] = React.useState(false);
  const [previewTime, setPreviewTime] = React.useState(0);

  React.useEffect(() => {
    const up = () => setMouseDown(false);
    window.addEventListener('mouseup', up);
    return () => window.removeEventListener('mouseup', up);
  }, []);

  // Animate native effects 1:1 in preview mode
  React.useEffect(() => {
    if (mode !== 'preview' || !effect || effect.mode === 1 || effect.mode === 128 || effect.brightness <= 0) {
      return;
    }
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      if (dt >= 0.05) {
        last = now;
        setPreviewTime((t) => t + dt);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode, effect?.mode, effect?.brightness]);

  const previewFrame = React.useMemo(() => {
    if (mode !== 'preview' || !effect) return null;
    return evaluateNativeEffectFrame(effect, previewTime, customLeds);
  }, [mode, effect, previewTime, customLeds]);

  const getKeyColor = (key: KeyDef): string => {
    if (key.ledId < 0) return 'transparent';

    if (mode === 'customize') {
      const badge = formatBindingBadge(bindings?.get(key.ledId));
      return badge ? '#F59E0B' : '#323232';
    }

    const srcMap = mode === 'paint' ? customLeds : previewFrame;
    const c = srcMap?.get(key.ledId);
    if (c && (c.red > 5 || c.green > 5 || c.blue > 5)) {
      return `rgb(${c.red}, ${c.green}, ${c.blue})`;
    }
    return '#222222';
  };

  return (
    <div
      className="w-full rounded-lg bg-gradient-to-b from-[#1E1E1E] via-[#151515] to-[#0E0E0E] border-2 border-[#2B2B2B] p-5 shadow-[0_20px_50px_rgba(0,0,0,0.85)] select-none"
      onMouseDown={() => setMouseDown(true)}
    >
      <div className="flex flex-col gap-1.5 max-w-[900px] mx-auto">
        {AK820_ROWS.map((row, rowIdx) => (
          <div key={rowIdx} className="flex items-center gap-1.5">
            {row.map((key, colIdx) => {
              const widthPx = (key.width ?? 1) * 47;
              const gapPx = (key.gapBefore ?? 0) * 47;

              if (key.isKnob) {
                return (
                  <div
                    key={`knob-${colIdx}`}
                    style={{ width: `${widthPx}px`, marginLeft: `${gapPx}px` }}
                    className="h-11 flex items-center justify-center shrink-0"
                    title="Rueda de volumen"
                  >
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#3C3C3C] to-[#121212] border-2 border-[#525252] flex items-center justify-center shadow-lg">
                      <div className="w-5 h-5 rounded-full bg-[#191919] border border-[#666]" />
                    </div>
                  </div>
                );
              }

              if (key.isIsoEnterSpacer) {
                return (
                  <div
                    key={`iso-spacer-${colIdx}`}
                    style={{ width: `${widthPx}px`, marginLeft: `${gapPx}px` }}
                    className="h-11 shrink-0 pointer-events-none"
                  />
                );
              }

              if (key.isTft) {
                return (
                  <div
                    key={`tft-${colIdx}`}
                    style={{ width: `${widthPx}px`, marginLeft: `${gapPx}px` }}
                    className="h-11 rounded bg-black border border-studio-accent/70 overflow-hidden flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(245, 158, 11,0.28)]"
                    title="Pantalla TFT 128×128"
                  >
                    {tftPreviewUrl ? (
                      <img src={tftPreviewUrl} alt="TFT" className="w-full h-full object-cover" />
                    ) : (
                      <div className="text-[9px] font-mono text-studio-accent text-center leading-tight">
                        <div>TFT</div>
                        <div className="text-[8px] text-white/70">128²</div>
                      </div>
                    )}
                  </div>
                );
              }

              const color = getKeyColor(key);
              const isSelected = selectedLedIds?.has(key.ledId);
              const badge = mode === 'customize' ? formatBindingBadge(bindings?.get(key.ledId)) : null;
              const isLit = mode !== 'customize' && color !== '#222222';

              // In RGB Studio ('paint') and 'preview', show the TRUE LED color vividly
              // without green selection borders overriding the key's actual RGB color.
              const isCustomizeSelected = mode === 'customize' && isSelected;
              const isPaintInLayer = mode === 'paint' && isSelected;

              return (
                <button
                  key={`${rowIdx}-${colIdx}-${key.ledId}`}
                  data-led-id={key.ledId}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setMouseDown(true);
                    onKeyClick?.(key.ledId, e);
                  }}
                  onMouseEnter={() => {
                    if (mouseDown) onKeyDragEnter?.(key.ledId);
                  }}
                  style={{
                    width: `${widthPx}px`,
                    marginLeft: `${gapPx}px`,
                    height: key.isIsoEnterTop ? '94px' : undefined,
                    marginBottom: key.isIsoEnterTop ? '-50px' : undefined,
                    zIndex: key.isIsoEnterTop ? 10 : undefined,
                    background:
                      mode !== 'customize' && isLit
                        ? `linear-gradient(180deg, ${color}55 0%, ${color}28 100%)`
                        : 'linear-gradient(180deg, #232323 0%, #171717 100%)',
                    borderColor: isCustomizeSelected
                      ? '#F59E0B'
                      : mode === 'customize'
                        ? badge
                          ? '#F59E0B'
                          : '#333333'
                        : isLit
                          ? color
                          : isPaintInLayer
                            ? '#666666'
                            : '#2B2B2B',
                    boxShadow: isCustomizeSelected
                      ? '0 0 0 1px #F59E0B, 0 0 14px rgba(245, 158, 11,0.65)'
                      : isLit
                        ? `0 0 12px ${color}55, inset 0 0 10px ${color}35`
                        : 'inset 0 -2px 0 rgba(0,0,0,0.6)',
                  }}
                  className={`h-11 rounded border flex flex-col items-center justify-center px-0.5 shrink-0 transition-transform relative ${
                    mode === 'paint'
                      ? 'cursor-crosshair hover:brightness-125'
                      : mode === 'customize'
                        ? 'cursor-pointer hover:border-studio-accent/80'
                        : 'cursor-default'
                  }`}
                >
                  {isPaintInLayer && (
                    <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-white/80 pointer-events-none" />
                  )}
                  <span
                    className="text-[10px] font-bold tracking-tight leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
                    style={{
                      color: isCustomizeSelected
                        ? '#F59E0B'
                        : mode === 'customize'
                          ? '#D8D8D8'
                          : isLit
                            ? '#FFFFFF'
                            : '#7A7A7A',
                    }}
                  >
                    {key.label}
                  </span>
                  {badge && (
                    <span className="text-[8px] font-bold text-studio-accent mt-0.5 truncate max-w-full">
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};
