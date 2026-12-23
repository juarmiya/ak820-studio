import { AK820_ROWS, ALL_LED_IDS } from './ak820Layout';
import { ChromaLayer, CustomLedKey, GradientStop, LedEffectState } from './types';

export interface LedCoord {
  x: number; // 0..1
  y: number; // 0..1
}

export const LED_COORDS = new Map<number, LedCoord>();
export const BORDER_LED_IDS: number[] = [];

AK820_ROWS.forEach((row, rowIdx) => {
  let cursor = 0;
  const totalWidth = row.reduce((sum, k) => sum + (k.width ?? 1) + (k.gapBefore ?? 0), 0);
  const y = rowIdx / Math.max(1, AK820_ROWS.length - 1);
  row.forEach((k, colIdx) => {
    cursor += k.gapBefore ?? 0;
    const w = k.width ?? 1;
    if (k.ledId >= 0) {
      LED_COORDS.set(k.ledId, {
        x: (cursor + w / 2) / Math.max(1, totalWidth),
        y,
      });
      if (
        rowIdx === 0 ||
        rowIdx === AK820_ROWS.length - 1 ||
        colIdx === 0 ||
        colIdx === row.length - 1 ||
        (rowIdx === 4 && colIdx === row.length - 2)
      ) {
        BORDER_LED_IDS.push(k.ledId);
      }
    }
    cursor += w;
  });
});

export const STUDIO_GRADIENT_PRESETS: { name: string; stops: GradientStop[] }[] = [
  {
    name: 'Espectro',
    stops: [
      { pos: 0, color: '#FF0000' },
      { pos: 20, color: '#FFFF00' },
      { pos: 40, color: '#00FF00' },
      { pos: 60, color: '#00FFFF' },
      { pos: 80, color: '#0000FF' },
      { pos: 100, color: '#FF00FF' },
    ],
  },
  {
    name: 'Ámbar',
    stops: [
      { pos: 0, color: '#78350F' },
      { pos: 50, color: '#F59E0B' },
      { pos: 100, color: '#FDE68A' },
    ],
  },
  {
    name: 'Fuego',
    stops: [
      { pos: 0, color: '#FF0000' },
      { pos: 55, color: '#FF6A00' },
      { pos: 100, color: '#FFD600' },
    ],
  },
  {
    name: 'Cyberpunk',
    stops: [
      { pos: 0, color: '#FF00A8' },
      { pos: 50, color: '#9D00FF' },
      { pos: 100, color: '#00D9FF' },
    ],
  },
  {
    name: 'Hielo',
    stops: [
      { pos: 0, color: '#0037FF' },
      { pos: 50, color: '#00D9FF' },
      { pos: 100, color: '#FFFFFF' },
    ],
  },
];

function hexToRgb(hex: string): [number, number, number] {
  const clean = (hex || '#000000').replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hue = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

export function sampleGradient(stops: GradientStop[], tRaw: number): [number, number, number] {
  const t = (((tRaw % 1) + 1) % 1) * 100;
  if (!stops || stops.length === 0) return [245, 158, 11];
  const sorted = [...stops].sort((a, b) => a.pos - b.pos);
  if (t <= sorted[0].pos) return hexToRgb(sorted[0].color);
  if (t >= sorted[sorted.length - 1].pos) return hexToRgb(sorted[sorted.length - 1].color);

  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    if (t >= a.pos && t <= b.pos) {
      const span = Math.max(0.001, b.pos - a.pos);
      const frac = (t - a.pos) / span;
      const [r1, g1, b1] = hexToRgb(a.color);
      const [r2, g2, b2] = hexToRgb(b.color);
      return [
        Math.round(r1 + (r2 - r1) * frac),
        Math.round(g1 + (g2 - g1) * frac),
        Math.round(b1 + (b2 - b1) * frac),
      ];
    }
  }
  return hexToRgb(sorted[0].color);
}

