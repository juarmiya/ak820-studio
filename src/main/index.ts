import { app, BrowserWindow, dialog, ipcMain, Menu, nativeImage, Notification, Tray } from 'electron';
import fs from 'fs';
import path from 'path';
import { Ak820Driver } from './hid/ak820Driver';
import { GameWatcher, getRunningExeNames } from './gameWatcher';
import { loadSettings, saveSettings } from './settingsStore';
import { readSystemMetrics } from './systemMetrics';
import {
  AppSettings,
  ChromaLayer,
  CustomLedKey,
  DeviceProfile,
  GameModeState,
  KeyBindingEntry,
  LedEffectState,
  MacroDef,
  SystemMetrics,
  TftUploadPayload,
} from '../shared/types';
import { chromaMapToArray, evaluateChromaFrame } from '../shared/chromaComposer';

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let isQuitting = false;
let pollTimer: NodeJS.Timeout | null = null;
let pollBusy = false;
let uploadingTft = false;
let lowBatteryNotified = false;
let metricsTimer: NodeJS.Timeout | null = null;
let metricsBusy = false;
let streamTimer: NodeJS.Timeout | null = null;
let streamActive = false;
let streamLayers: ChromaLayer[] = [];
let streamStartMs = 0;
let streamBusy = false;

function safeSend(channel: string, payload: unknown): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, payload);
  }
}

const driver = new Ak820Driver();
const gameWatcher = new GameWatcher();
let settings: AppSettings;

function getIconPath(): string {
  const devPath = path.join(__dirname, '..', '..', 'assets', 'icon.png');
  return devPath;
}

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1080,
    minHeight: 700,
    frame: false,
    backgroundColor: '#0B0B0B',
    icon: getIconPath(),
    title: 'AK820 Studio',
    webPreferences: {
      preload: path.join(__dirname, '..', 'preload', 'index.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', '..', 'dist', 'index.html'));
  }

  mainWindow.on('close', (e) => {
    if (!isQuitting && settings.minimizeToTray) {
      e.preventDefault();
      mainWindow?.hide();
    }
  });
}

