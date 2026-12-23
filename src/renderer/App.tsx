import React from 'react';
import {
  AppSettings,
  ChromaLayer,
  CustomLedKey,
  DeviceInfo,
  DeviceProfile,
  GameModeState,
  KeyBindingEntry,
  LedEffectState,
  LightingPreset,
  MacroDef,
} from '../shared/types';
import {
  chromaMapToArray,
  composeChromaLayers,
  resolveNativeEffectFromLayers,
} from '../shared/chromaComposer';
import { SynapseTopBar, TopSection } from './components/SynapseTopBar';
import { DeviceSubBar, DeviceSubTab } from './components/DeviceSubBar';
import { DashboardView } from './views/DashboardView';
import { CustomizeView } from './views/CustomizeView';
import { LightingView } from './views/LightingView';
import { ChromaStudioView } from './views/ChromaStudioView';
import { TftScreenView } from './views/TftScreenView';
import { KeyboardView } from './views/KeyboardView';
import { MacrosView } from './views/MacrosView';
import { LinkedGamesView } from './views/LinkedGamesView';
import { SettingsView } from './views/SettingsView';

const DEFAULT_DEVICE: DeviceInfo = {
  connected: false,
  connectionType: 'DISCONNECTED',
  vid: 0,
  pid: 0,
  deviceVid: 0,
  devicePid: 0,
  version: '--',
  workMode: 0,
  batteryLevel: 0,
  chargeStatus: 0,
  currentProfile: 0,
  tftMaxFrames: 142,
  tftColorByteOrder: 0,
  frameVersion: 0,
  lightingVersion: 0,
  productName: 'Ajazz AK820 Pro',
  hidPath: '',
};

const DEFAULT_EFFECT: LedEffectState = {
  mode: 11,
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
};

const DEFAULT_GAME_MODE: GameModeState = {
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
};

const DEFAULT_SETTINGS: AppSettings = {
  autoSyncClock: true,
  autoSendMetrics: false,
  metricsIntervalSec: 5,
  minimizeToTray: true,
  linkedGamesEnabled: true,
  defaultProfileId: 'profile-default',
  activeProfileId: 'profile-default',
  profiles: [
    {
      id: 'profile-default',
      name: 'Predeterminado',
      effect: DEFAULT_EFFECT,
      chromaLayers: [],
      gameMode: DEFAULT_GAME_MODE,
    },
  ],
  linkedGames: [],
  presets: [],
};

