import { composeFrame } from './compose';
import { downloadCore, type LoadedCore } from './loader';
import type { InputFile, TakenFile, WorkerRequest, WorkerResponse } from './protocol';
import {
  EngineError,
  MAX_AUDIO_BYTES,
  MAX_IMAGE_BYTES,
  RESOLUTIONS,
  type AudioInfo,
  type Engine,
  type Progress,
  type RenderOptions,
  type RenderResult,
  type Stage,
} from './types';

export * from './types';

/* ------------------------------------------------------------------ tuning */

const FPS = 24;
/** Length of the still segment encoded once and then stream-looped. */
const SEGMENT_SEC = 6;
const X264_PRESET = 'veryfast';
/**
 * CRF applies to the P-frames; ipratio=4 puts the single IDR ~12 QP lower
 * (measured avg I-frame QP ~7 at 4K, PSNR ~51.5 dB vs. the source frame, same as
 * plain CRF 17), while the identical P-frames become ~100% skip blocks.
 */
const CRF = '28';
/**
 * Everything that only matters for motion is turned off: the P-frames are all
 * skips. These cut pass A time by ~2.8x in wasm. No lookahead/mbtree also keeps
 * memory low at 4K.
 */
const X264_PARAMS = [
  'open-gop=0',
  'ipratio=4',
  'mbtree=0',
  'rc-lookahead=0',
  'ref=1',
  'me=dia',
  'subme=0',
  'trellis=0',
  'weightp=0',
  'colorprim=bt709',
  'transfer=bt709',
  'colormatrix=bt709',
].join(':');

/** Share of the overall progress bar per stage (sums to 1). */
// Measured (Chromium, M-series Mac, 5 min 24/48 WAV): pass A is 75-90% of the
// render; pass B (stream copy) ~0.4-0.6 s per 100 MB of audio.
const WEIGHTS: Record<Stage, number> = {
  'loading-engine': 0.1,
  'reading-files': 0.04,
  'encoding-video': 0.72,
  muxing: 0.11,
  finalizing: 0.03,
};
const STAGE_ORDER: Stage[] = ['loading-engine', 'reading-files', 'encoding-video', 'muxing', 'finalizing'];

/** Outputs above this go to OPFS (disk-backed File) instead of an in-memory Blob. */
const OPFS_THRESHOLD = 256 * 1024 * 1024;
const OPFS_DIR = 'sleeve';
/** Folder used before the rename to sleeve; removed on startup. */
const LEGACY_OPFS_DIR = 'cover-to-video';
/** OPFS outputs older than this are deleted when an engine is created. */
const OPFS_MAX_AGE_MS = 6 * 3600 * 1000;

const LOSSLESS_DECODE = new Set(['flac', 'alac', 'wavpack', 'ape', 'tta']);
/**
 * Compressed codecs copied untouched. Every output is .mov: it holds PCM, and
 * macOS (QuickTime, Quick Look) plays an MP3 track inside .mp4 silent.
 */
const COMPRESSED_COPY = new Set(['mp3', 'aac']);

/* --------------------------------------------------------------- utilities */

const LOG_TAIL = 80;
const OOM_RE = /cannot allocate memory|out of memory|\boom\b|memory\.grow|maximum memory|array buffer allocation failed/i;

/** Ignores indented lines (stream metadata such as a track titled "Out of Memory"). */
function isOomLine(line: string): boolean {
  return !/^\s/.test(line) && OOM_RE.test(line);
}

function sanitizeBaseName(name: string): string {
  const base = name.replace(/\.[^./\\]{1,8}$/, '');
  const clean = base
    .normalize('NFC')
    .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^\.+/, '')
    .slice(0, 120)
    .trim();
  return clean || 'video';
}

function extOf(name: string): string {
  const m = /\.([a-z0-9]{1,5})$/i.exec(name);
  return m ? m[1].toLowerCase() : 'bin';
}

function parseClock(h: string, m: string, s: string): number {
  return Number(h) * 3600 + Number(m) * 60 + Number(s);
}

/* ------------------------------------------------------------ worker proxy */

