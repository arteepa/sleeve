/// <reference lib="webworker" />
/**
 * Minimal ffmpeg.wasm worker. We do not use @ffmpeg/ffmpeg's worker: owning it
 * lets Vite bundle it with the standard `new Worker(new URL(...))` pattern (no
 * optimizeDeps / classWorkerURL workarounds), reuse a compiled WebAssembly.Module
 * across worker restarts, mount input Blobs with WORKERFS (no copies), and hand
 * the output back as a Blob without an extra Uint8Array copy.
 */
import type { WorkerRequest, WorkerResponse } from './protocol';

interface FSNode {
  contents: Uint8Array | null;
  usedBytes: number;
}
interface EmFS {
  mkdir(path: string): void;
  rmdir(path: string): void;
  mount(type: unknown, opts: unknown, dir: string): void;
  unmount(dir: string): void;
  writeFile(path: string, data: Uint8Array): void;
  readFile(path: string, opts: { encoding: 'utf8' }): string;
  unlink(path: string): void;
  lookupPath(path: string): { node: FSNode };
  stat(path: string): { size: number };
  analyzePath(path: string): { exists: boolean };
  filesystems: Record<string, unknown>;
}
interface FFmpegCore {
  FS: EmFS;
  ret: number;
  exec(...args: string[]): number;
  ffprobe(...args: string[]): number;
  reset(): void;
  HEAPU8?: Uint8Array;
  setLogger(fn: (l: { type: string; message: string }) => void): void;
  setProgress(fn: (p: unknown) => void): void;
  setTimeout(ms: number): void;
}

const scope = self as unknown as DedicatedWorkerGlobalScope;
let core: FFmpegCore | null = null;
let aborted = false;

function post(msg: WorkerResponse) {
  scope.postMessage(msg);
}

async function load(coreURL: string, wasmURL: string, cached?: WebAssembly.Module) {
  if (core) return;
  const mod = (await import(/* @vite-ignore */ coreURL)) as {
    default: (opts: object) => Promise<FFmpegCore>;
  };
  let module = cached;
  if (!module) {
    try {
      module = await WebAssembly.compileStreaming(fetch(wasmURL));
    } catch {
      module = await WebAssembly.compile(await (await fetch(wasmURL)).arrayBuffer());
    }
    post({ compiled: module });
  }
  const compiled = module;
  core = await mod.default({
    // The core resolves the .wasm path from this URL's hash (ffmpeg.wasm convention).
    mainScriptUrlOrBlob: `${coreURL}#${btoa(JSON.stringify({ wasmURL, workerURL: '' }))}`,
    instantiateWasm(
      imports: WebAssembly.Imports,
      receive: (instance: WebAssembly.Instance, module: WebAssembly.Module) => void,
    ) {
      WebAssembly.instantiate(compiled, imports).then(
        (instance) => receive(instance, compiled),
        (e) => post({ log: `[worker] instantiate failed: ${String(e)}` }),
      );
      return {};
    },
  });
  core.setLogger(({ message }) => {
    // ffmpeg.wasm ends every run (even successful ones) with a bare "Aborted()".
    // Anything inside the parentheses (e.g. "Aborted(OOM)") is a real abort.
    if (/^Aborted\(.+\)/.test(message) && !message.includes('native code called abort()')) aborted = true;
    post({ log: message });
  });
  core.setProgress(() => {});
}

function need(): FFmpegCore {
  if (!core) throw new Error('ffmpeg core not loaded');
  if (aborted) throw new Error('ffmpeg runtime aborted');
  return core;
}

function run(kind: 'exec' | 'ffprobe', args: string[]): number {
  const c = need();
  c.setTimeout(-1);
  c[kind](...args);
  const ret = c.ret;
  c.reset();
  const heap = c.HEAPU8?.length ?? 0;
  post({ log: `[engine] ${kind} exit ${ret}, wasm heap ${(heap / 1048576).toFixed(0)} MiB` });
  // The core swallows "Aborted(...)" exceptions inside exec(); surface them as fatal.
  if (aborted) throw new Error('Aborted: ffmpeg runtime aborted (likely out of memory)');
  return ret;
}

function handle(req: WorkerRequest): { result: unknown; transfer?: Transferable[] } {
  switch (req.type) {
    case 'load':
    case 'moveToOpfs':
      throw new Error('unreachable');
    case 'mount': {
      const { FS } = need();
      if (!FS.analyzePath(req.dir).exists) FS.mkdir(req.dir);
      FS.mount(FS.filesystems.WORKERFS, { blobs: req.files.map((f) => ({ name: f.name, data: f.data })) }, req.dir);
      return { result: true };
    }
    case 'unmount': {
      const { FS } = need();
      FS.unmount(req.dir);
      FS.rmdir(req.dir);
      return { result: true };
    }
    case 'writeFile':
      need().FS.writeFile(req.path, req.data);
      return { result: true };
    case 'takeFile': {
      // Transfer MEMFS's backing buffer to the caller (zero-copy) and drop the file.
      // The Blob is built on the main thread, which outlives this worker.
      const { FS } = need();
      const node = FS.lookupPath(req.path).node;
      const contents = node.contents ?? new Uint8Array(0);
      const result = { buffer: contents.buffer, byteOffset: contents.byteOffset, length: node.usedBytes };
      node.contents = null;
      FS.unlink(req.path);
      return { result, transfer: [contents.buffer] };
    }
    case 'stat':
      return { result: need().FS.stat(req.path).size };
    case 'readText':
      return { result: need().FS.readFile(req.path, { encoding: 'utf8' }) };
    case 'unlink': {
      const { FS } = need();
      if (FS.analyzePath(req.path).exists) FS.unlink(req.path);
      return { result: true };
    }
    case 'exec':
      return { result: run('exec', req.args) };
    case 'ffprobe':
      return { result: run('ffprobe', req.args) };
  }
}

/**
 * Moves a MEMFS file into the origin-private file system. Large outputs go
 * there because browsers cap in-memory Blobs (in testing a 1.2 GB Blob was
 * created but unreadable); an OPFS File is disk-backed.
 */
async function moveToOpfs(path: string, dirName: string, name: string): Promise<boolean> {
  const { FS } = need();
  const node = FS.lookupPath(path).node;
  const data = (node.contents ?? new Uint8Array(0)).subarray(0, node.usedBytes);
  const root = await navigator.storage.getDirectory();
  const dir = await root.getDirectoryHandle(dirName, { create: true });
  const fh = await dir.getFileHandle(name, { create: true });
  const h = await fh.createSyncAccessHandle();
  try {
    h.truncate(0);
    let off = 0;
    while (off < data.length) off += h.write(data.subarray(off, off + 64 * 1024 * 1024), { at: off });
    h.flush();
  } finally {
    h.close();
  }
  node.contents = null;
  FS.unlink(path);
  return true;
}

scope.onmessage = async (ev: MessageEvent<WorkerRequest & { id: number }>) => {
  const { id } = ev.data;
  try {
    if (ev.data.type === 'load') {
      await load(ev.data.coreURL, ev.data.wasmURL, ev.data.module);
      post({ id, ok: true, result: true });
      return;
    }
    if (ev.data.type === 'moveToOpfs') {
      post({ id, ok: true, result: await moveToOpfs(ev.data.path, ev.data.dir, ev.data.name) });
      return;
    }
    const { result, transfer } = handle(ev.data);
    scope.postMessage({ id, ok: true, result } satisfies WorkerResponse, transfer ?? []);
  } catch (e) {
    const error = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
    post({ id, ok: false, error, fatal: aborted || !(e instanceof Error) || /abort|memory|unreachable/i.test(error) });
  }
};