export const App: React.FC = () => {
  const [section, setSection] = React.useState<TopSection>('device');
  const [subTab, setSubTab] = React.useState<DeviceSubTab>('customize');
  const [device, setDevice] = React.useState<DeviceInfo>(DEFAULT_DEVICE);
  const [effect, setEffect] = React.useState<LedEffectState>(DEFAULT_EFFECT);
  const [gameMode, setGameMode] = React.useState<GameModeState>(DEFAULT_GAME_MODE);
  const [customLeds, setCustomLeds] = React.useState<Map<number, CustomLedKey>>(new Map());
  const [normalBindings, setNormalBindings] = React.useState<Map<number, KeyBindingEntry>>(new Map());
  const [fnBindings, setFnBindings] = React.useState<Map<number, KeyBindingEntry>>(new Map());
  const [macros, setMacros] = React.useState<MacroDef[]>([]);
  const [settings, setSettings] = React.useState<AppSettings>(DEFAULT_SETTINGS);
  const [reconnecting, setReconnecting] = React.useState(false);
  const [streaming, setStreaming] = React.useState(false);
  const [toast, setToast] = React.useState<{ msg: string; ok: boolean } | null>(null);

  const effectTimerRef = React.useRef<number | null>(null);
  const saveTimerRef = React.useRef<number | null>(null);
  const toastTimerRef = React.useRef<number | null>(null);
  const keysLoadedRef = React.useRef(false);
  const macrosLoadedRef = React.useRef(false);
  const settingsRef = React.useRef<AppSettings>(settings);
  settingsRef.current = settings;

  const activeProfile =
    settings.profiles.find((p) => p.id === settings.activeProfileId) ?? settings.profiles[0];

  const showToast = React.useCallback((msg: string, ok = true) => {
    setToast({ msg, ok });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3500);
  }, []);

  const persistSettings = React.useCallback((next: AppSettings, immediate = false) => {
    setSettings(next);
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    if (immediate) {
      void window.ajazz.saveSettings(next);
    } else {
      saveTimerRef.current = window.setTimeout(() => {
        void window.ajazz.saveSettings(next);
      }, 400);
    }
  }, []);

  const updateActiveProfile = React.useCallback(
    (patch: Partial<DeviceProfile>) => {
      const cur = settingsRef.current;
      const nextProfiles = cur.profiles.map((p) =>
        p.id === cur.activeProfileId ? { ...p, ...patch } : p,
      );
      void persistSettings({ ...cur, profiles: nextProfiles });
    },
    [persistSettings],
  );

  const applyProfileToKeyboard = React.useCallback(
    async (profile: DeviceProfile, reason?: string) => {
      setGameMode(profile.gameMode);
      await window.ajazz.stopLiveStream();
      setStreaming(false);
      await window.ajazz.setGameMode(profile.gameMode);

      if (profile.chromaLayers.length > 0) {
        const composed = composeChromaLayers(profile.chromaLayers);
        setCustomLeds(composed);
        const nativeAnim = resolveNativeEffectFromLayers(profile.chromaLayers, profile.effect);
        if (nativeAnim) {
          setEffect(nativeAnim);
          await window.ajazz.setLedEffect(nativeAnim);
        } else if (profile.effect.mode === 128) {
          setEffect(profile.effect);
          await window.ajazz.setCustomLedData(chromaMapToArray(composed));
          await window.ajazz.setLedEffect(profile.effect);
        } else {
          setEffect(profile.effect);
          await window.ajazz.setLedEffect(profile.effect);
        }
      } else {
        setEffect(profile.effect);
        await window.ajazz.setLedEffect(profile.effect);
      }
      showToast(reason ?? `Perfil "${profile.name}" aplicado`, true);
    },
    [showToast],
  );

  // Fast startup: only read LedEffect + GameMode (5 packets, <50ms)
  const loadKeyboardState = React.useCallback(async () => {
    keysLoadedRef.current = false;
    macrosLoadedRef.current = false;
    const [eff, gm] = await Promise.all([
      window.ajazz.getLedEffect(),
      window.ajazz.getGameMode(),
    ]);
    if (eff) setEffect(eff);
    if (gm) setGameMode(gm);
  }, []);

  // Lazy load key bindings only when visiting TECLADO -> PERSONALIZAR
  React.useEffect(() => {
    if (!device.connected || section !== 'device' || subTab !== 'customize' || keysLoadedRef.current) {
      return;
    }
    keysLoadedRef.current = true;
    void (async () => {
      const [keys, fnKeys] = await Promise.all([
        window.ajazz.getKeyMatrix(false),
        window.ajazz.getKeyMatrix(true),
      ]);
      if (keys) {
        const m = new Map<number, KeyBindingEntry>();
        keys.forEach((k) => m.set(k.keyIndex, k));
        setNormalBindings(m);
      }
      if (fnKeys) {
        const m = new Map<number, KeyBindingEntry>();
        fnKeys.forEach((k) => m.set(k.keyIndex, k));
        setFnBindings(m);
      }
    })();
  }, [device.connected, section, subTab]);

  // Lazy load macros only when visiting MACROS or PERSONALIZAR
  React.useEffect(() => {
    if (!device.connected || (section !== 'macros' && !(section === 'device' && subTab === 'customize')) || macrosLoadedRef.current) {
      return;
    }
    macrosLoadedRef.current = true;
    void (async () => {
      const macs = await window.ajazz.getMacros();
      if (macs) setMacros(macs);
    })();
  }, [device.connected, section, subTab]);

  React.useEffect(() => {
    void (async () => {
      const [st, info] = await Promise.all([
        window.ajazz.getSettings(),
        window.ajazz.getDeviceStatus(),
      ]);
      setSettings(st);
      const prof = st.profiles.find((p) => p.id === st.activeProfileId) ?? st.profiles[0];
      if (prof?.chromaLayers?.length) {
        setCustomLeds(composeChromaLayers(prof.chromaLayers));
      }
      setDevice(info);
      if (info.connected) {
        await loadKeyboardState();
      }
    })();

    const unsubDev = window.ajazz.onDeviceUpdate((info) => {
      setDevice((prev) => {
        if (!prev.connected && info.connected) {
          void loadKeyboardState();
        }
        return info;
      });
    });

    const unsubGame = window.ajazz.onAutoProfileSwitch((ev) => {
      const cur = settingsRef.current;
      const target = cur.profiles.find((p) => p.id === ev.profileId);
      if (!target) return;
      void persistSettings({ ...cur, activeProfileId: target.id });
      void applyProfileToKeyboard(
        target,
        ev.gameName
          ? `Juego "${ev.gameName}" detectado → Perfil "${target.name}"`
          : `Juego cerrado → Volviendo a "${target.name}"`,
      );
    });

    return () => {
      unsubDev();
      unsubGame();
    };
  }, [loadKeyboardState, persistSettings, applyProfileToKeyboard]);

  const handleReconnect = async () => {
    setReconnecting(true);
    try {
      const info = await window.ajazz.reconnectDevice();
      setDevice(info);
      if (info.connected) {
        await loadKeyboardState();
        showToast(`Conectado a AK820 Pro (${info.connectionType})`, true);
      } else if (info.sleeping) {
        showToast('Teclado en reposo 2.4 GHz: pulsa cualquier tecla para despertarlo', false);
      } else {
        showToast('No se detectó el AK820 Pro (2.4GHz ni USB)', false);
      }
    } finally {
      setReconnecting(false);
    }
  };

  const handleChangeEffect = (next: LedEffectState) => {
    if (streaming) setStreaming(false);
    const clamped: LedEffectState = {
      ...next,
      brightness: Math.max(0, Math.min(6, next.brightness)),
      speed: Math.max(1, Math.min(6, next.speed)),
    };
    setEffect(clamped);
    updateActiveProfile({ effect: clamped });
    if (effectTimerRef.current) window.clearTimeout(effectTimerRef.current);
    effectTimerRef.current = window.setTimeout(async () => {
      const ok = await window.ajazz.setLedEffect(clamped);
      if (!ok) showToast('Error al aplicar iluminación al teclado', false);
    }, 180);
  };

  const handleApplyPreset = async (preset: LightingPreset) => {
    handleChangeEffect(preset.effect);
    showToast(`Preset "${preset.name}" aplicado`, true);
  };

  const handleChangeChromaLayers = (nextLayers: ChromaLayer[]) => {
    setCustomLeds(composeChromaLayers(nextLayers));
    updateActiveProfile({ chromaLayers: nextLayers });
    if (streaming) {
      void window.ajazz.updateLiveStreamLayers(nextLayers);
    }
  };

  const handleToggleStream = async () => {
    if (streaming) {
      await window.ajazz.stopLiveStream();
      setStreaming(false);
      showToast('Stream en vivo detenido', true);
    } else {
      const ok = await window.ajazz.startLiveStream(activeProfile?.chromaLayers || []);
      if (ok) {
        setStreaming(true);
        showToast('Stream RGB en vivo activo en el AK820 Pro', true);
      } else {
        showToast('No se pudo iniciar el stream en vivo', false);
      }
    }
  };

  const handleApplyCustomLeds = async (leds: CustomLedKey[]) => {
    const layers = activeProfile?.chromaLayers || [];
    await window.ajazz.stopLiveStream();
    setStreaming(false);

    // If there is an animated layer (Wave, Breathing, Wheel, Spectrum, Fire, Starlight, Reactive, Ripple),
    // activate the keyboard's real 60fps native hardware animation!
    const nativeAnim = resolveNativeEffectFromLayers(layers, effect);
    if (nativeAnim) {
      setEffect(nativeAnim);
      updateActiveProfile({ effect: nativeAnim });
      const ok = await window.ajazz.setLedEffect(nativeAnim);
      showToast(
        ok
          ? 'Efecto animado aplicado al AK820 Pro (60 FPS hardware)'
          : 'Error al aplicar efecto animado',
        ok,
      );
      return;
    }

    // Pure static / per-key / gradient / border layers: save exact 128-LED map to keyboard memory
    const nextEff = {
      ...effect,
      mode: 128,
      brightness: Math.max(1, Math.min(6, effect.brightness > 0 ? effect.brightness : 6)),
    };
    setEffect(nextEff);
    updateActiveProfile({ effect: nextEff });

    const okData = await window.ajazz.setCustomLedData(leds);
    if (okData) {
      await window.ajazz.setLedEffect(nextEff);
      showToast('Mapa de colores guardado en la memoria del AK820 Pro', true);
    } else {
      showToast('Error al enviar colores por tecla', false);
    }
  };

  const handleSaveBindings = async (next: Map<number, KeyBindingEntry>, fnLayer: boolean) => {
    if (fnLayer) setFnBindings(next);
    else setNormalBindings(next);
    const list: KeyBindingEntry[] = [];
    for (let i = 0; i < 128; i++) {
      list.push(next.get(i) ?? { keyIndex: i, pageType: 0, param1: 0, param2: 0, param3: 0 });
    }
    const ok = await window.ajazz.setKeyMatrix(list, fnLayer);
    showToast(
      ok
        ? `Asignación guardada en capa ${fnLayer ? 'Fn' : 'Estándar'}`
        : 'Error al escribir asignación en el teclado',
      ok,
    );
  };

  const handleSaveMacros = async (next: MacroDef[]) => {
    setMacros(next);
    const ok = await window.ajazz.setMacros(next);
    showToast(ok ? 'Macros guardadas en la memoria del teclado' : 'Error al guardar macros', ok);
  };

  const handleChangeGameMode = async (next: GameModeState) => {
    setGameMode(next);
    updateActiveProfile({ gameMode: next });
    const ok = await window.ajazz.setGameMode(next);
    showToast(ok ? 'Ajuste hardware guardado en el teclado' : 'Error al guardar ajuste', ok);
  };

  // Profile actions (immediate disk save so nothing is lost on quick close)
  const handleSelectProfile = (profileId: string) => {
    const target = settings.profiles.find((p) => p.id === profileId);
    if (!target) return;
    persistSettings({ ...settings, activeProfileId: profileId }, true);
    if (device.connected) {
      void applyProfileToKeyboard(target);
    } else {
      setEffect(target.effect);
      setGameMode(target.gameMode);
      setCustomLeds(composeChromaLayers(target.chromaLayers));
    }
  };

  const handleCreateProfile = (name: string) => {
    const created: DeviceProfile = {
      id: `profile-${Date.now()}`,
      name,
      effect: { ...effect },
      chromaLayers: activeProfile ? JSON.parse(JSON.stringify(activeProfile.chromaLayers)) : [],
      gameMode: { ...gameMode },
    };
    persistSettings(
      {
        ...settings,
        activeProfileId: created.id,
        profiles: [...settings.profiles, created],
      },
      true,
    );
    showToast(`Perfil "${name}" creado`, true);
  };

  const handleDuplicateProfile = () => {
    if (!activeProfile) return;
    handleCreateProfile(`${activeProfile.name} (copia)`);
  };

  const handleRenameProfile = (newName: string) => {
    const cur = settingsRef.current;
    const nextProfiles = cur.profiles.map((p) =>
      p.id === cur.activeProfileId ? { ...p, name: newName } : p,
    );
    persistSettings({ ...cur, profiles: nextProfiles }, true);
    showToast(`Perfil renombrado a "${newName}"`, true);
  };

  const handleDeleteProfile = () => {
    if (settings.profiles.length <= 1) return;
    const nextProfiles = settings.profiles.filter((p) => p.id !== settings.activeProfileId);
    const fallback = nextProfiles[0];
    persistSettings(
      {
        ...settings,
        activeProfileId: fallback.id,
        defaultProfileId:
          settings.defaultProfileId === settings.activeProfileId
            ? fallback.id
            : settings.defaultProfileId,
        profiles: nextProfiles,
      },
      true,
    );
    showToast('Perfil eliminado', true);
  };

  const handleExportProfile = async () => {
    if (!activeProfile) return;
    const ok = await window.ajazz.exportProfile(activeProfile);
    if (ok) showToast(`Perfil "${activeProfile.name}" exportado`, true);
  };

  const handleImportProfile = async () => {
    const imported = await window.ajazz.importProfile();
    if (!imported) return;
    persistSettings(
      {
        ...settings,
        activeProfileId: imported.id,
        profiles: [...settings.profiles, imported],
      },
      true,
    );
    showToast(`Perfil "${imported.name}" importado`, true);
  };

  const handleSyncClock = async () => {
    const ok = await window.ajazz.syncTftClock();
    showToast(ok ? 'Hora sincronizada en la pantalla TFT' : 'No se pudo sincronizar la hora', ok);
  };

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0B0B0B] text-white overflow-hidden border border-[#1E1E1E]">
      <SynapseTopBar
        activeSection={section}
        onSelectSection={setSection}
        device={device}
        reconnecting={reconnecting}
        onReconnect={() => void handleReconnect()}
      />

      {section === 'device' && (
        <DeviceSubBar
          activeSubTab={subTab}
          onSelectSubTab={setSubTab}
          settings={settings}
          onSelectProfile={handleSelectProfile}
          onCreateProfile={handleCreateProfile}
          onDuplicateProfile={handleDuplicateProfile}
          onRenameProfile={handleRenameProfile}
          onDeleteProfile={handleDeleteProfile}
          onExportProfile={() => void handleExportProfile()}
          onImportProfile={() => void handleImportProfile()}
        />
      )}

      <main className="flex-1 min-h-0 overflow-hidden bg-[#0D0D0D]">
        {section === 'dashboard' && (
          <div className="h-full overflow-y-auto">
            <DashboardView
              device={device}
              effect={effect}
              customLeds={customLeds}
              settings={settings}
              onOpenDevice={(t) => {
                setSubTab(t);
                setSection('device');
              }}
              onNavigateTop={setSection}
              onApplyPreset={(p) => void handleApplyPreset(p)}
              onSyncClock={() => void handleSyncClock()}
            />
          </div>
        )}

        {section === 'device' && subTab === 'customize' && (
          <CustomizeView
            connected={device.connected}
            gameMode={gameMode}
            macros={macros}
            normalBindings={normalBindings}
            fnBindings={fnBindings}
            onChangeGameMode={(g) => void handleChangeGameMode(g)}
            onSaveBindings={handleSaveBindings}
          />
        )}

        {section === 'device' && subTab === 'lighting' && (
          <div className="h-full overflow-y-auto">
            <LightingView
              connected={device.connected}
              effect={effect}
              customLeds={customLeds}
              settings={settings}
              onChangeEffect={handleChangeEffect}
              onSaveSettings={(s) => void persistSettings(s)}
              onOpenChromaStudio={() => setSection('chroma')}
            />
          </div>
        )}

        {section === 'device' && subTab === 'tft' && (
          <div className="h-full overflow-y-auto p-6 max-w-6xl mx-auto">
            <TftScreenView
              device={device}
              settings={settings}
              onSaveSettings={(s) => void persistSettings(s)}
              onToast={showToast}
            />
          </div>
        )}

        {section === 'device' && subTab === 'power' && (
          <div className="h-full overflow-y-auto">
            <KeyboardView
              device={device}
              gameMode={gameMode}
              onChangeGameMode={(g) => void handleChangeGameMode(g)}
            />
          </div>
        )}

        {section === 'chroma' && (
          <ChromaStudioView
            connected={device.connected}
            settings={settings}
            layers={activeProfile?.chromaLayers || []}
            customLeds={customLeds}
            streaming={streaming}
            onSelectProfile={handleSelectProfile}
            onCreateProfile={handleCreateProfile}
            onDuplicateProfile={handleDuplicateProfile}
            onRenameProfile={handleRenameProfile}
            onDeleteProfile={handleDeleteProfile}
            onExportProfile={() => void handleExportProfile()}
            onImportProfile={() => void handleImportProfile()}
            onOpenLinkedGames={() => setSection('games')}
            onToggleStream={handleToggleStream}
            onChangeLayers={handleChangeChromaLayers}
            onReloadFromKeyboard={async () => {
              const cled = await window.ajazz.getCustomLedData();
              if (cled) {
                const m = new Map<number, CustomLedKey>();
                cled.forEach((k) => m.set(k.ledId, k));
                setCustomLeds(m);
                showToast('Mapa LED cargado desde el teclado', true);
              }
            }}
            onApplyToKeyboard={handleApplyCustomLeds}
          />
        )}

        {section === 'macros' && (
          <MacrosView
            connected={device.connected}
            macros={macros}
            onSaveMacros={handleSaveMacros}
          />
        )}

        {section === 'games' && (
          <div className="h-full overflow-y-auto">
            <LinkedGamesView
              settings={settings}
              onSaveSettings={(s) => persistSettings(s, true)}
              onToast={showToast}
            />
          </div>
        )}

        {section === 'settings' && (
          <div className="h-full overflow-y-auto p-8">
            <SettingsView
              device={device}
              settings={settings}
              onSaveSettings={(s) => persistSettings(s, true)}
            />
          </div>
        )}
      </main>

      {toast && (
        <div
          className={`fixed bottom-5 right-5 px-4 py-2.5 rounded border text-xs font-semibold shadow-2xl z-50 ${
            toast.ok
              ? 'bg-[#211708] border-studio-accent text-studio-accent shadow-[0_0_14px_rgba(245,158,11,0.3)]'
              : 'bg-[#261212] border-red-500 text-red-300'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
};
