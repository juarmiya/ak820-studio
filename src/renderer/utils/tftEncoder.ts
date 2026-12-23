import { GifReader } from 'omggif';
import { TftUploadPayload } from '../../shared/types';

export interface DecodedTftMedia {
  framesDataUrls: string[];
  payload: TftUploadPayload;
  frameCount: number;
  estimatedSeconds24G: number;
}

function rgbaToRgb565(rgba: Uint8ClampedArray, byteOrder: number): Uint8Array {
  const pixelCount = Math.floor(rgba.length / 4);
  const out = new Uint8Array(pixelCount * 2);
  for (let i = 0; i < pixelCount; i++) {
    const off = i * 4;
    const r = rgba[off];
    const g = rgba[off + 1];
    const b = rgba[off + 2];
    const val = ((r & 0xf8) << 8) | ((g & 0xfc) << 3) | ((b & 0xf8) >> 3);
    const hi = (val >> 8) & 0xff;
    const lo = val & 0xff;
    if (byteOrder === 1) {
      out[i * 2] = hi;
      out[i * 2 + 1] = lo;
    } else {
      out[i * 2] = lo;
      out[i * 2 + 1] = hi;
    }
  }
  return out;
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  targetSize: number,
): void {
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, targetSize, targetSize);
  const scale = Math.max(targetSize / srcW, targetSize / srcH);
  const drawW = srcW * scale;
  const drawH = srcH * scale;
  const dx = (targetSize - drawW) / 2;
  const dy = (targetSize - drawH) / 2;
  ctx.drawImage(source, dx, dy, drawW, drawH);
}

export async function encodeMediaForTft(
  file: File,
  maxFrames: number,
  byteOrder = 0,
): Promise<DecodedTftMedia> {
  const SIZE = 128;
  const targetCanvas = document.createElement('canvas');
  targetCanvas.width = SIZE;
  targetCanvas.height = SIZE;
  const targetCtx = targetCanvas.getContext('2d', { willReadFrequently: true })!;

  const isGif = file.type === 'image/gif' || file.name.toLowerCase().endsWith('.gif');

  if (isGif) {
    const buffer = new Uint8Array(await file.arrayBuffer());
    const reader = new GifReader(buffer);
    const total = reader.numFrames();
    const step = total > maxFrames ? Math.ceil(total / maxFrames) : 1;

    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = reader.width;
    srcCanvas.height = reader.height;
    const srcCtx = srcCanvas.getContext('2d', { willReadFrequently: true })!;
    const frameRgba = new Uint8ClampedArray(reader.width * reader.height * 4);

    const delays: number[] = [];
    const rgb565Chunks: Uint8Array[] = [];
    const framesDataUrls: string[] = [];

    for (let i = 0; i < total; i++) {
      const info = reader.frameInfo(i);
      reader.decodeAndBlitFrameRGBA(i, frameRgba);
      const imgData = new ImageData(new Uint8ClampedArray(frameRgba), reader.width, reader.height);
      srcCtx.putImageData(imgData, 0, 0);

      if (i % step === 0 && delays.length < maxFrames) {
        drawCover(targetCtx, srcCanvas, reader.width, reader.height, SIZE);
        const scaled = targetCtx.getImageData(0, 0, SIZE, SIZE).data;
        rgb565Chunks.push(rgbaToRgb565(scaled, byteOrder));
        // GifReader delay is in 10ms units; protocol AT() expects ~10ms/2 or 20ms units
        const delayUnits = Math.max(2, Math.min(50, Math.round((info.delay || 10) * step)));
        delays.push(delayUnits);
        framesDataUrls.push(targetCanvas.toDataURL('image/png'));
      }
    }

    const totalBytes = rgb565Chunks.reduce((s, c) => s + c.length, 0);
    const flat = new Uint8Array(totalBytes);
    let offset = 0;
    for (const c of rgb565Chunks) {
      flat.set(c, offset);
      offset += c.length;
    }

    return {
      framesDataUrls,
      payload: {
        delays,
        rgb565: Array.from(flat),
      },
      frameCount: delays.length,
      estimatedSeconds24G: Math.max(2, Math.round((totalBytes / 24) * 0.012)),
    };
  }

  // Static image (PNG / JPG / WebP)
  const bitmap = await createImageBitmap(file);
  drawCover(targetCtx, bitmap, bitmap.width, bitmap.height, SIZE);
  const scaled = targetCtx.getImageData(0, 0, SIZE, SIZE).data;
  const rgb565 = rgbaToRgb565(scaled, byteOrder);
  const preview = targetCanvas.toDataURL('image/png');
  bitmap.close();

  return {
    framesDataUrls: [preview],
    payload: {
      delays: [10],
      rgb565: Array.from(rgb565),
    },
    frameCount: 1,
    estimatedSeconds24G: Math.max(2, Math.round((rgb565.length / 24) * 0.012)),
  };
}