class FFWorker {
  private worker: Worker;
  private nextId = 1;
  private pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: unknown) => void }>();
  private logListeners = new Set<(line: string) => void>();
  private tail: string[] = [];
  dead = false;
  onCompiled?: (m: WebAssembly.Module) => void;

  constructor() {
    this.worker = new Worker(new URL('./ffmpeg.worker.ts', import.meta.url), { type: 'module', name: 'ffmpeg' });
    this.worker.onmessage = (ev: MessageEvent<WorkerResponse>) => {
      const msg = ev.data;
      if ('log' in msg) {
        this.tail.push(msg.log);
        if (this.tail.length > LOG_TAIL) this.tail.shift();
        this.logListeners.forEach((f) => f(msg.log));
        if (import.meta.env.DEV) (globalThis as { __engineLog?: (l: string) => void }).__engineLog?.(msg.log);
      } else if ('compiled' in msg) {
        this.onCompiled?.(msg.compiled);
      } else {
        const p = this.pending.get(msg.id);
        if (!p) return;
        this.pending.delete(msg.id);
        if (msg.ok) p.resolve(msg.result);
        else {
          if (msg.fatal) this.dead = true;
          p.reject(new Error(msg.error));
        }
      }
    };
    this.worker.onerror = (ev) => {
      ev.preventDefault();
      this.fail(new Error(`worker error: ${ev.message || 'unknown'}`));
    };
  }

  call<T>(req: WorkerRequest, transfer: Transferable[] = []): Promise<T> {
    if (this.dead) return Promise.reject(new Error('worker terminated'));
    const id = this.nextId++;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
      this.worker.postMessage({ ...req, id }, transfer);
    });
  }

  onLog(f: (line: string) => void): () => void {
    this.logListeners.add(f);
    return () => this.logListeners.delete(f);
  }

  logTail(n = 40): string {
    return this.tail.slice(-n).join('\n');
  }

  clearLog() {
    this.tail = [];
  }

  private fail(err: Error) {
    this.dead = true;
    for (const p of this.pending.values()) p.reject(err);
    this.pending.clear();
  }

  terminate() {
    if (!this.dead) this.fail(new Error('worker terminated'));
    this.worker.terminate();
  }
}

/* ------------------------------------------------------------------ engine */

interface Probed {
  info: AudioInfo;
  /** Codec for the 'pcm' plan. */
  pcmCodec?: string;
}

function planFor(stream: Record<string, string | number | undefined>): Pick<AudioInfo, 'lossless' | 'plan' | 'container'> & { pcmCodec?: string } {
  const codec = String(stream.codec_name ?? '');
  if (codec.startsWith('pcm_')) return { lossless: true, plan: 'copy', container: 'mov' };
  if (LOSSLESS_DECODE.has(codec)) {
    const fmt = String(stream.sample_fmt ?? '');
    let bits = Number(stream.bits_per_raw_sample) || 0;
    if (!bits) bits = /^s16/.test(fmt) ? 16 : /^u8/.test(fmt) ? 8 : 32;
    let pcmCodec: string;
    if (/^flt/.test(fmt) && codec !== 'flac' && codec !== 'alac') pcmCodec = 'pcm_f32le';
    else if (/^dbl/.test(fmt)) pcmCodec = 'pcm_f64le';
    else if (bits <= 16) pcmCodec = 'pcm_s16le';
    else if (bits <= 24) pcmCodec = 'pcm_s24le';
    else pcmCodec = 'pcm_s32le';
    return { lossless: true, plan: 'pcm', container: 'mov', pcmCodec };
  }
  if (COMPRESSED_COPY.has(codec)) return { lossless: false, plan: 'copy', container: 'mov' };
  throw new EngineError('unsupported-audio', `Unsupported audio codec: ${codec || 'unknown'}`);
}

class FFEngine implements Engine {
  private corePromise: Promise<LoadedCore> | null = null;
  private compiled: WebAssembly.Module | null = null;
  private worker: FFWorker | null = null;
  private workerReady: Promise<FFWorker> | null = null;
  private probeCache = new WeakMap<File, Probed>();
  private opfsFiles: string[] = [];

