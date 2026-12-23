import React from 'react';
import {
  Clock,
  Image as ImageIcon,
  Send,
  Upload,
} from 'lucide-react';
import { AppSettings, DeviceInfo } from '../../shared/types';
import { DecodedTftMedia, encodeMediaForTft } from '../utils/tftEncoder';
import { SynapseToggle } from '../components/SynapseToggle';

interface TftScreenViewProps {
  device: DeviceInfo;
  settings: AppSettings;
  onSaveSettings: (next: AppSettings) => void;
  onToast: (msg: string, ok?: boolean) => void;
}

export const TftScreenView: React.FC<TftScreenViewProps> = ({
  device,
  settings,
  onSaveSettings,
  onToast,
}) => {
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [maxFramesLimit, setMaxFramesLimit] = React.useState<number>(30);
  const [media, setMedia] = React.useState<DecodedTftMedia | null>(null);
  const [previewIdx, setPreviewIdx] = React.useState(0);
  const [uploading, setUploading] = React.useState(false);
  const [progress, setProgress] = React.useState(0);
  const [nowText, setNowText] = React.useState(() => new Date().toLocaleTimeString('es-ES'));

  React.useEffect(() => {
    const t = setInterval(() => setNowText(new Date().toLocaleTimeString('es-ES')), 1000);
    return () => clearInterval(t);
  }, []);

  React.useEffect(() => {
    const unsub = window.ajazz.onTftProgress((p) => setProgress(p));
    return unsub;
  }, []);

  React.useEffect(() => {
    if (!media || media.framesDataUrls.length <= 1) return;
    const id = setInterval(() => {
      setPreviewIdx((i) => (i + 1) % media.framesDataUrls.length);
    }, 120);
    return () => clearInterval(id);
  }, [media]);

  const processFile = React.useCallback(
    async (file: File, limit: number) => {
      try {
        const decoded = await encodeMediaForTft(
          file,
          Math.min(device.tftMaxFrames || 142, limit),
          device.tftColorByteOrder || 0,
        );
        setMedia(decoded);
        setPreviewIdx(0);
        onToast(`Archivo listo: ${decoded.frameCount} frame(s) en 128×128 RGB565`, true);
      } catch (err) {
        console.error(err);
        onToast('No se pudo procesar la imagen o GIF', false);
      }
    },
    [device.tftMaxFrames, device.tftColorByteOrder, onToast],
  );

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    await processFile(file, maxFramesLimit);
  };

  const handleChangeFrameLimit = async (limit: number) => {
    setMaxFramesLimit(limit);
    if (selectedFile) {
      await processFile(selectedFile, limit);
    }
  };

  const handleUpload = async () => {
    if (!media || !device.connected) return;
    setUploading(true);
    setProgress(0);
    try {
      const ok = await window.ajazz.uploadTftAnimation(media.payload);
      if (ok) {
        onToast('Animación / imagen enviada a la pantalla TFT', true);
      } else {
        onToast('Error al transferir a la TFT (prueba con menos frames o por USB)', false);
      }
    } finally {
      setUploading(false);
    }
  };

  const handleSyncClock = async () => {
    const ok = await window.ajazz.syncTftClock();
    onToast(ok ? 'Fecha y hora sincronizadas en la pantalla TFT' : 'No se pudo sincronizar la hora', ok);
  };

  const handleSetPage = async (page: number, label: string) => {
    const ok = await window.ajazz.setTftScreenPage(page);
    onToast(ok ? `Pantalla TFT cambiada a: ${label}` : 'Error al cambiar página TFT', ok);
  };

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-studio-accent">
            Módulo Exclusivo · Pantalla TFT 128×128
          </p>
          <h1 className="text-2xl font-bold text-white mt-0.5">Control de Pantalla TFT</h1>
        </div>
        <div className="text-xs font-mono text-studio-muted">
          Capacidad firmware: {device.tftMaxFrames || 142} frames · RGB565
        </div>
      </div>

      <div className="grid grid-cols-12 gap-5">
        {/* Left: Live TFT Preview + Pages */}
        <div className="col-span-5 space-y-4">
          <div className="rounded-xl bg-studio-card border border-studio-border p-5 flex flex-col items-center gap-4">
            <div className="text-xs font-bold uppercase tracking-[0.16em] text-studio-muted self-start">
              Previsualización TFT (128×128)
            </div>

            <div className="w-48 h-48 rounded-xl bg-black border-2 border-studio-accent/70 shadow-studioStrong overflow-hidden flex items-center justify-center relative">
              {media ? (
                <img
                  src={media.framesDataUrls[previewIdx]}
                  alt="TFT Preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center space-y-1.5 px-3">
                  <div className="text-2xl font-mono font-bold text-studio-accent">{nowText}</div>
                  <div className="text-[11px] font-mono text-white/80">
                    BAT {device.batteryLevel}% · {device.connectionType}
                  </div>
                </div>
              )}
            </div>

            {/* Quick Page Switcher */}
            <div className="w-full space-y-2">
              <div className="text-[11px] font-semibold text-studio-muted uppercase tracking-wider">
                Cambiar página en la TFT
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { page: 0, label: 'Reloj / Info' },
                  { page: 1, label: 'GIF / Imagen' },
                ].map((item) => (
                  <button
                    key={item.page}
                    disabled={!device.connected}
                    onClick={() => void handleSetPage(item.page, item.label)}
                    className="py-2 px-2 rounded-lg bg-[#141414] hover:bg-[#291D0B] border border-studio-border hover:border-studio-accent/60 text-xs font-medium text-white transition-all disabled:opacity-40"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-studio-muted leading-relaxed">
                Atajo en el teclado: pulsa <strong className="text-white">Fn + Supr</strong> para
                alternar entre el reloj y tu GIF, o <strong className="text-white">Fn + Fin</strong>{' '}
                para encender/apagar la pantalla.
              </p>
            </div>
          </div>

          {/* Clock Sync Card */}
          <div className="rounded-xl bg-studio-card border border-studio-border p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Clock className="w-4 h-4 text-studio-accent" />
                Reloj y Fecha
              </div>
              <button
                disabled={!device.connected}
                onClick={() => void handleSyncClock()}
                className="px-3 py-1.5 rounded-lg bg-studio-accent hover:bg-studio-accentHover text-black text-xs font-bold disabled:opacity-40"
              >
                Sincronizar ahora
              </button>
            </div>
            <div className="flex items-center justify-between text-xs text-studio-muted">
              <span>Sincronizar automáticamente al conectar el teclado</span>
              <SynapseToggle
                checked={settings.autoSyncClock}
                onChange={(v) => onSaveSettings({ ...settings, autoSyncClock: v })}
              />
            </div>
          </div>
        </div>

        {/* Right: GIF Uploader + PC Hardware Monitor */}
        <div className="col-span-7 space-y-4">
          {/* Upload Image / GIF */}
          <div className="rounded-xl bg-studio-card border border-studio-border p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-studio-accent" />
                <h2 className="text-sm font-bold text-white">Subir Imagen o GIF animado</h2>
              </div>
              <span className="text-[11px] text-studio-muted">PNG, JPG, WebP o GIF</span>
            </div>

            <label className="block w-full rounded-xl border-2 border-dashed border-studio-border hover:border-studio-accent/60 bg-[#131313] p-6 text-center cursor-pointer transition-colors">
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) => void handleFileChange(e)}
                className="hidden"
              />
              <Upload className="w-7 h-7 text-studio-accent mx-auto mb-2" />
              <div className="text-sm font-semibold text-white">
                Haz clic para seleccionar una imagen o GIF
              </div>
              <div className="text-xs text-studio-muted mt-1">
                Se ajustará automáticamente a 128×128 píxeles RGB565
              </div>
            </label>

            {device.connectionType !== 'USB' && (
              <div className="rounded-lg bg-[#241C0E] border border-yellow-500/40 p-3.5 text-xs text-yellow-200 leading-relaxed">
                <strong className="text-yellow-300">Subida de GIF solo por cable USB:</strong> por
                limitación del firmware del AK820 Pro, grabar imágenes o GIFs en la memoria de la
                pantalla TFT requiere conectar el teclado por cable USB-C (modo USB). La subida
                tarda ~2 segundos y, una vez grabada, puedes volver a desconectar el cable y
                disfrutarla por 2.4 GHz pulsando <strong>Fn + Supr</strong>.
              </div>
            )}

            {/* Frame limit selector */}
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-studio-muted">Límite de frames (máx. {device.tftMaxFrames || 142}):</span>
              <div className="flex items-center gap-1.5">
                {[
                  { v: 1, label: '1 (Fija)' },
                  { v: 15, label: '15 frames' },
                  { v: 30, label: '30 frames' },
                  { v: 60, label: '60 frames' },
                ].map((opt) => (
                  <button
                    key={opt.v}
                    type="button"
                    disabled={uploading}
                    onClick={() => void handleChangeFrameLimit(opt.v)}
                    className={`px-2 py-1 rounded text-[10px] font-bold border transition-all ${
                      maxFramesLimit === opt.v
                        ? 'bg-[#261B0B] border-studio-accent text-studio-accent'
                        : 'bg-[#121212] border-[#2C2C2C] text-[#9A9A9A] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {media && (
              <div className="rounded-lg bg-[#141414] border border-studio-border p-3.5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-white font-semibold">
                    Listo para enviar ({media.frameCount} frame{media.frameCount > 1 ? 's' : ''})
                  </span>
                  <span className="font-mono text-studio-muted">
                    ~{(media.payload.rgb565.length / 1024).toFixed(1)} KB
                    {device.connectionType === '2.4G'
                      ? ` · ~${media.estimatedSeconds24G}s por 2.4G`
                      : ' · Rápido por USB'}
                  </span>
                </div>

                {uploading && (
                  <div className="space-y-1">
                    <div className="w-full h-2 bg-[#252525] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-studio-accent transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <div className="text-right text-[11px] font-mono text-studio-accent">
                      Transfiriendo... {progress}%
                    </div>
                  </div>
                )}

                <button
                  disabled={!device.connected || device.connectionType !== 'USB' || uploading}
                  onClick={() => void handleUpload()}
                  className="w-full py-2.5 rounded-lg bg-studio-accent hover:bg-studio-accentHover text-black text-xs font-bold tracking-wide flex items-center justify-center gap-2 shadow-studio disabled:opacity-40"
                >
                  <Send className="w-3.5 h-3.5" />
                  {device.connectionType !== 'USB'
                    ? 'CONECTA EL CABLE USB PARA SUBIR EL GIF'
                    : uploading
                      ? `SUBIENDO A TFT (${progress}%)...`
                      : 'ENVIAR A LA PANTALLA TFT'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
