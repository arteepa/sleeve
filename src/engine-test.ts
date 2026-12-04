// Throwaway page for exercising the engine. Not part of the product.
import { createEngine, type Resolution } from './engine/index';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const logEl = $<HTMLPreElement>('log');
const bar = $<HTMLProgressElement>('bar');
const params = new URLSearchParams(location.search);

const engine = createEngine();
let ctrl: AbortController | null = null;
const t0 = performance.now();

function log(...a: unknown[]) {
  const line = `[${((performance.now() - t0) / 1000).toFixed(2)}s] ${a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join(' ')}`;
  logEl.textContent += line + '\n';
  logEl.scrollTop = logEl.scrollHeight;
  console.log(line);
}

declare global {
  interface Window {
    __engineTest: { state: string; result?: unknown; error?: unknown; progress: unknown[] };
  }
}
window.__engineTest = { state: 'idle', progress: [] };

async function fetchTestFile(name: string): Promise<File> {
  const r = await fetch(`/__test-assets/${encodeURIComponent(name)}`);
  if (!r.ok) throw new Error(`fetch ${name}: ${r.status}`);
  return new File([await r.blob()], name);
}

async function getFiles(): Promise<{ image?: File; audio?: File }> {
  const image = $<HTMLInputElement>('image').files?.[0] ?? (params.get('image') ? await fetchTestFile(params.get('image')!) : undefined);
  const audio = $<HTMLInputElement>('audio').files?.[0] ?? (params.get('audio') ? await fetchTestFile(params.get('audio')!) : undefined);
  return { image, audio };
}

$('probe').onclick = async () => {
  const { audio } = await getFiles();
  if (!audio) return log('no audio');
  try {
    log('probe', await engine.probeAudio(audio));
  } catch (e) {
    log('probe error', { code: (e as { code?: string }).code, message: String(e), details: (e as { details?: string }).details });
  }
};

$('abort').onclick = () => ctrl?.abort();

async function render() {
  const { image, audio } = await getFiles();
  if (!image || !audio) return log('need image + audio');
  const resolution = (params.get('res') ?? $<HTMLSelectElement>('res').value) as Resolution;
  ctrl = new AbortController();
  const abortAfter = Number(params.get('abortAfter'));
  if (abortAfter) setTimeout(() => ctrl?.abort(), abortAfter);
  window.__engineTest = { state: 'running', progress: [] };
  let lastStage = '';
  log('render', { image: image.name, audio: audio.name, resolution });
  try {
    const res = await engine.render({
      image,
      audio,
      resolution,
      background: params.get('bg') ?? $<HTMLInputElement>('bg').value,
      signal: ctrl.signal,
      onProgress: (p) => {
        bar.value = p.ratio;
        window.__engineTest.progress.push([Math.round(performance.now() - t0), p.stage, +p.ratio.toFixed(4)]);
        if (p.stage !== lastStage) log('stage', p.stage, p.ratio.toFixed(3));
        lastStage = p.stage;
      },
    });
    const summary = { ...res, blob: undefined, size: res.blob.size };
    log('done', summary);
    const a = $<HTMLAnchorElement>('dl');
    a.href = URL.createObjectURL(res.blob);
    a.download = res.filename;
    a.hidden = false;
    if (params.get('save')) {
      const name = params.get('saveAs') ?? `${resolution}-${res.filename}`;
      log('saved', await saveBlob(name, res.blob));
    }
    window.__engineTest = { ...window.__engineTest, state: 'done', result: summary };
  } catch (e) {
    const err = { code: (e as { code?: string }).code, message: String(e), details: (e as { details?: string }).details };
    log('render error', err);
    window.__engineTest = { ...window.__engineTest, state: 'error', error: err };
  }
}
$('render').onclick = render;

/** Dev-only: uploads in 64 MiB chunks (a single >1 GB fetch body fails in Chromium). */
async function saveBlob(name: string, blob: Blob): Promise<string> {
  const CHUNK = 64 * 1024 * 1024;
  let text = '';
  for (let off = 0; off < Math.max(1, blob.size); off += CHUNK) {
    const r = await fetch(`/__save?name=${encodeURIComponent(name)}${off ? '&append=1' : ''}`, {
      method: 'POST',
      body: blob.slice(off, off + CHUNK),
    });
    text = await r.text();
  }
  return text;
}
(window as unknown as { saveBlob: typeof saveBlob }).saveBlob = saveBlob;

if (params.get('run')) void render();
