import type { Resolution } from '../engine/types';
import { onLocaleChange } from '../i18n';
import { setupDropzone } from './dropzone';
import { getEngine, toUiError, useMockEngine } from './engine-loader';
import { classifyFile, maxBytesFor, type FileKind } from './files';
import { formatBytes } from './format';
import { renderFooter } from './footer';
import { setupPanels } from './panels';
import { setupPreview } from './preview';
import { defaultResolution, setupQuality } from './quality';
import { setupSlots } from './slots';
import { canRender, createStore, type Notice, type State } from './state';
import { countRender } from './usage';

/**
 * Controller: owns the store and every side effect (engine calls, object URLs,
 * timers, beforeunload). View modules only read state and report user intent.
 */
export function startApp(): void {
  const store = createStore({
    phase: 'edit',
    image: null,
    audio: null,
    resolution: defaultResolution(),
    engine: { state: 'idle', ratio: 0 },
    notice: null,
    attempted: false,
    progress: null,
    renderStartedAt: 0,
    result: null,
    resultUrl: null,
    error: null,
  });
  const get = store.get;
  const set = store.set;

  let probeAbort: AbortController | null = null;
  let renderAbort: AbortController | null = null;
  let tickTimer: number | undefined;

  if (useMockEngine) {
    console.info('[sleeve] Using the mock engine (?mock=1).');
    const badge = document.createElement('div');
    badge.textContent = 'MOCK ENGINE (?mock=1): downloads are fake';
    badge.setAttribute('role', 'status');
    badge.style.cssText =
      'position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:9999;padding:4px 10px;' +
      'background:#d00;color:#fff;font:600 12px/1.4 system-ui,sans-serif;border-radius:0 0 6px 6px;pointer-events:none';
    document.body.append(badge);
  }

  // ---- Engine warm-up ------------------------------------------------------

  function preloadEngine(): void {
    const { engine } = get();
    if (engine.state === 'loading' || engine.state === 'ready') return;
    set({ engine: { state: 'loading', ratio: 0 } });
    getEngine()
      .then((e) =>
        e.preload((ratio) => {
          if (get().engine.state === 'loading') set({ engine: { state: 'loading', ratio } });
        }),
      )
      .then(
        () => set({ engine: { state: 'ready', ratio: 1 } }),
        (err) => {
          console.warn('[sleeve] Engine preload failed', err);
          set({ engine: { state: 'failed', ratio: 0 } });
        },
      );
  }

  // ---- Files ---------------------------------------------------------------

  function setImage(file: File): void {
    const old = get().image;
    if (old) URL.revokeObjectURL(old.url);
    set({ image: { file, url: URL.createObjectURL(file) } });
  }

  function removeImage(): void {
    const old = get().image;
    if (old) URL.revokeObjectURL(old.url);
    set({ image: null });
  }

  function setAudio(file: File): void {
    probeAbort?.abort();
    const ac = new AbortController();
    probeAbort = ac;
    set({ audio: { file, probing: true } });

    getEngine()
      .then((e) => e.probeAudio(file, ac.signal))
      .then(
        (info) => {
          if (get().audio?.file !== file) return;
          set({ audio: { file, info, probing: false } });
        },
        (err) => {
          if (ac.signal.aborted || get().audio?.file !== file) return;
          const error = toUiError(err);
          if (error.code === 'engine-load-failed' || error.code === 'unsupported-browser') {
            // Not the file's fault: keep it, let "Create video" retry and report properly.
            set({ audio: { file, probing: false }, engine: { state: 'failed', ratio: 0 } });
          } else {
            set({ audio: { file, probing: false, error } });
          }
        },
      );
  }

  function removeAudio(): void {
    probeAbort?.abort();
    probeAbort = null;
    set({ audio: null });
  }

  function addFiles(files: File[]): void {
    let notice: Notice | null = null;
    const picked: Partial<Record<FileKind, File>> = {};

    for (const file of files) {
      const kind = classifyFile(file);
      if (!kind) {
        notice ??= { key: 'notice.unknownType', params: { name: file.name } };
        continue;
      }
      if (file.size > maxBytesFor(kind)) {
        notice ??= {
          key: kind === 'image' ? 'notice.imageTooLarge' : 'notice.audioTooLarge',
          params: { name: file.name, size: formatBytes(file.size), max: formatBytes(maxBytesFor(kind)) },
        };
        continue;
      }
      if (picked[kind]) {
        notice ??= { key: 'notice.extra', params: { name: picked[kind]!.name } };
        continue;
      }
      picked[kind] = file;
    }

    set({ notice });
    if (picked.image) setImage(picked.image);
    if (picked.audio) setAudio(picked.audio);
    if (picked.image || picked.audio) preloadEngine();
  }

  // ---- Render --------------------------------------------------------------

  function clearResult(): void {
    const { resultUrl } = get();
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    set({ result: null, resultUrl: null });
  }

  async function createVideo(): Promise<void> {
    const s = get();
    if (!canRender(s) || !s.image || !s.audio) {
      if (s.phase === 'edit') set({ attempted: true });
      return;
    }
    clearResult();
    const ac = new AbortController();
    renderAbort = ac;
    set({
      phase: 'rendering',
      notice: null,
      attempted: false,
      error: null,
      progress: { stage: 'loading-engine', ratio: 0 },
      renderStartedAt: Date.now(),
    });
    tickTimer = window.setInterval(() => panels.tick(), 1000);

    try {
      const engine = await getEngine();
      const result = await engine.render({
        image: s.image.file,
        audio: s.audio.file,
        resolution: s.resolution,
        background: '#000000',
        signal: ac.signal,
        onProgress: (p) => {
          if (renderAbort !== ac) return;
          // Keep the bar monotonic even if a stage reports a lower value.
          const ratio = Math.max(get().progress?.ratio ?? 0, p.ratio);
          set({ progress: { stage: p.stage, ratio } });
        },
      });
      if (renderAbort !== ac) return;
      set({
        phase: 'done',
        result,
        resultUrl: URL.createObjectURL(result.blob),
        engine: { state: 'ready', ratio: 1 },
      });
      if (!useMockEngine) countRender();
    } catch (err) {
      if (renderAbort !== ac) return;
      const error = toUiError(err);
      if (error.code === 'aborted' || ac.signal.aborted) {
        set({ phase: 'edit', progress: null, notice: { key: 'notice.cancelled' } });
      } else {
        const audio = get().audio;
        set({
          phase: 'error',
          error,
          // A file the engine can't read must be replaced before trying again.
          audio: error.code === 'unsupported-audio' && audio ? { ...audio, error } : audio,
          engine: error.code === 'engine-load-failed' ? { state: 'failed', ratio: 0 } : get().engine,
        });
      }
    } finally {
      if (renderAbort === ac) renderAbort = null;
      window.clearInterval(tickTimer);
    }
  }

  function cancel(): void {
    renderAbort?.abort();
  }

  function makeAnother(): void {
    clearResult();
    removeImage();
    removeAudio();
    set({ phase: 'edit', notice: null, attempted: false, error: null, progress: null });
  }

  function retry(resolution?: Resolution): void {
    const { error } = get();
    if (error?.code === 'unsupported-image') removeImage();
    set({ phase: 'edit', error: null, progress: null, resolution: resolution ?? get().resolution });
  }

  window.addEventListener('beforeunload', (e) => {
    if (get().phase === 'rendering') {
      e.preventDefault();
      e.returnValue = '';
    }
  });

  // ---- Views ---------------------------------------------------------------

  setupDropzone({
    onFiles: (files) => addFiles(files),
    onRemove: (kind) => {
      set({ notice: null });
      if (kind === 'image') removeImage();
      else removeAudio();
    },
    isEnabled: () => get().phase !== 'rendering',
  });

  const renderPreview = setupPreview({
    onImageMeasured: (url, width, height) => {
      const img = get().image;
      if (img && img.url === url) set({ image: { ...img, width, height } });
    },
    onImageError: (url) => {
      const img = get().image;
      if (img && img.url === url) {
        set({ notice: { key: 'notice.imageUnreadable', params: { name: img.file.name } } });
        removeImage();
      }
    },
  });
  const renderSlots = setupSlots();
  const renderQuality = setupQuality((resolution) => set({ resolution }));
  const panels = setupPanels({
    onCreate: () => void createVideo(),
    onCancel: cancel,
    onAnother: makeAnother,
    onRetry: retry,
  });

  function renderAll(s: State, prev?: State): void {
    document.body.dataset.phase = s.phase;
    renderPreview(s);
    renderSlots(s);
    renderQuality(s);
    panels.render(s, prev);
  }

  store.subscribe((s, prev) => {
    // Adding files after a finished or failed render starts a fresh edit.
    if ((s.phase === 'done' || s.phase === 'error') && (s.image !== prev.image || s.audio !== prev.audio)) {
      if (s.resultUrl) URL.revokeObjectURL(s.resultUrl);
      set({ phase: 'edit', error: null, progress: null, result: null, resultUrl: null });
      return;
    }
    renderAll(s, prev);
  });

  onLocaleChange(() => {
    renderFooter();
    renderAll(get());
  });

  renderFooter();
  renderAll(get());
}
