/**
 * Contract between the engine (ffmpeg.wasm, src/engine/**) and the UI (src/ui/**).
 * The UI imports ONLY from 'src/engine/index.ts', which must export:
 *
 *   export function createEngine(): Engine
 *   export * from './types'
 *
 * Nothing in here may be changed by one side without the other.
 */

export type Resolution = '2160p' | '1440p' | '1080p';

export const RESOLUTIONS: Record<Resolution, { width: number; height: number }> = {
  '2160p': { width: 3840, height: 2160 },
  '1440p': { width: 2560, height: 1440 },
  '1080p': { width: 1920, height: 1080 },
};

export interface AudioInfo {
  /** Seconds. */
  durationSec: number;
  /** ffmpeg codec name, e.g. 'pcm_s24le', 'flac', 'mp3', 'aac', 'alac'. */
  codec: string;
  sampleRate: number;
  channels: number;
  /** True for PCM/FLAC/ALAC sources. */
  lossless: boolean;
  /**
   * What the engine will do with the audio. It is never lossy-re-encoded:
   *  - 'copy'  : stream copied untouched (PCM, MP3, AAC)
   *  - 'pcm'   : losslessly decoded to PCM (FLAC, ALAC)
   */
  plan: 'copy' | 'pcm';
  /** Container the output will use. Always 'mov' now; 'mp4' is kept in the type for compatibility. */
  container: 'mov' | 'mp4';
}

export interface RenderOptions {
  image: File;
  audio: File;
  resolution: Resolution;
  /** CSS color for the area around the cover. Default '#000000'. */
  background?: string;
  onProgress?: (p: Progress) => void;
  signal?: AbortSignal;
}

export type Stage =
  | 'loading-engine' // downloading / instantiating ffmpeg core (ratio = download progress)
  | 'reading-files'
  | 'encoding-video' // encoding the short still segment
  | 'muxing' // looping the segment + attaching audio
  | 'finalizing';

export interface Progress {
  stage: Stage;
  /** 0..1 overall progress across all stages, monotonically increasing. */
  ratio: number;
}

export interface RenderResult {
  blob: Blob;
  /** Suggested download name derived from the audio file name, e.g. 'my-song.mov'. */
  filename: string;
  container: 'mov' | 'mp4';
  width: number;
  height: number;
  durationSec: number;
  audio: AudioInfo;
  /** Wall-clock render time. */
  elapsedMs: number;
}

export type EngineErrorCode =
  | 'unsupported-browser' // no WebAssembly etc.
  | 'engine-load-failed' // core could not be downloaded/instantiated
  | 'unsupported-audio' // ffmpeg cannot read the audio file
  | 'unsupported-image' // browser cannot decode the image
  | 'file-too-large' // input exceeds what fits in wasm memory
  | 'out-of-memory'
  | 'aborted'
  | 'render-failed';

export class EngineError extends Error {
  code: EngineErrorCode;
  /** Tail of the ffmpeg log, for a collapsible "details" area. */
  details?: string;
  constructor(code: EngineErrorCode, message: string, details?: string) {
    super(message);
    this.name = 'EngineError';
    this.code = code;
    this.details = details;
  }
}

export interface Engine {
  /**
   * Optional warm-up: download and instantiate the core ahead of time.
   * Safe to call many times; resolves immediately once loaded.
   */
  preload(onProgress?: (ratio: number) => void): Promise<void>;
  /** Inspect an audio file (loads the engine if needed). Throws EngineError('unsupported-audio'). */
  probeAudio(file: File, signal?: AbortSignal): Promise<AudioInfo>;
  /** Produce the video. Throws EngineError. */
  render(options: RenderOptions): Promise<RenderResult>;
  /** Free the worker and wasm memory. The engine can be used again afterwards (it reloads). */
  dispose(): void;
}

/** Hard limit on input audio size the UI should enforce before calling the engine. */
export const MAX_AUDIO_BYTES = 1024 * 1024 * 1024; // 1 GiB
export const MAX_IMAGE_BYTES = 64 * 1024 * 1024;
