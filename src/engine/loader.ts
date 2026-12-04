/**
 * Downloads the self-hosted ffmpeg core described by public/ffmpeg/manifest.json
 * (written by scripts/prepare-ffmpeg.mjs). The wasm is stored as numbered parts
 * (static hosts cap file size at 25 MiB); they are fetched in order with real
 * byte progress, verified, and joined into one Blob URL.
 */
import { EngineError } from './types';

interface PartInfo {
  path: string;
  size: number;
  sha256: string;
}
export interface CoreManifest {
  tag: string;
  coreVersion: string;
  core: PartInfo;
  wasm: { size: number; sha256: string; parts: PartInfo[] };
}

export interface LoadedCore {
  coreURL: string;
  wasmURL: string;
  tag: string;
}

function baseURL(): URL {
  // Dev: public/ is served at the root. Build: this chunk lives in <site>/assets/,
  // so resolving from the module (not the page) works from any subpath and from
  // nested pages (e.g. a /es/ route).
  if (import.meta.env.DEV) return new URL('/ffmpeg/', location.origin);
  return new URL('../ffmpeg/', import.meta.url);
}

async function sha256Hex(buf: ArrayBuffer): Promise<string | null> {
  if (!globalThis.crypto?.subtle) return null; // non-secure context: size check only
  const d = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, '0')).join('');
}

async function fetchPart(
  url: URL,
  part: PartInfo,
  onBytes: (n: number) => void,
  signal?: AbortSignal,
): Promise<ArrayBuffer> {
  const res = await fetch(url, { signal });
  if (!res.ok || !res.body) throw new Error(`HTTP ${res.status} for ${url.pathname}`);
  const buf = new Uint8Array(part.size);
  const reader = res.body.getReader();
  let off = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (off + value.length > part.size) throw new Error(`${part.path}: larger than expected`);
    buf.set(value, off);
    off += value.length;
    onBytes(value.length);
  }
  if (off !== part.size) throw new Error(`${part.path}: got ${off} bytes, expected ${part.size}`);
  const hash = await sha256Hex(buf.buffer);
  if (hash && hash !== part.sha256) throw new Error(`${part.path}: checksum mismatch`);
  return buf.buffer;
}

export async function downloadCore(onProgress?: (ratio: number) => void, signal?: AbortSignal): Promise<LoadedCore> {
  try {
    const base = baseURL();
    const mres = await fetch(new URL('manifest.json', base), { cache: 'no-cache', signal });
    if (!mres.ok) throw new Error(`HTTP ${mres.status} for manifest.json`);
    const manifest = (await mres.json()) as CoreManifest;
    const total = manifest.wasm.size;
    let done = 0;
    onProgress?.(0);
    const parts: ArrayBuffer[] = [];
    for (const part of manifest.wasm.parts) {
      parts.push(
        await fetchPart(
          new URL(part.path, base),
          part,
          (n) => {
            done += n;
            onProgress?.(Math.min(1, done / total));
          },
          signal,
        ),
      );
    }
    const blob = new Blob(parts, { type: 'application/wasm' });
    if (blob.size !== total) throw new Error(`wasm size ${blob.size} != ${total}`);
    onProgress?.(1);
    return {
      coreURL: new URL(manifest.core.path, base).href,
      wasmURL: URL.createObjectURL(blob),
      tag: manifest.tag,
    };
  } catch (e) {
    if (signal?.aborted) throw new EngineError('aborted', 'Aborted');
    throw new EngineError('engine-load-failed', 'Could not download the video engine', String(e));
  }
}