function updateTrayMenu(): void {
  if (!tray) return;
  const info = driver.getCachedInfo();
  const statusLabel = info.connected
    ? `AK820 Pro (${info.connectionType}) · Batería ${info.batteryLevel}%`
    : 'AK820 Pro · Desconectado';

  const profileSubmenu = (settings?.profiles || []).map((p) => ({
    label: p.name,
    type: 'radio' as const,
    checked: p.id === settings.activeProfileId,
    click: () => {
      safeSend('games:autoSwitch', { profileId: p.id, gameName: null });
    },
  }));

  tray.setToolTip(`AK820 Studio — ${statusLabel}`);
  const menu = Menu.buildFromTemplate([
    { label: statusLabel, enabled: false },
    { type: 'separator' },
    {
      label: 'Abrir AK820 Studio',
      click: () => {
        mainWindow?.show();
        mainWindow?.focus();
      },
    },
    {
      label: 'Perfiles',
      submenu: profileSubmenu.length > 0 ? profileSubmenu : [{ label: 'Sin perfiles', enabled: false }],
    },
    {
      label: 'Sincronizar hora TFT',
      enabled: info.connected,
      click: () => {
        void driver.syncTftClock();
      },
    },
    { type: 'separator' },
    {
      label: 'Salir',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(menu);
}

function createTray(): void {
  const icon = nativeImage.createFromPath(getIconPath()).resize({ width: 16, height: 16 });
  tray = new Tray(icon);
  tray.on('double-click', () => {
    mainWindow?.show();
    mainWindow?.focus();
  });
  updateTrayMenu();
}

async function pollDevice(): Promise<void> {
  if (streamActive || pollBusy || uploadingTft) return;
  pollBusy = true;
  try {
    const wasConnected = driver.getCachedInfo().connected;
    const info = await driver.connectAndReadInfo();
    safeSend('device:update', info);
    updateTrayMenu();

    if (!wasConnected && info.connected && settings.autoSyncClock) {
      await driver.syncTftClock();
    }

    // Low battery Windows notification (once per discharge cycle when <= 15%)
    if (info.connected) {
      if (info.chargeStatus === 1 || info.batteryLevel > 25) {
        lowBatteryNotified = false;
      } else if (info.batteryLevel > 0 && info.batteryLevel <= 15 && !lowBatteryNotified) {
        lowBatteryNotified = true;
        if (Notification.isSupported()) {
          new Notification({
            title: 'Ajazz AK820 Pro — Batería baja',
            body: `Queda un ${info.batteryLevel}% de batería. Conecta el cable USB-C para cargarlo.`,
            icon: getIconPath(),
          }).show();
        }
      }
    }
  } finally {
    pollBusy = false;
  }
}

function restartMetricsTimer(): void {
  if (metricsTimer) {
    clearInterval(metricsTimer);
    metricsTimer = null;
  }
  // Disabled for AK820 Pro v1.16: CMD 52 only controls TFT clock/date on this firmware.
}

function stopLiveStreamLoop(): void {
  streamActive = false;
  if (streamTimer) {
    clearInterval(streamTimer);
    streamTimer = null;
  }
}

function startLiveStreamLoop(layers: ChromaLayer[]): boolean {
  if (!driver.getCachedInfo().connected) return false;
  streamLayers = layers;
  streamActive = true;
  streamStartMs = Date.now();
  if (streamTimer) clearInterval(streamTimer);

  const intervalMs = driver.getCachedInfo().connectionType === 'USB' ? 50 : 140;
  streamTimer = setInterval(async () => {
    if (!streamActive || streamBusy) return;
    streamBusy = true;
    try {
      const t = (Date.now() - streamStartMs) / 1000;
      const frame = evaluateChromaFrame(streamLayers, t);
      await driver.streamLiveFrame(chromaMapToArray(frame));
    } finally {
      streamBusy = false;
    }
  }, intervalMs);
  return true;
}

function registerIpc(): void {
  ipcMain.handle('window:minimize', () => mainWindow?.minimize());
  ipcMain.handle('window:maximize', () => {
    if (!mainWindow) return;
    if (mainWindow.isMaximized()) mainWindow.unmaximize();
    else mainWindow.maximize();
  });
  ipcMain.handle('window:close', () => {
    if (settings.minimizeToTray) {
      mainWindow?.hide();
    } else {
      isQuitting = true;
      app.quit();
    }
  });
  ipcMain.handle('window:hideToTray', () => mainWindow?.hide());

  ipcMain.handle('device:getStatus', async () => {
    const info = await driver.connectAndReadInfo();
    updateTrayMenu();
    return info;
  });
  ipcMain.handle('device:reconnect', async () => {
    const info = await driver.reconnect();
    safeSend('device:update', info);
    updateTrayMenu();
    return info;
  });

  ipcMain.handle('lighting:getEffect', () => driver.getLedEffect());
  ipcMain.handle('lighting:setEffect', (_e, eff: LedEffectState) => {
    stopLiveStreamLoop();
    return driver.setLedEffect(eff);
  });
  ipcMain.handle('lighting:getCustom', () => driver.getCustomLedData());
  ipcMain.handle('lighting:setCustom', (_e, leds: CustomLedKey[]) => {
    stopLiveStreamLoop();
    return driver.setCustomLedData(leds);
  });
  ipcMain.handle('lighting:startStream', (_e, layers: ChromaLayer[]) => startLiveStreamLoop(layers));
  ipcMain.handle('lighting:updateStreamLayers', (_e, layers: ChromaLayer[]) => {
    streamLayers = layers;
  });
  ipcMain.handle('lighting:stopStream', () => {
    stopLiveStreamLoop();
  });
  ipcMain.handle('lighting:getStreamState', () => streamActive);

  ipcMain.handle('keyboard:getGameMode', () => driver.getGameMode());
  ipcMain.handle('keyboard:setGameMode', (_e, state: GameModeState) => driver.setGameMode(state));
  ipcMain.handle('keyboard:setProfile', async () => true);
  ipcMain.handle('keyboard:getKeyMatrix', (_e, fnLayer?: boolean) => driver.getKeyMatrix(Boolean(fnLayer)));
  ipcMain.handle('keyboard:setKeyMatrix', (_e, entries: KeyBindingEntry[], fnLayer?: boolean) =>
    driver.setKeyMatrix(entries, Boolean(fnLayer)),
  );
  ipcMain.handle('keyboard:getMacros', () => driver.getMacros());
  ipcMain.handle('keyboard:setMacros', (_e, macros: MacroDef[]) => driver.setMacros(macros));

  ipcMain.handle('tft:syncClock', () => driver.syncTftClock());
  ipcMain.handle('tft:setPage', (_e, page: number) => driver.setTftScreenPage(page));
  ipcMain.handle('tft:setBuiltIn', (_e, index: number) => driver.setTftBuiltInIndex(index));
  ipcMain.handle('tft:sendSystemInfo', async (_e, metrics?: SystemMetrics) => {
    const m = metrics ?? (await readSystemMetrics());
    return driver.sendTftSystemInfo(m);
  });
  ipcMain.handle('tft:uploadAnimation', async (_e, payload: TftUploadPayload) => {
    uploadingTft = true;
    let prevGameMode: GameModeState | null = null;
    try {
      // Prevent keyboard from entering wireless sleep mid-transfer
      prevGameMode = await driver.getGameMode();
      if (prevGameMode && prevGameMode.sleepTime !== 0) {
        await driver.setGameMode({ ...prevGameMode, sleepTime: 0 });
      }

      const ok = await driver.uploadTftAnimation(payload, (percent) => {
        safeSend('tft:progress', percent);
      });
      if (ok) {
        // Switch TFT screen to User GIF page automatically so the user sees it right away
        await driver.setTftScreenPage(1);
      }
      return ok;
    } finally {
      // Always restore the user's original wireless sleep timer
      if (prevGameMode && prevGameMode.sleepTime !== 0) {
        await driver.setGameMode(prevGameMode).catch(() => undefined);
      }
      uploadingTft = false;
    }
  });

  ipcMain.handle('system:getMetrics', () => readSystemMetrics());
  ipcMain.handle('settings:get', () => settings);
  ipcMain.handle('settings:save', (_e, next: AppSettings) => {
    const metricsChanged =
      settings.autoSendMetrics !== next.autoSendMetrics ||
      settings.metricsIntervalSec !== next.metricsIntervalSec;
    settings = saveSettings(next);
    updateTrayMenu();
    if (metricsChanged) restartMetricsTimer();
    return settings;
  });

  ipcMain.handle('games:pickExecutable', async () => {
    const res = await dialog.showOpenDialog({
      title: 'Seleccionar ejecutable de juego o aplicación',
      filters: [{ name: 'Ejecutables (*.exe)', extensions: ['exe'] }],
      properties: ['openFile'],
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    const exePath = res.filePaths[0];
    const exeName = path.basename(exePath);
    const name = exeName.replace(/\.exe$/i, '');
    return { name, exeName, exePath };
  });

  ipcMain.handle('games:listRunning', () => getRunningExeNames());

  ipcMain.handle('profile:export', async (_e, profile: DeviceProfile) => {
    const res = await dialog.showSaveDialog({
      title: 'Exportar perfil de AK820 Studio',
      defaultPath: `${profile.name.replace(/[^a-zA-Z0-9_-]/g, '_')}.json`,
      filters: [{ name: 'Perfil AK820 Studio (*.json)', extensions: ['json'] }],
    });
    if (res.canceled || !res.filePath) return false;
    fs.writeFileSync(res.filePath, JSON.stringify(profile, null, 2), 'utf-8');
    return true;
  });

  ipcMain.handle('profile:import', async () => {
    const res = await dialog.showOpenDialog({
      title: 'Importar perfil de AK820 Studio',
      filters: [{ name: 'Perfil AK820 Studio (*.json)', extensions: ['json'] }],
      properties: ['openFile'],
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    try {
      const parsed = JSON.parse(fs.readFileSync(res.filePaths[0], 'utf-8')) as DeviceProfile;
      if (!parsed.name || !parsed.effect) return null;
      return { ...parsed, id: `profile-${Date.now()}` };
    } catch {
      return null;
    }
  });
}

const singleLock = app.requestSingleInstanceLock();
if (!singleLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    settings = loadSettings();
    registerIpc();
    createWindow();
    createTray();

    void pollDevice();
    pollTimer = setInterval(() => {
      void pollDevice();
    }, 6000);

    restartMetricsTimer();

    gameWatcher.start(
      () => settings,
      (profileId, gameName) => {
        safeSend('games:autoSwitch', { profileId, gameName });
      },
    );
  });

  app.on('before-quit', () => {
    isQuitting = true;
    stopLiveStreamLoop();
    gameWatcher.stop();
    if (pollTimer) clearInterval(pollTimer);
    if (metricsTimer) clearInterval(metricsTimer);
    driver.dispose();
  });
}
