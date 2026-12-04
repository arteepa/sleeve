/** Messages between the engine (main thread) and its ffmpeg worker. Internal to src/engine. */

export interface InputFile {
  /** Name inside the mount point (already sanitized). */
  name: string;
  data: Blob;
}

export type WorkerRequest =
  | {
      type: 'load';
      coreURL: string;
      wasmURL: string;
      /** Already compiled module from an earlier worker; skips recompiling the wasm. */
      module?: WebAssembly.Module;
    }
  /** Mount Blobs read-only (WORKERFS, no copy) at `dir`. */
  | { type: 'mount'; dir: string; files: InputFile[] }
  | { type: 'unmount'; dir: string }
  | { type: 'writeFile'; path: string; data: Uint8Array }
  /** Move a file out of MEMFS (its buffer is transferred) and delete it. */
  | { type: 'takeFile'; path: string }
  /** Move a file out of MEMFS into OPFS `<dir>/<name>` (disk-backed) and delete it. */
  | { type: 'moveToOpfs'; path: string; dir: string; name: string }
  | { type: 'readText'; path: string }
  | { type: 'unlink'; path: string }
  | { type: 'stat'; path: string }
  | { type: 'exec'; args: string[] }
  | { type: 'ffprobe'; args: string[] };

export type WorkerResponse =
  | { id: number; ok: true; result: unknown }
  | { id: number; ok: false; error: string; fatal: boolean }
  | { log: string }
  | { compiled: WebAssembly.Module };

export interface TakenFile {
  buffer: ArrayBuffer;
  byteOffset: number;
  length: number;
}