  constructor() {
    void cleanOldOpfsOutputs();
  }

  private checkBrowser() {
    if (typeof WebAssembly !== 'object' || typeof Worker !== 'function' || typeof Blob !== 'function') {
      throw new EngineError('unsupported-browser', 'This browser lacks WebAssembly or Web Workers');
    }
  }

  private loadCore(onProgress?: (r: number) => void): Promise<LoadedCore> {
    if (!this.corePromise) {
      this.corePromise = downloadCore(onProgress).catch((e) => {
        this.corePromise = null;
        throw e;
      });
    } else if (onProgress) {
      // Already downloading/downloaded: report completion when it resolves.
      this.corePromise.then(() => onProgress(1), () => {});
    }
    return this.corePromise;
  }

  /** Returns a ready worker, creating one (and downloading the core) if needed. */
  private getWorker(onProgress?: (r: number) => void): Promise<FFWorker> {
    if (this.worker && !this.worker.dead && this.workerReady) {
      onProgress?.(1);
      return this.workerReady;
    }
    this.killWorker();
    const ready = (async () => {
      const core = await this.loadCore((r) => onProgress?.(r * 0.9));
      const w = new FFWorker();
      this.worker = w;
      w.onCompiled = (m) => (this.compiled = m);
      try {
        await w.call({ type: 'load', coreURL: core.coreURL, wasmURL: core.wasmURL, module: this.compiled ?? undefined });
      } catch (e) {
        if (this.worker === w) this.killWorker();
        throw new EngineError('engine-load-failed', 'Could not start the video engine', `${String(e)}\n${w.logTail()}`);
      }
      onProgress?.(1);
      return w;
    })();
    this.workerReady = ready;
    ready.catch(() => {
      if (this.workerReady === ready) this.workerReady = null;
    });
    return ready;
  }

  private killWorker() {
    this.worker?.terminate();
    this.worker = null;
    this.workerReady = null;
  }

  /** Runs `fn` with abort support: aborting terminates the worker. */
  private async guarded<T>(signal: AbortSignal | undefined, fn: () => Promise<T>): Promise<T> {
    if (signal?.aborted) throw new EngineError('aborted', 'Aborted');
    const onAbort = () => this.killWorker();
    signal?.addEventListener('abort', onAbort, { once: true });
    try {
      return await fn();
    } catch (e) {
      if (signal?.aborted) throw new EngineError('aborted', 'Aborted');
      throw e;
    } finally {
      signal?.removeEventListener('abort', onAbort);
    }
  }

  async preload(onProgress?: (ratio: number) => void): Promise<void> {
    this.checkBrowser();
    await this.getWorker(onProgress);
  }

  private async probeWith(w: FFWorker, file: File): Promise<Probed> {
    const cached = this.probeCache.get(file);
    if (cached) return cached;
    const dir = '/probe';
    const name = `audio.${extOf(file.name)}`;
    await w.call({ type: 'mount', dir, files: [{ name, data: file }] satisfies InputFile[] });
    let json: string;
    try {
      w.clearLog();
      const ret = await w.call<number>({
        type: 'ffprobe',
        args: ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', '-select_streams', 'a:0', `${dir}/${name}`, '-o', '/probe.json'],
      });
      json = await w.call<string>({ type: 'readText', path: '/probe.json' }).catch(() => '');
      if (ret !== 0 && !json) {
        throw new EngineError('unsupported-audio', 'Could not read the audio file', `ffprobe exit ${ret}\n${w.logTail()}`);
      }
      await w.call({ type: 'unlink', path: '/probe.json' });
    } finally {
      if (!w.dead) await w.call({ type: 'unmount', dir }).catch(() => {});
    }
    let data: { streams?: Record<string, string | number | undefined>[]; format?: { duration?: string } };
    try {
      data = JSON.parse(json);
    } catch {
      throw new EngineError('unsupported-audio', 'Could not read the audio file', json.slice(0, 2000));
    }
    const stream = data.streams?.[0];
    if (!stream) throw new EngineError('unsupported-audio', 'No audio stream found', json.slice(0, 2000));
    const durationSec = Number(stream.duration ?? data.format?.duration);
    const sampleRate = Number(stream.sample_rate);
    const channels = Number(stream.channels);
    if (!(durationSec > 0) || !(sampleRate > 0) || !(channels > 0)) {
      throw new EngineError('unsupported-audio', 'Audio has no usable duration / format', json.slice(0, 2000));
    }
    const plan = planFor(stream);
    const probed: Probed = {
      info: {
        durationSec,
        codec: String(stream.codec_name),
        sampleRate,
        channels,
        lossless: plan.lossless,
        plan: plan.plan,
        container: plan.container,
      },
      pcmCodec: plan.pcmCodec,
    };
    this.probeCache.set(file, probed);
    return probed;
  }

