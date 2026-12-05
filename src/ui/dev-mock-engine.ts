/**
 * Fake engine for UI work, selected with `?mock=1`. Never used by default.
 *
 * Extra URL switches:
 *   ?mock=1&fail=out-of-memory   render throws that EngineErrorCode (any code works)
 *   ?mock=1&fail=probe           probeAudio throws 'unsupported-audio'
 *   ?mock=1&fail=load            preload/render throw 'engine-load-failed'
 *   ?mock=1&speed=3              speed multiplier for fake timings
 */
import {
  EngineError,
  RESOLUTIONS,
  type AudioInfo,
  type Engine,
  type EngineErrorCode,
  type RenderOptions,
  type RenderResult,
  type Stage,
} from '../engine/types';

const params = new URLSearchParams(location.search);
const fail = params.get('fail');
const speed = Math.max(0.1, Number(params.get('speed')) || 1);

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new EngineError('aborted', 'Aborted'));
    const id = setTimeout(resolve, ms / speed);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(id);
        reject(new EngineError('aborted', 'Aborted'));
      },
      { once: true },
    );
  });
}

function fakeInfo(file: File): AudioInfo {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  // Rough duration guess from size so the UI shows something plausible.
  const table: Record<string, Omit<AudioInfo, 'durationSec'> & { bytesPerSec: number }> = {
    wav: { codec: 'pcm_s24le', sampleRate: 48000, channels: 2, lossless: true, plan: 'copy', container: 'mov', bytesPerSec: 288000 },
    aif: { codec: 'pcm_s24be', sampleRate: 44100, channels: 2, lossless: true, plan: 'copy', container: 'mov', bytesPerSec: 264600 },
    aiff: { codec: 'pcm_s16be', sampleRate: 44100, channels: 2, lossless: true, plan: 'copy', container: 'mov', bytesPerSec: 176400 },
    flac: { codec: 'flac', sampleRate: 96000, channels: 2, lossless: true, plan: 'pcm', container: 'mov', bytesPerSec: 300000 },
    m4a: { codec: 'aac', sampleRate: 44100, channels: 2, lossless: false, plan: 'copy', container: 'mov', bytesPerSec: 32000 },
    aac: { codec: 'aac', sampleRate: 44100, channels: 2, lossless: false, plan: 'copy', container: 'mov', bytesPerSec: 32000 },
  };
  const row = table[ext] ?? {
    codec: 'mp3', sampleRate: 44100, channels: 2, lossless: false, plan: 'copy', container: 'mov', bytesPerSec: 40000,
  };
  const { bytesPerSec, ...info } = row;
  return { ...info, durationSec: Math.max(1, file.size / bytesPerSec) };
}

export function createMockEngine(): Engine {
  let loaded = false;
  let loading: Promise<void> | null = null;

  function preload(onProgress?: (ratio: number) => void): Promise<void> {
    if (loaded) return Promise.resolve();
    if (!loading) {
      loading = (async () => {
        for (let i = 1; i <= 20; i++) {
          await wait(120);
          onProgress?.(i / 20);
        }
        if (fail === 'load') {
          loading = null;
          throw new EngineError('engine-load-failed', 'Mock load failure', 'fetch /ffmpeg/ffmpeg-core.wasm: 404');
        }
        loaded = true;
      })();
    }
    return loading;
  }

  return {
    preload,

    async probeAudio(file, signal) {
      await preload();
      await wait(400, signal);
      if (fail === 'probe') {
        throw new EngineError('unsupported-audio', 'Mock probe failure', `${file.name}: Invalid data found when processing input`);
      }
      return fakeInfo(file);
    },

    async render(opts: RenderOptions): Promise<RenderResult> {
      const started = performance.now();
      const report = (stage: Stage, ratio: number) => opts.onProgress?.({ stage, ratio });
      report('loading-engine', 0);
      await preload((r) => report('loading-engine', r * 0.1));
      report('reading-files', 0.1);
      await wait(600, opts.signal);
      const steps: Array<[Stage, number, number]> = [
        ['encoding-video', 0.15, 0.6],
        ['muxing', 0.6, 0.95],
      ];
      for (const [stage, from, to] of steps) {
        for (let i = 0; i <= 10; i++) {
          report(stage, from + ((to - from) * i) / 10);
          await wait(220, opts.signal);
        }
        if (fail && fail !== 'probe' && fail !== 'load' && stage === 'muxing') {
          throw new EngineError(
            fail as EngineErrorCode,
            `Mock ${fail}`,
            'frame=    1 fps=0.0 q=0.0 size=       0kB\nAborted(OOM)\n[mock] simulated failure',
          );
        }
      }
      report('finalizing', 0.97);
      await wait(300, opts.signal);
      report('finalizing', 1);

      const audio = fakeInfo(opts.audio);
      const { width, height } = RESOLUTIONS[opts.resolution];
      const base = opts.audio.name.replace(/\.[^.]+$/, '') || 'video';
      return {
        blob: new Blob([new Uint8Array(1024)], { type: audio.container === 'mov' ? 'video/quicktime' : 'video/mp4' }),
        filename: `${base}-MOCK.${audio.container}`,
        container: audio.container,
        width,
        height,
        durationSec: audio.durationSec,
        audio,
        elapsedMs: performance.now() - started,
      };
    },

    dispose() {
      loaded = false;
      loading = null;
    },
  };
}