export function evaluateChromaFrame(
  layers: ChromaLayer[],
  timeSec: number,
): Map<number, CustomLedKey> {
  const map = new Map<number, CustomLedKey>();
  for (const id of ALL_LED_IDS) {
    map.set(id, { ledId: id, red: 0, green: 0, blue: 0 });
  }

  for (const layer of layers) {
    if (!layer.visible) continue;
    const baseAlpha = Math.max(0.05, Math.min(1, (layer.opacity ?? 100) / 100));
    const speed = Math.max(1, layer.speed ?? 5) * 0.25;
    const stops =
      layer.gradientStops && layer.gradientStops.length >= 2
        ? layer.gradientStops
        : [
            { pos: 0, color: layer.colorHex || '#F59E0B' },
            { pos: 100, color: layer.secondaryColorHex || '#FDE68A' },
          ];
    const targetIds = layer.type === 'border' ? BORDER_LED_IDS : layer.ledIds;

    for (const id of targetIds) {
      const coord = LED_COORDS.get(id) ?? { x: 0.5, y: 0.5 };
      let r = 0, g = 0, b = 0;
      let alpha = baseAlpha;

      switch (layer.type) {
        case 'static':
        case 'border': {
          [r, g, b] = hexToRgb(layer.colorHex);
          break;
        }
        case 'gradient': {
          [r, g, b] = sampleGradient(stops, coord.x);
          break;
        }
        case 'wave': {
          const rad = ((layer.angle ?? 0) * Math.PI) / 180;
          const proj = coord.x * Math.cos(rad) + coord.y * Math.sin(rad);
          const scale = 100 / Math.max(20, layer.width ?? 100);
          [r, g, b] = sampleGradient(stops, proj * scale - timeSec * speed * 0.55);
          break;
        }
        case 'wheel': {
          const ang = Math.atan2(coord.y - 0.5, coord.x - 0.5) / (2 * Math.PI) + 0.5;
          const dir = layer.clockwise === false ? -1 : 1;
          [r, g, b] = sampleGradient(stops, ang + dir * timeSec * speed * 0.35);
          break;
        }
        case 'spectrum': {
          [r, g, b] = hslToRgb(timeSec * speed * 45, 1, 0.5);
          break;
        }
        case 'breathing': {
          const phase = (Math.sin(timeSec * speed * 2.2) + 1) / 2;
          if (layer.randomColor) {
            [r, g, b] = hslToRgb(Math.floor(timeSec * speed * 0.35) * 67, 1, 0.5);
          } else {
            const [r1, g1, b1] = hexToRgb(layer.colorHex);
            [r, g, b] = [r1, g1, b1];
          }
          alpha = baseAlpha * (0.12 + 0.88 * phase);
          break;
        }
        case 'fire': {
          const flicker =
            0.5 +
            0.3 * Math.sin(timeSec * speed * 7 + coord.x * 11 + coord.y * 5) +
            0.2 * Math.cos(timeSec * speed * 11.3 + id * 1.7);
          const heat = Math.max(0, Math.min(1, (1 - coord.y) * 0.65 + flicker * 0.5));
          const fireStops =
            layer.gradientStops && layer.gradientStops.length >= 2
              ? layer.gradientStops
              : STUDIO_GRADIENT_PRESETS[2].stops;
          [r, g, b] = sampleGradient(fireStops, heat);
          break;
        }
        case 'starlight': {
          const twinkle = Math.sin(timeSec * speed * 3.5 + id * 37.3);
          const bright = twinkle > 0.65 ? (twinkle - 0.65) / 0.35 : 0;
          [r, g, b] = hexToRgb(layer.colorHex);
          alpha = baseAlpha * bright;
          break;
        }
        case 'reactive': {
          // Simulates individual keys lighting up one by one and fading out (matches hardware mode 2)
          const demoSeq = [34, 49, 50, 51, 35, 36, 52, 53, 39, 40, 56, 57, 58, 70, 71, 83];
          const step = Math.floor(timeSec * speed * 2.5);
          const frac = (timeSec * speed * 2.5) % 1;
          let glow = 0;
          for (let k = 0; k < 3; k++) {
            const activeId = demoSeq[(step - k + demoSeq.length * 10) % demoSeq.length];
            if (id === activeId) {
              glow = Math.max(glow, Math.max(0, 1 - (k + frac) * 0.45));
            }
          }
          [r, g, b] = hexToRgb(layer.colorHex);
          alpha = baseAlpha * glow;
          break;
        }
        case 'ripple': {
          const pulse = Math.max(
            0,
            Math.sin(timeSec * speed * 3 - Math.hypot(coord.x - 0.5, coord.y - 0.5) * 8),
          );
          [r, g, b] = hexToRgb(layer.colorHex);
          alpha = baseAlpha * (0.1 + 0.9 * pulse);
          break;
        }
      }

      const prev = map.get(id) ?? { ledId: id, red: 0, green: 0, blue: 0 };
      map.set(id, {
        ledId: id,
        red: Math.round(prev.red * (1 - alpha) + r * alpha),
        green: Math.round(prev.green * (1 - alpha) + g * alpha),
        blue: Math.round(prev.blue * (1 - alpha) + b * alpha),
      });
    }
  }
  return map;
}