  async probeAudio(file: File, signal?: AbortSignal): Promise<AudioInfo> {
    this.checkBrowser();
    if (file.size > MAX_AUDIO_BYTES) throw new EngineError('file-too-large', 'Audio file is too large');
    try {
      return await this.guarded(signal, async () => (await this.probeWith(await this.getWorker(), file)).info);
    } catch (e) {
      throw this.normalize(e);
    }
  }

  private normalize(e: unknown, w?: FFWorker | null): EngineError {
    if (e instanceof EngineError) return e;
    const tail = w?.logTail() ?? '';
    const text = `${String(e)}\n${tail}`;
    if (OOM_RE.test(text)) {
      this.killWorker();
      return new EngineError('out-of-memory', 'Ran out of memory', text);
    }
    if (e instanceof RangeError) {
      this.killWorker();
      return new EngineError('out-of-memory', 'Ran out of memory', text);
    }
    return new EngineError('render-failed', 'Rendering failed', text);
  }

  async render(opts: RenderOptions): Promise<RenderResult> {
    this.checkBrowser();
    const t0 = performance.now();
    const { image, audio, resolution, signal } = opts;
    const { width, height } = RESOLUTIONS[resolution];
    if (audio.size > MAX_AUDIO_BYTES) throw new EngineError('file-too-large', 'Audio file is too large');
    if (image.size > MAX_IMAGE_BYTES) throw new EngineError('file-too-large', 'Image file is too large');

    let last = 0;
    const report = (stage: Stage, r: number) => {
      const i = STAGE_ORDER.indexOf(stage);
      let ratio = 0;
      for (let k = 0; k < i; k++) ratio += WEIGHTS[STAGE_ORDER[k]];
      ratio += WEIGHTS[stage] * Math.max(0, Math.min(1, r));
      if (ratio < last) ratio = last;
      last = ratio;
      opts.onProgress?.({ stage, ratio } satisfies Progress);
    };

    let w: FFWorker | null = null;
    try {
      return await this.guarded(signal, async () => {
        report('loading-engine', 0);
        // Compose the frame on the main thread while the engine loads.
        const framePromise = composeFrame(image, width, height, opts.background ?? '#000000');
        framePromise.catch(() => {});
        w = await this.getWorker((r) => report('loading-engine', r));
        report('reading-files', 0);
        const probed = await this.probeWith(w, audio);
        const info = probed.info;
        report('reading-files', 0.4);
        const png = await framePromise;
        if (signal?.aborted) throw new EngineError('aborted', 'Aborted');
        await w.call({ type: 'writeFile', path: '/frame.png', data: png }, [png.buffer]);
        report('reading-files', 1);

        // ---- pass A: short still segment
        const frames = Math.max(1, Math.min(SEGMENT_SEC * FPS, Math.ceil(info.durationSec * FPS)));
        // ffmpeg can log "Out of memory" for a failed allocation and still exit 0 with a
        // truncated result (seen in testing), so every pass is checked for OOM lines
        // and for having actually reached its end.
        let oom = false;
        let lastFrame = 0;
        const off = w.onLog((line) => {
          if (isOomLine(line)) oom = true;
          const m = /^frame=\s*(\d+)/.exec(line);
          if (m) {
            lastFrame = Number(m[1]);
            report('encoding-video', lastFrame / frames);
          }
        });
        w.clearLog();
        const retA = await w.call<number>({ type: 'exec', args: passAArgs(frames) }).finally(off);
        if (oom) throw new EngineError('out-of-memory', 'Ran out of memory while encoding', w.logTail());
        if (retA !== 0 || lastFrame < frames) {
          throw new Error(`video encode failed (exit ${retA}, ${lastFrame}/${frames} frames)`);
        }
        await w.call({ type: 'unlink', path: '/frame.png' });
        report('encoding-video', 1);

        // ---- pass B: loop the segment, attach audio
        const dir = '/in';
        const name = `audio.${extOf(audio.name)}`;
        await w.call({ type: 'mount', dir, files: [{ name, data: audio }] satisfies InputFile[] });
        const out = `/out.${info.container}`;
        let lastTime = 0;
        const off2 = w.onLog((line) => {
          if (isOomLine(line)) oom = true;
          const m = /^out_time=\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(line);
          if (m) {
            lastTime = parseClock(m[1], m[2], m[3]);
            report('muxing', lastTime / info.durationSec);
          }
        });
        w.clearLog();
        const retB = await w
          .call<number>({ type: 'exec', args: passBArgs(`${dir}/${name}`, info, probed.pcmCodec, out) })
          .finally(off2);
        if (oom) throw new EngineError('out-of-memory', 'Ran out of memory while muxing', w.logTail());
        // out_time is the muxed end; it may trail the probed duration by < 1 frame.
        if (retB !== 0 || lastTime < info.durationSec - 0.1) {
          throw new Error(`mux failed (exit ${retB}, reached ${lastTime.toFixed(3)} of ${info.durationSec.toFixed(3)} s)`);
        }
        await w.call({ type: 'unlink', path: '/seg.mp4' });
        await w.call({ type: 'unmount', dir });
        report('finalizing', 0);
        const blob = await this.collectOutput(w, out, info.container);
        report('finalizing', 1);
        return {
          blob,
          filename: `${sanitizeBaseName(audio.name)}.${info.container}`,
          container: info.container,
          width,
          height,
          durationSec: info.durationSec,
          audio: info,
          elapsedMs: performance.now() - t0,
        };
      });
    } catch (e) {
      throw this.normalize(e, w);
    } finally {
      // Wasm memory never shrinks: start each render with a fresh heap.
      // The compiled module is kept, so the next start is fast.
      this.killWorker();
    }
  }

