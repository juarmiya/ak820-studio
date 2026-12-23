export interface KeyDef {
  ledId: number;
  label: string;
  subLabel?: string;
  width?: number; // in key units (default 1)
  gapBefore?: number; // gap before this key in units
  isKnob?: boolean;
  isTft?: boolean;
  isIsoEnterTop?: boolean;
  isIsoEnterSpacer?: boolean;
}

// Exact 82-key ISO Spanish (ES) LED IDs for AJAZZ AK820 Pro (PID 0x800A / 0xFEFE)
// Verified from official vendor layout: Ñ=58, ´=59, Ç=97, <>=98, Enter=76
export const AK820_ROWS: KeyDef[][] = [
  // Row 0: Function row + Del + Knob (14 keys + Knob)
  [
    { ledId: 0, label: 'ESC' },
    { ledId: 1, label: 'F1', gapBefore: 0.45 },
    { ledId: 2, label: 'F2' },
    { ledId: 3, label: 'F3' },
    { ledId: 4, label: 'F4' },
    { ledId: 5, label: 'F5', gapBefore: 0.35 },
    { ledId: 6, label: 'F6' },
    { ledId: 7, label: 'F7' },
    { ledId: 8, label: 'F8' },
    { ledId: 9, label: 'F9', gapBefore: 0.35 },
    { ledId: 10, label: 'F10' },
    { ledId: 11, label: 'F11' },
    { ledId: 12, label: 'F12' },
    { ledId: 106, label: 'SUPR', gapBefore: 0.35 },
    { ledId: -1, label: 'KNOB', width: 1.1, gapBefore: 0.25, isKnob: true },
  ],
  // Row 1: Numbers ISO ES (15 keys)
  [
    { ledId: 16, label: 'º' },
    { ledId: 17, label: '1' },
    { ledId: 18, label: '2' },
    { ledId: 19, label: '3' },
    { ledId: 20, label: '4' },
    { ledId: 21, label: '5' },
    { ledId: 22, label: '6' },
    { ledId: 23, label: '7' },
    { ledId: 24, label: '8' },
    { ledId: 25, label: '9' },
    { ledId: 26, label: '0' },
    { ledId: 27, label: "'" },
    { ledId: 28, label: '¡' },
    { ledId: 92, label: 'BORRAR', width: 2 },
    { ledId: 107, label: 'FIN', gapBefore: 0.3 },
  ],
  // Row 2: QWERTY ISO ES + Enter ISO (15 keys)
  [
    { ledId: 32, label: 'TAB', width: 1.5 },
    { ledId: 33, label: 'Q' },
    { ledId: 34, label: 'W' },
    { ledId: 35, label: 'E' },
    { ledId: 36, label: 'R' },
    { ledId: 37, label: 'T' },
    { ledId: 38, label: 'Y' },
    { ledId: 39, label: 'U' },
    { ledId: 40, label: 'I' },
    { ledId: 41, label: 'O' },
    { ledId: 42, label: 'P' },
    { ledId: 43, label: '`' },
    { ledId: 44, label: '+' },
    { ledId: 76, label: 'ENTER', width: 1.5, isIsoEnterTop: true },
    { ledId: 105, label: 'REPÁG', gapBefore: 0.3 },
  ],
  // Row 3: ASDF + Ñ + ´ + Ç ISO ES (14 keys + ISO Enter bottom)
  [
    { ledId: 48, label: 'MAYÚS', width: 1.75 },
    { ledId: 49, label: 'A' },
    { ledId: 50, label: 'S' },
    { ledId: 51, label: 'D' },
    { ledId: 52, label: 'F' },
    { ledId: 53, label: 'G' },
    { ledId: 54, label: 'H' },
    { ledId: 55, label: 'J' },
    { ledId: 56, label: 'K' },
    { ledId: 57, label: 'L' },
    { ledId: 58, label: 'Ñ' },
    { ledId: 59, label: '´' },
    { ledId: 97, label: 'Ç' },
    { ledId: -3, label: '', width: 1.25, isIsoEnterSpacer: true },
    { ledId: 108, label: 'AVPÁG', gapBefore: 0.3 },
  ],
  // Row 4: Short L-Shift + < > + ZXCV + Up + TFT (14 keys + TFT)
  [
    { ledId: 64, label: 'SHIFT', width: 1.25 },
    { ledId: 98, label: '< >' },
    { ledId: 65, label: 'Z' },
    { ledId: 66, label: 'X' },
    { ledId: 67, label: 'C' },
    { ledId: 68, label: 'V' },
    { ledId: 69, label: 'B' },
    { ledId: 70, label: 'N' },
    { ledId: 71, label: 'M' },
    { ledId: 72, label: ',' },
    { ledId: 73, label: '.' },
    { ledId: 74, label: '-' },
    { ledId: 75, label: 'SHIFT', width: 1.75 },
    { ledId: 90, label: '↑', gapBefore: 0.35 },
    { ledId: -2, label: 'TFT', width: 1.15, gapBefore: 0.25, isTft: true },
  ],
  // Row 5: Bottom row + Arrows (10 keys)
  [
    { ledId: 80, label: 'CTRL', width: 1.25 },
    { ledId: 81, label: 'WIN', width: 1.25 },
    { ledId: 82, label: 'ALT', width: 1.25 },
    { ledId: 83, label: 'ESPACIO', width: 6.25 },
    { ledId: 84, label: 'ALT GR', width: 1 },
    { ledId: 85, label: 'FN', width: 1 },
    { ledId: 87, label: 'CTRL', width: 1 },
    { ledId: 88, label: '←', gapBefore: 0.35 },
    { ledId: 89, label: '↓' },
    { ledId: 91, label: '→' },
  ],
];

export const ALL_LED_IDS: number[] = AK820_ROWS.flat()
  .filter((k) => k.ledId >= 0)
  .map((k) => k.ledId);

export const WASD_LED_IDS = [34, 49, 50, 51];
export const ARROW_LED_IDS = [90, 88, 89, 91];
export const FROW_LED_IDS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
