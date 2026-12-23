export interface HidKeyOption {
  name: string;
  code: number;
  category: 'letters' | 'numbers' | 'function' | 'modifiers' | 'navigation' | 'numpad';
}

export const HID_KEYS: HidKeyOption[] = [
  // Letters
  ...Array.from({ length: 26 }, (_, i) => ({
    name: String.fromCharCode(65 + i),
    code: 4 + i,
    category: 'letters' as const,
  })),
  // Numbers
  { name: '1', code: 30, category: 'numbers' },
  { name: '2', code: 31, category: 'numbers' },
  { name: '3', code: 32, category: 'numbers' },
  { name: '4', code: 33, category: 'numbers' },
  { name: '5', code: 34, category: 'numbers' },
  { name: '6', code: 35, category: 'numbers' },
  { name: '7', code: 36, category: 'numbers' },
  { name: '8', code: 37, category: 'numbers' },
  { name: '9', code: 38, category: 'numbers' },
  { name: '0', code: 39, category: 'numbers' },
  // Function
  ...Array.from({ length: 12 }, (_, i) => ({
    name: `F${i + 1}`,
    code: 58 + i,
    category: 'function' as const,
  })),
  // Navigation & Common
  { name: 'Enter', code: 40, category: 'navigation' },
  { name: 'Esc', code: 41, category: 'navigation' },
  { name: 'Backspace', code: 42, category: 'navigation' },
  { name: 'Tab', code: 43, category: 'navigation' },
  { name: 'Espacio', code: 44, category: 'navigation' },
  { name: 'Insert', code: 73, category: 'navigation' },
  { name: 'Home', code: 74, category: 'navigation' },
  { name: 'Page Up', code: 75, category: 'navigation' },
  { name: 'Delete', code: 76, category: 'navigation' },
  { name: 'End', code: 77, category: 'navigation' },
  { name: 'Page Down', code: 78, category: 'navigation' },
  { name: 'Flecha Derecha', code: 79, category: 'navigation' },
  { name: 'Flecha Izquierda', code: 80, category: 'navigation' },
  { name: 'Flecha Abajo', code: 81, category: 'navigation' },
  { name: 'Flecha Arriba', code: 82, category: 'navigation' },
  // Modifiers
  { name: 'Ctrl Izq', code: 224, category: 'modifiers' },
  { name: 'Shift Izq', code: 225, category: 'modifiers' },
  { name: 'Alt Izq', code: 226, category: 'modifiers' },
  { name: 'Win Izq', code: 227, category: 'modifiers' },
  { name: 'Ctrl Der', code: 228, category: 'modifiers' },
  { name: 'Shift Der', code: 229, category: 'modifiers' },
  { name: 'Alt Der', code: 230, category: 'modifiers' },
];

export const MOUSE_ACTIONS = [
  { name: 'Clic Izquierdo', param1: 1, value: 1 },
  { name: 'Clic Derecho', param1: 1, value: 2 },
  { name: 'Clic Central', param1: 1, value: 4 },
  { name: 'Botón Atrás', param1: 1, value: 8 },
  { name: 'Botón Adelante', param1: 1, value: 16 },
];

export const MULTIMEDIA_ACTIONS = [
  { name: 'Reproducir / Pausa', value: 0x00cd },
  { name: 'Pista Siguiente', value: 0x00b5 },
  { name: 'Pista Anterior', value: 0x00b6 },
  { name: 'Detener', value: 0x00b7 },
  { name: 'Subir Volumen', value: 0x00e9 },
  { name: 'Bajar Volumen', value: 0x00ea },
  { name: 'Silenciar', value: 0x00e2 },
  { name: 'Calculadora', value: 0x0192 },
  { name: 'Reproductor', value: 0x0183 },
];

export const CODE_TO_HID: Record<string, number> = {
  KeyA: 4, KeyB: 5, KeyC: 6, KeyD: 7, KeyE: 8, KeyF: 9, KeyG: 10, KeyH: 11,
  KeyI: 12, KeyJ: 13, KeyK: 14, KeyL: 15, KeyM: 16, KeyN: 17, KeyO: 18, KeyP: 19,
  KeyQ: 20, KeyR: 21, KeyS: 22, KeyT: 23, KeyU: 24, KeyV: 25, KeyW: 26, KeyX: 27,
  KeyY: 28, KeyZ: 29,
  Digit1: 30, Digit2: 31, Digit3: 32, Digit4: 33, Digit5: 34,
  Digit6: 35, Digit7: 36, Digit8: 37, Digit9: 38, Digit0: 39,
  Enter: 40, Escape: 41, Backspace: 42, Tab: 43, Space: 44,
  Minus: 45, Equal: 46, BracketLeft: 47, BracketRight: 48, Backslash: 49,
  Semicolon: 51, Quote: 52, Backquote: 53, Comma: 54, Period: 55, Slash: 56,
  CapsLock: 57,
  F1: 58, F2: 59, F3: 60, F4: 61, F5: 62, F6: 63,
  F7: 64, F8: 65, F9: 66, F10: 67, F11: 68, F12: 69,
  Insert: 73, Home: 74, PageUp: 75, Delete: 76, End: 77, PageDown: 78,
  ArrowRight: 79, ArrowLeft: 80, ArrowDown: 81, ArrowUp: 82,
  ControlLeft: 224, ShiftLeft: 225, AltLeft: 226, MetaLeft: 227,
  ControlRight: 228, ShiftRight: 229, AltRight: 230,
};

export function hidCodeToLabel(code: number): string {
  const found = HID_KEYS.find((k) => k.code === code);
  return found ? found.name : `HID 0x${code.toString(16).toUpperCase()}`;
}