  /** Moves the finished output out of the worker as a Blob (or an OPFS-backed File). */
  private async collectOutput(w: FFWorker, path: string, container: 'mov' | 'mp4'): Promise<Blob> {
    const type = container === 'mov' ? 'video/quicktime' : 'video/mp4';
    const size = await w.call<number>({ type: 'stat', path });
    if (size > OPFS_THRESHOLD && typeof navigator !== 'undefined' && navigator.storage?.getDirectory) {
      const name = `render-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${container}`;
      try {
        await w.call({ type: 'moveToOpfs', path, dir: OPFS_DIR, name });
        const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle(OPFS_DIR);
        const file = await (await dir.getFileHandle(name)).getFile();
        if (file.size !== size) throw new Error(`OPFS size ${file.size} != ${size}`);
        this.opfsFiles.push(name);
        // Keep this output and the previous one (the UI may still offer it).
        for (const old of this.opfsFiles.splice(0, Math.max(0, this.opfsFiles.length - 2))) {
          dir.removeEntry(old).catch(() => {});
        }
        return new Blob([file], { type });
      } catch (e) {
        if (w.dead) throw e;
        // Fall through to an in-memory Blob (the MEMFS file is only removed on success).
        console.warn('[engine] OPFS output failed, using an in-memory Blob', e);
      }
    }
    const taken = await w.call<TakenFile>({ type: 'takeFile', path });
    const blob = new Blob([new Uint8Array(taken.buffer, taken.byteOffset, taken.length)], { type });
    // Browsers cap Blob storage; an over-limit Blob is created but cannot be read.
    try {
      await blob.slice(Math.max(0, blob.size - 1)).arrayBuffer();
    } catch (e) {
      throw new EngineError(
        'file-too-large',
        'The finished video is too large for this browser to hold',
        `${(size / 1048576).toFixed(0)} MiB output: ${String(e)}`,
      );
    }
    return blob;
  }

