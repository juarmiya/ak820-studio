export type ConnectionType = '2.4G' | 'USB' | 'DISCONNECTED';

export interface DeviceInfo {
  connected: boolean;
  sleeping?: boolean;
  connectionType: ConnectionType;
  vid: number;
  pid: number;
  deviceVid: number;
  devicePid: number;
  version: string;
  workMode: number;
  batteryLevel: number;
  chargeStatus: number;
  currentProfile: number;
  tftMaxFrames: number;
  tftColorByteOrder: number;
  frameVersion: number;
  lightingVersion: number;
  productName: string;
  hidPath: string;
}

export interface LedEffectState {
  mode: number;
  red: number;
  green: number;
  blue: number;
  secondaryRed: number;
  secondaryGreen: number;
  secondaryBlue: number;
  colorMode: number; // 0 = custom single color, 1 = rainbow/multicolor
  brightness: number; // 0..5
  speed: number; // 1..5
  direction: number; // 0..1
  effectModeType: number;
}

export interface CustomLedKey {
  ledId: number;
  red: number;
  green: number;
  blue: number;
}

export interface GameModeState {
  isDisableWinKey: boolean;
  isDisableAltTab: boolean;
  isDisableAltF4: boolean;
  fnSwitch: number;
  sleepTime: number;
  keyDelay: number;
  reportRate: number;
  systemMode: number; // 0 = Windows, 1 = Mac
  tftDisplayTime: number;
  nkroSwitch: number;
  powerMode: number;
}

export interface SystemMetrics {
  cpuUsage: number;
  cpuTemp: number;
  gpuUsage: number;
  gpuTemp: number;
}

export interface TftUploadPayload {
  delays: number[];
  rgb565: number[];
}

export interface KeyBindingEntry {
  keyIndex: number;
  pageType: number;
  param1: number;
  param2: number;
  param3: number;
}

export interface MacroAction {
  isPress: boolean;
  actionType: number;
  keyCode: number;
  delay: number;
}

export interface MacroDef {
  macroId: number;
  name: string;
  actions: MacroAction[];
}

export type ChromaLayerType =
  | 'static'
  | 'breathing'
  | 'wave'
  | 'wheel'
  | 'spectrum'
  | 'starlight'
  | 'fire'
  | 'reactive'
  | 'ripple'
  | 'gradient'
  | 'border';

export interface GradientStop {
  pos: number; // 0..100
  color: string; // #RRGGBB
}

export interface ChromaLayer {
  id: string;
  name: string;
  visible: boolean;
  type: ChromaLayerType;
  colorHex: string;
  secondaryColorHex?: string;
  gradientStops?: GradientStop[];
  angle?: number; // 0..360 for wave
  width?: number; // 10..200 wave width
  speed?: number; // 1..10
  clockwise?: boolean; // for wheel
  randomColor?: boolean;
  opacity: number; // 10..100
  ledIds: number[];
}

export interface DeviceProfile {
  id: string;
  name: string;
  effect: LedEffectState;
  chromaLayers: ChromaLayer[];
  gameMode: GameModeState;
}

export interface LinkedGame {
  id: string;
  name: string;
  exeName: string;
  exePath?: string;
  profileId: string;
  enabled: boolean;
}

export interface LightingPreset {
  id: string;
  name: string;
  effect: LedEffectState;
  customLeds?: CustomLedKey[];
}

export interface AppSettings {
  autoSyncClock: boolean;
  autoSendMetrics: boolean;
  metricsIntervalSec: number;
  minimizeToTray: boolean;
  linkedGamesEnabled: boolean;
  defaultProfileId: string;
  activeProfileId: string;
  profiles: DeviceProfile[];
  linkedGames: LinkedGame[];
  presets: LightingPreset[];
}

export interface AutoProfileSwitchEvent {
  profileId: string;
  gameName: string | null;
}

export interface AjazzApi {
  windowMinimize: () => Promise<void>;
  windowMaximize: () => Promise<void>;
  windowClose: () => Promise<void>;
  windowHideToTray: () => Promise<void>;

  getDeviceStatus: () => Promise<DeviceInfo>;
  reconnectDevice: () => Promise<DeviceInfo>;
  onDeviceUpdate: (cb: (info: DeviceInfo) => void) => () => void;

  getLedEffect: () => Promise<LedEffectState | null>;
  setLedEffect: (effect: LedEffectState) => Promise<boolean>;
  getCustomLedData: () => Promise<CustomLedKey[] | null>;
  setCustomLedData: (leds: CustomLedKey[]) => Promise<boolean>;
  startLiveStream: (layers: ChromaLayer[]) => Promise<boolean>;
  updateLiveStreamLayers: (layers: ChromaLayer[]) => Promise<void>;
  stopLiveStream: () => Promise<void>;
  getLiveStreamState: () => Promise<boolean>;

  getGameMode: () => Promise<GameModeState | null>;
  setGameMode: (state: GameModeState) => Promise<boolean>;
  setProfile: (profileIndex: number) => Promise<boolean>;
  getKeyMatrix: (fnLayer?: boolean) => Promise<KeyBindingEntry[] | null>;
  setKeyMatrix: (entries: KeyBindingEntry[], fnLayer?: boolean) => Promise<boolean>;
  getMacros: () => Promise<MacroDef[] | null>;
  setMacros: (macros: MacroDef[]) => Promise<boolean>;

  syncTftClock: () => Promise<boolean>;
  setTftScreenPage: (page: number) => Promise<boolean>;
  setTftBuiltInIndex: (index: number) => Promise<boolean>;
  sendTftSystemInfo: (metrics?: SystemMetrics) => Promise<boolean>;
  uploadTftAnimation: (payload: TftUploadPayload) => Promise<boolean>;
  onTftProgress: (cb: (percent: number) => void) => () => void;

  // Linked games & Profile import/export
  pickExecutable: () => Promise<{ name: string; exeName: string; exePath: string } | null>;
  listRunningProcesses: () => Promise<string[]>;
  exportProfile: (profile: DeviceProfile) => Promise<boolean>;
  importProfile: () => Promise<DeviceProfile | null>;
  onAutoProfileSwitch: (cb: (ev: AutoProfileSwitchEvent) => void) => () => void;

  getSystemMetrics: () => Promise<SystemMetrics>;
  getSettings: () => Promise<AppSettings>;
  saveSettings: (settings: AppSettings) => Promise<AppSettings>;
}
