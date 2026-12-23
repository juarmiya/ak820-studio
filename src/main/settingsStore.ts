import { app } from 'electron';
import fs from 'fs';
import path from 'path';
import { ALL_LED_IDS, ARROW_LED_IDS, WASD_LED_IDS } from '../shared/ak820Layout';
import { AppSettings, DeviceProfile } from '../shared/types';

const DEFAULT_PROFILES: DeviceProfile[] = [
  {
    id: 'profile-default',
    name: 'Predeterminado',
    effect: {
      mode: 11,
      red: 0,
      green: 255,
      blue: 217,
      secondaryRed: 0,
      secondaryGreen: 0,
      secondaryBlue: 0,
      colorMode: 0,
      brightness: 5,
      speed: 2,
      direction: 0,
      effectModeType: 0,
    },
    chromaLayers: [
      {
        id: 'layer-base',
        name: 'Base Ámbar',
        visible: true,
        type: 'static',
        colorHex: '#F59E0B',
        opacity: 100,
        ledIds: ALL_LED_IDS,
      },
      {
        id: 'layer-wasd',
        name: 'Zona WASD',
        visible: true,
        type: 'static',
        colorHex: '#00FFD9',
        opacity: 100,
        ledIds: WASD_LED_IDS,
      },
    ],
    gameMode: {
      isDisableWinKey: false,
      isDisableAltTab: false,
      isDisableAltF4: false,
      fnSwitch: 0,
      sleepTime: 5,
      keyDelay: 5,
      reportRate: 0,
      systemMode: 0,
      tftDisplayTime: 0,
      nkroSwitch: 1,
      powerMode: 0,
    },
  },
  {
    id: 'profile-fps',
    name: 'Gaming FPS',
    effect: {
      mode: 128,
      red: 245,
      green: 158,
      blue: 11,
      secondaryRed: 0,
      secondaryGreen: 0,
      secondaryBlue: 0,
      colorMode: 0,
      brightness: 5,
      speed: 3,
      direction: 0,
      effectModeType: 0,
    },
    chromaLayers: [
      {
        id: 'layer-fps-bg',
        name: 'Fondo Suave',
        visible: true,
        type: 'static',
        colorHex: '#3B2305',
        opacity: 100,
        ledIds: ALL_LED_IDS,
      },
      {
        id: 'layer-fps-wasd',
        name: 'WASD Destacado',
        visible: true,
        type: 'static',
        colorHex: '#F59E0B',
        opacity: 100,
        ledIds: WASD_LED_IDS,
      },
      {
        id: 'layer-fps-arrows',
        name: 'Flechas',
        visible: true,
        type: 'static',
        colorHex: '#FF1E38',
        opacity: 100,
        ledIds: ARROW_LED_IDS,
      },
    ],
    gameMode: {
      isDisableWinKey: true,
      isDisableAltTab: false,
      isDisableAltF4: false,
      fnSwitch: 0,
      sleepTime: 10,
      keyDelay: 1,
      reportRate: 0,
      systemMode: 0,
      tftDisplayTime: 0,
      nkroSwitch: 1,
      powerMode: 0,
    },
  },
];

const DEFAULT_SETTINGS: AppSettings = {
  autoSyncClock: true,
  autoSendMetrics: false,
  metricsIntervalSec: 5,
  minimizeToTray: true,
  linkedGamesEnabled: true,
  defaultProfileId: 'profile-default',
  activeProfileId: 'profile-default',
  profiles: DEFAULT_PROFILES,
  linkedGames: [],
  presets: [
    {
      id: 'amber-classic',
      name: 'Ámbar Clásico',
      effect: {
        mode: 1,
        red: 245,
        green: 158,
        blue: 11,
        secondaryRed: 0,
        secondaryGreen: 0,
        secondaryBlue: 0,
        colorMode: 0,
        brightness: 5,
        speed: 3,
        direction: 0,
        effectModeType: 0,
      },
    },
    {
      id: 'ak820-turquoise',
      name: 'Onda Turquesa',
      effect: {
        mode: 11,
        red: 0,
        green: 255,
        blue: 217,
        secondaryRed: 0,
        secondaryGreen: 0,
        secondaryBlue: 0,
        colorMode: 0,
        brightness: 5,
        speed: 2,
        direction: 0,
        effectModeType: 0,
      },
    },
    {
      id: 'rgb-spectrum',
      name: 'Espectro RGB',
      effect: {
        mode: 8,
        red: 245,
        green: 158,
        blue: 11,
        secondaryRed: 0,
        secondaryGreen: 0,
        secondaryBlue: 0,
        colorMode: 1,
        brightness: 5,
        speed: 3,
        direction: 0,
        effectModeType: 0,
      },
    },
  ],
};

function getSettingsPath(): string {
  return path.join(app.getPath('userData'), 'ak820-studio-settings.json');
}

export function loadSettings(): AppSettings {
  try {
    const file = getSettingsPath();
    if (fs.existsSync(file)) {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf-8'));
      const validProfiles =
        Array.isArray(parsed.profiles) &&
        parsed.profiles.length > 0 &&
        typeof parsed.profiles[0] === 'object'
          ? parsed.profiles
          : DEFAULT_PROFILES;

      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        profiles: validProfiles,
        activeProfileId: validProfiles.some((p: DeviceProfile) => p.id === parsed.activeProfileId)
          ? parsed.activeProfileId
          : validProfiles[0].id,
        defaultProfileId: validProfiles.some((p: DeviceProfile) => p.id === parsed.defaultProfileId)
          ? parsed.defaultProfileId
          : validProfiles[0].id,
        linkedGames: Array.isArray(parsed.linkedGames) ? parsed.linkedGames : [],
      };
    }
  } catch (err) {
    console.warn('[Settings] Failed to read settings:', err);
  }
  return { ...DEFAULT_SETTINGS };
}

export function saveSettings(settings: AppSettings): AppSettings {
  try {
    const file = getSettingsPath();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(settings, null, 2), 'utf-8');
  } catch (err) {
    console.error('[Settings] Failed to write settings:', err);
  }
  return settings;
}