  dispose(): void {
    this.killWorker();
    this.corePromise?.then((c) => URL.revokeObjectURL(c.wasmURL), () => {});
    this.corePromise = null;
    this.compiled = null;
  }
}

async function cleanOldOpfsOutputs(): Promise<void> {
  try {
    if (typeof navigator === 'undefined' || !navigator.storage?.getDirectory) return;
    const root = await navigator.storage.getDirectory();
    await root.removeEntry(LEGACY_OPFS_DIR, { recursive: true }).catch(() => {});
    const dir = await root.getDirectoryHandle(OPFS_DIR);
    const now = Date.now();
    for await (const [name, handle] of dir as unknown as AsyncIterable<[string, FileSystemHandle]>) {
      if (handle.kind !== 'file') continue;
      const f = await (handle as FileSystemFileHandle).getFile();
      if (now - f.lastModified > OPFS_MAX_AGE_MS) await dir.removeEntry(name).catch(() => {});
    }
  } catch {
    /* no OPFS dir yet / not supported */
  }
}

/* ---------------------------------------------------------- ffmpeg args */

export function passAArgs(frames: number): string[] {
  const vf = [
    // RGB -> limited-range BT.709 4:2:0 once, then repeat that single frame.
    'scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int',
    'format=yuv420p',
    'setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709',
    `loop=loop=${frames - 1}:size=1:start=0`,
    `setpts=N/(${FPS}*TB)`,
  ].join(',');
  return [
    '-hide_banner',
    '-nostats',
    '-progress', 'pipe:2', // newline-terminated progress (the \r stats line is only flushed at exit)
    '-framerate', String(FPS),
    '-i', '/frame.png',
    '-vf', vf,
    '-frames:v', String(frames),
    '-an',
    '-c:v', 'libx264',
    '-profile:v', 'high',
    '-preset', X264_PRESET,
    '-tune', 'stillimage',
    '-crf', CRF,
    '-bf', '0',
    '-g', String(frames),
    '-keyint_min', String(frames),
    '-sc_threshold', '0',
    '-x264-params', X264_PARAMS,
    '-colorspace', 'bt709',
    '-color_primaries', 'bt709',
    '-color_trc', 'bt709',
    '-color_range', 'tv',
    '-r', String(FPS),
    '-f', 'mp4',
    '/seg.mp4',
  ];
}

export function passBArgs(audioPath: string, info: AudioInfo, pcmCodec: string | undefined, out: string): string[] {
  const audioArgs = info.plan === 'pcm' ? ['-c:a', pcmCodec ?? 'pcm_s24le'] : ['-c:a', 'copy'];
  // Cutting (all verified on ffmpeg 5.1 in wasm):
  //  - never -frames:v: in ffmpeg 5.x hitting a stream's frame limit closes the whole
  //    output, which dropped the last ~40 ms of audio;
  //  - -shortest ends the output when the (finite) audio ends, so audio is never cut,
  //    but the video may run ~1-2 frames past it;
  //  - for lossless sources the probed duration is sample-exact, so -t (+0.5 ms) trims
  //    the video to the first frame boundary at/after the audio end (<= 1 frame over).
  const cut = info.lossless ? ['-t', (info.durationSec + 0.0005).toFixed(6)] : [];
  return [
    '-hide_banner',
    '-loglevel', 'error', // no input metadata in the log (tags must not look like errors)
    '-nostats',
    '-progress', 'pipe:2',
    '-stream_loop', '-1',
    '-i', '/seg.mp4',
    '-i', audioPath,
    '-map', '0:v:0',
    '-map', '1:a:0',
    '-c:v', 'copy',
    ...audioArgs,
    ...cut,
    '-shortest',
    '-map_metadata', '-1',
    '-movflags', '+faststart',
    '-f', info.container,
    out,
  ];
}

export function createEngine(): Engine {
  return new FFEngine();
}