export function composeChromaLayers(layers: ChromaLayer[]): Map<number, CustomLedKey> {
  return evaluateChromaFrame(layers, 0);
}

/**
 * Maps an animated RGB Studio layer to the AK820 Pro's native 60fps hardware effect.
 * Returns null if all visible layers are static/per-key (so mode=128 per-key table should be used).
 */
export function resolveNativeEffectFromLayers(
  layers: ChromaLayer[],
  baseEffect: LedEffectState,
): LedEffectState | null {
  const visible = layers.filter((l) => l.visible && l.ledIds.length > 0);
  // Find the topmost animated layer
  const anim = [...visible]
    .reverse()
    .find((l) => l.type !== 'static' && l.type !== 'gradient' && l.type !== 'border');
  if (!anim) return null;

  // Firmware expects 1..6 for both speed and brightness (internally subtracts 1)
  const speed = Math.max(1, Math.min(6, Math.round(((anim.speed ?? 5) / 10) * 5) + 1));
  const brightness = Math.max(1, Math.min(6, baseEffect.brightness > 0 ? baseEffect.brightness : 6));

  const usesGradient = anim.type === 'wave' || anim.type === 'wheel' || anim.type === 'fire';
  const stops =
    usesGradient && anim.gradientStops && anim.gradientStops.length >= 2
      ? anim.gradientStops
      : null;

  let primaryHex = anim.colorHex || '#F59E0B';
  if (stops) {
    let bestStop = stops[0];
    let bestLum = -1;
    for (const s of stops) {
      const [sr, sg, sb] = hexToRgb(s.color);
      const lum = sr + sg + sb;
      if (lum > bestLum) {
        bestLum = lum;
        bestStop = s;
      }
    }
    primaryHex = bestStop.color;
  }

  const [r, g, b] = hexToRgb(primaryHex);
  const isMultiColor =
    Boolean(anim.randomColor) ||
    (stops !== null && new Set(stops.map((s) => s.color.toUpperCase())).size >= 4);

  let mode = 11;
  let colorMode = 0;
  let direction = 0;

  switch (anim.type) {
    case 'wave': {
      const ang = ((anim.angle ?? 0) % 360 + 360) % 360;
      colorMode = isMultiColor ? 1 : 0;
      if ((ang >= 60 && ang <= 120) || (ang >= 240 && ang <= 300)) {
        // Vertical wave (mode 10: dir 3=top->bottom, 2=bottom->top)
        mode = 10;
        direction = ang >= 60 && ang <= 120 ? 3 : 2;
      } else if (
        (ang > 25 && ang < 60) ||
        (ang > 120 && ang < 155) ||
        (ang > 205 && ang < 240) ||
        (ang > 300 && ang < 335)
      ) {
        // Diagonal wave (mode 18)
        mode = 18;
        direction = ang > 90 && ang < 270 ? 1 : 0;
      } else {
        // Horizontal wave (mode 11: dir 0=L->R, 1=R->L)
        mode = 11;
        direction = ang > 90 && ang < 270 ? 1 : 0;
      }
      break;
    }
    case 'wheel': {
      mode = 12;
      colorMode = isMultiColor ? 1 : 0;
      direction = anim.clockwise === false ? 1 : 0;
      break;
    }
    case 'spectrum': {
      mode = 8;
      colorMode = 1;
      break;
    }
    case 'breathing': {
      mode = 7;
      colorMode = anim.randomColor ? 1 : 0;
      break;
    }
    case 'starlight': {
      mode = 4;
      colorMode = anim.randomColor ? 1 : 0;
      break;
    }
    case 'fire': {
      mode = 9; // Fountain / Flame flow in warm orange-red
      colorMode = 0;
      return {
        ...baseEffect,
        mode,
        red: r || 255,
        green: g || 70,
        blue: b || 0,
        colorMode,
        brightness,
        speed,
        direction: 0,
      };
    }
    case 'reactive': {
      mode = 2;
      colorMode = anim.randomColor ? 1 : 0;
      break;
    }
    case 'ripple': {
      mode = 15;
      colorMode = anim.randomColor ? 1 : 0;
      break;
    }
  }

  return {
    ...baseEffect,
    mode,
    red: r,
    green: g,
    blue: b,
    colorMode,
    brightness,
    speed,
    direction,
  };
}

