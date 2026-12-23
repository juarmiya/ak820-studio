import { contextBridge, ipcRenderer } from 'electron';
import {
  AjazzApi,
  AppSettings,
  AutoProfileSwitchEvent,
  ChromaLayer,
  CustomLedKey,
  DeviceInfo,
  DeviceProfile,
  GameModeState,
  KeyBindingEntry,
  LedEffectState,
  MacroDef,
  SystemMetrics,
  TftUploadPayload,
} from '../shared/types';

const api: AjazzApi = {
  windowMinimize: () => ipcRenderer.invoke('window:minimize'),
  windowMaximize: () => ipcRenderer.invoke('window:maximize'),
  windowClose: () => ipcRenderer.invoke('window:close'),
  windowHideToTray: () => ipcRenderer.invoke('window:hideToTray'),

  getDeviceStatus: () => ipcRenderer.invoke('device:getStatus'),
  reconnectDevice: () => ipcRenderer.invoke('device:reconnect'),
  onDeviceUpdate: (cb: (info: DeviceInfo) => void) => {
    const listener = (_: unknown, info: DeviceInfo) => cb(info);
    ipcRenderer.on('device:update', listener);
    return () => ipcRenderer.removeListener('device:update', listener);
  },

  getLedEffect: () => ipcRenderer.invoke('lighting:getEffect'),
  setLedEffect: (effect: LedEffectState) => ipcRenderer.invoke('lighting:setEffect', effect),
  getCustomLedData: () => ipcRenderer.invoke('lighting:getCustom'),
  setCustomLedData: (leds: CustomLedKey[]) => ipcRenderer.invoke('lighting:setCustom', leds),
  startLiveStream: (layers: ChromaLayer[]) => ipcRenderer.invoke('lighting:startStream', layers),
  updateLiveStreamLayers: (layers: ChromaLayer[]) =>
    ipcRenderer.invoke('lighting:updateStreamLayers', layers),
  stopLiveStream: () => ipcRenderer.invoke('lighting:stopStream'),
  getLiveStreamState: () => ipcRenderer.invoke('lighting:getStreamState'),

  getGameMode: () => ipcRenderer.invoke('keyboard:getGameMode'),
  setGameMode: (state: GameModeState) => ipcRenderer.invoke('keyboard:setGameMode', state),
  setProfile: (profileIndex: number) => ipcRenderer.invoke('keyboard:setProfile', profileIndex),
  getKeyMatrix: (fnLayer?: boolean) => ipcRenderer.invoke('keyboard:getKeyMatrix', fnLayer),
  setKeyMatrix: (entries: KeyBindingEntry[], fnLayer?: boolean) =>
    ipcRenderer.invoke('keyboard:setKeyMatrix', entries, fnLayer),
  getMacros: () => ipcRenderer.invoke('keyboard:getMacros'),
  setMacros: (macros: MacroDef[]) => ipcRenderer.invoke('keyboard:setMacros', macros),

  syncTftClock: () => ipcRenderer.invoke('tft:syncClock'),
  setTftScreenPage: (page: number) => ipcRenderer.invoke('tft:setPage', page),
  setTftBuiltInIndex: (index: number) => ipcRenderer.invoke('tft:setBuiltIn', index),
  sendTftSystemInfo: (metrics?: SystemMetrics) => ipcRenderer.invoke('tft:sendSystemInfo', metrics),
  uploadTftAnimation: (payload: TftUploadPayload) => ipcRenderer.invoke('tft:uploadAnimation', payload),
  onTftProgress: (cb: (percent: number) => void) => {
    const listener = (_: unknown, percent: number) => cb(percent);
    ipcRenderer.on('tft:progress', listener);
    return () => ipcRenderer.removeListener('tft:progress', listener);
  },

  pickExecutable: () => ipcRenderer.invoke('games:pickExecutable'),
  listRunningProcesses: () => ipcRenderer.invoke('games:listRunning'),
  exportProfile: (profile: DeviceProfile) => ipcRenderer.invoke('profile:export', profile),
  importProfile: () => ipcRenderer.invoke('profile:import'),
  onAutoProfileSwitch: (cb: (ev: AutoProfileSwitchEvent) => void) => {
    const listener = (_: unknown, ev: AutoProfileSwitchEvent) => cb(ev);
    ipcRenderer.on('games:autoSwitch', listener);
    return () => ipcRenderer.removeListener('games:autoSwitch', listener);
  },

  getSystemMetrics: () => ipcRenderer.invoke('system:getMetrics'),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (settings: AppSettings) => ipcRenderer.invoke('settings:save', settings),
};

contextBridge.exposeInMainWorld('ajazz', api);
