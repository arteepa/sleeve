/**
 * Composes the single video frame in the browser: background fill + cover
 * scaled to fit (never cropped or stretched), centered, exported as PNG.
 */
import { EngineError } from './types';

type AnyCanvas = OffscreenCanvas | HTMLCanvasElement;
type Ctx = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;

async function decode(file: Blob): Promise<{ src: CanvasImageSource; width: number; height: number; close(): void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return { src: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
    } catch {
      /* fall back to <img>, e.g. for SVG */
    }
  }
  if (typeof Image === 'undefined') throw new Error('no decoder');
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    if (!img.naturalWidth || !img.naturalHeight) throw new Error('empty image');
    return { src: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
}

function makeCanvas(w: number, h: number): AnyCanvas {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function toPng(c: AnyCanvas): Promise<Blob> {
  if ('convertToBlob' in c) return c.convertToBlob({ type: 'image/png' });
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'),
  );
}

/** Returns the target-resolution frame as PNG bytes. */
export async function composeFrame(
  image: Blob,
  width: number,
  height: number,
  background = '#000000',
): Promise<Uint8Array> {
  let decoded;
  try {
    decoded = await decode(image);
  } catch (e) {
    throw new EngineError('unsupported-image', 'This browser cannot decode the image', String(e));
  }
  try {
    const canvas = makeCanvas(width, height);
    const ctx = canvas.getContext('2d', { alpha: false }) as Ctx | null;
    if (!ctx) throw new EngineError('unsupported-browser', 'Canvas 2D is not available');
    ctx.fillStyle = '#000000';
    ctx.fillStyle = background; // invalid CSS colors are ignored -> stays black
    ctx.fillRect(0, 0, width, height);
    const scale = Math.min(width / decoded.width, height / decoded.height);
    const dw = Math.min(width, Math.round(decoded.width * scale));
    const dh = Math.min(height, Math.round(decoded.height * scale));
    const dx = Math.floor((width - dw) / 2);
    const dy = Math.floor((height - dh) / 2);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(decoded.src, dx, dy, dw, dh);
    const png = await toPng(canvas);
    return new Uint8Array(await png.arrayBuffer());
  } finally {
    decoded.close();
  }
}