export function chromaMapToArray(map: Map<number, CustomLedKey>): CustomLedKey[] {
  const out: CustomLedKey[] = [];
  for (let i = 0; i < 128; i++) {
    out.push(map.get(i) ?? { ledId: i, red: 0, green: 0, blue: 0 });
  }
  return out;
}

/**
 * Evaluates a real-time 1:1 preview frame for any native AK820 Pro hardware effect (mode 1..19).
 */
export function evaluateNativeEffectFrame(
  effect: LedEffectState,
  timeSec: number,
  customLeds?: Map<number, CustomLedKey>,
): Map<number, CustomLedKey> {
  const map = new Map<number, CustomLedKey>();
  if (!effect || effect.brightness <= 0 || effect.mode === 0) {
    for (const id of ALL_LED_IDS) map.set(id, { ledId: id, red: 0, green: 0, blue: 0 });
    return map;
  }
  if (effect.mode === 128 && customLeds) {
    return customLeds;
  }

  const brightScale = Math.max(0.25, Math.min(1, effect.brightness / 6));
  const spd = Math.max(1, effect.speed || 3) * 0.45;
  const dir = effect.direction === 1 || effect.direction === 2 ? -1 : 1;
  const rainbow = effect.colorMode === 1 || effect.mode === 8 || effect.mode === 6;

  for (const id of ALL_LED_IDS) {
    const coord = LED_COORDS.get(id) ?? { x: 0.5, y: 0.5 };
    let r = effect.red;
    let g = effect.green;
    let b = effect.blue;
    let mult = 1;

    switch (effect.mode) {
      case 1: // Static
        break;
      case 7: // Breathing
        mult = 0.12 + 0.88 * ((Math.sin(timeSec * spd * 1.8) + 1) / 2);
        if (rainbow) [r, g, b] = hslToRgb(timeSec * 35, 1, 0.5);
        break;
      case 8: // Spectrum cycling
        [r, g, b] = hslToRgb(timeSec * spd * 50, 1, 0.5);
        break;
      case 11: // Horizontal wave
      case 16: // Flow
        if (rainbow) {
          [r, g, b] = hslToRgb((coord.x * 360 - dir * timeSec * spd * 140) % 360, 1, 0.5);
        } else {
          mult = 0.2 + 0.8 * ((Math.sin((coord.x * 6.28 - dir * timeSec * spd * 2.5)) + 1) / 2);
        }
        break;
      case 10: // Vertical wave
        if (rainbow) {
          [r, g, b] = hslToRgb((coord.y * 360 - dir * timeSec * spd * 140) % 360, 1, 0.5);
        } else {
          mult = 0.2 + 0.8 * ((Math.sin((coord.y * 6.28 - dir * timeSec * spd * 2.5)) + 1) / 2);
        }
        break;
      case 12: { // Wheel
        const ang = (Math.atan2(coord.y - 0.5, coord.x - 0.5) / (2 * Math.PI) + 0.5) * 360;
        if (rainbow) [r, g, b] = hslToRgb(ang + dir * timeSec * spd * 120, 1, 0.5);
        else mult = 0.25 + 0.75 * ((Math.sin((ang * Math.PI) / 180 + dir * timeSec * spd * 2.5) + 1) / 2);
        break;
      }
      case 18: { // Diagonal wave/rain
        const diag = (coord.x + coord.y) * 0.5;
        if (rainbow) [r, g, b] = hslToRgb(diag * 360 - dir * timeSec * spd * 140, 1, 0.5);
        else mult = 0.2 + 0.8 * ((Math.sin(diag * 8 - dir * timeSec * spd * 3) + 1) / 2);
        break;
      }
      case 4: // Starlight
      case 5: { // Snow
        const tw = Math.sin(timeSec * spd * 3 + id * 31.7);
        mult = tw > 0.55 ? (tw - 0.55) / 0.45 : 0.08;
        if (rainbow) [r, g, b] = hslToRgb((id * 29 + timeSec * 40) % 360, 1, 0.5);
        break;
      }
      case 9: { // Fountain / Fire
        const d = Math.abs(coord.x - 0.5) * 2;
        if (rainbow) [r, g, b] = hslToRgb(d * 240 - timeSec * spd * 140, 1, 0.5);
        else mult = 0.25 + 0.75 * ((Math.sin(d * 6 - timeSec * spd * 3) + 1) / 2);
        break;
      }
      case 2: { // Reactive: single key lights up and fades out
        const demoSeq = [34, 49, 50, 51, 35, 36, 52, 53, 39, 40, 56, 57, 58, 70, 71, 83];
        const step = Math.floor(timeSec * spd * 2.2);
        const frac = (timeSec * spd * 2.2) % 1;
        mult = 0;
        for (let k = 0; k < 3; k++) {
          const activeId = demoSeq[(step - k + demoSeq.length * 10) % demoSeq.length];
          if (id === activeId) {
            mult = Math.max(mult, Math.max(0, 1 - (k + frac) * 0.45));
          }
        }
        if (rainbow) [r, g, b] = hslToRgb((step * 47 + id * 13) % 360, 1, 0.5);
        break;
      }
      case 13: { // Lightning: horizontal row flash
        const activeRowY = (Math.floor(timeSec * spd * 1.5) % 5) / 5;
        mult = Math.abs(coord.y - activeRowY) < 0.12 ? 0.95 : 0.04;
        if (rainbow) [r, g, b] = hslToRgb((timeSec * 80 + coord.x * 120) % 360, 1, 0.5);
        break;
      }
      case 14: { // Cross: row + column flash
        const cx = ((Math.floor(timeSec * spd * 1.4) * 3) % 10) / 10;
        const cy = (Math.floor(timeSec * spd * 1.4) % 5) / 5;
        mult = Math.abs(coord.x - cx) < 0.07 || Math.abs(coord.y - cy) < 0.12 ? 0.95 : 0.04;
        if (rainbow) [r, g, b] = hslToRgb((timeSec * 80 + id * 9) % 360, 1, 0.5);
        break;
      }
      case 15: { // Ripple: circular shockwave expanding around key
        const pulse = Math.max(0, Math.sin(timeSec * spd * 2.4 - Math.hypot(coord.x - 0.5, coord.y - 0.5) * 8));
        mult = 0.05 + 0.95 * pulse;
        if (rainbow) [r, g, b] = hslToRgb((timeSec * 60 + id * 7) % 360, 1, 0.5);
        break;
      }
      default:
        if (rainbow) [r, g, b] = hslToRgb((coord.x * 260 + timeSec * spd * 90) % 360, 1, 0.5);
        break;
    }

    map.set(id, {
      ledId: id,
      red: Math.round(r * mult * brightScale),
      green: Math.round(g * mult * brightScale),
      blue: Math.round(b * mult * brightScale),
    });
  }
  return map;
}
