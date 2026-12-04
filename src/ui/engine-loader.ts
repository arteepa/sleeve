import { EngineError, type Engine, type EngineErrorCode } from '../engine/types';
import type { UiError } from './state';

/** `?mock=1` swaps in the fake engine for UI development. The real engine is the default. */
export const useMockEngine = new URLSearchParams(location.search).get('mock') === '1';

let enginePromise: Promise<Engine> | null = null;

/**
 * Lazily imports the engine module so the page shell renders before ~anything
 * engine-related is fetched. A failed import is retried on the next call.
 */
export function getEngine(): Promise<Engine> {
  if (!enginePromise) {
    const load: Promise<Engine> = useMockEngine
      ? import('./dev-mock-engine').then((m) => m.createMockEngine())
      : import('../engine/index').then((m) => m.createEngine());
    enginePromise = load.catch((err: unknown) => {
      enginePromise = null;
      throw new EngineError('engine-load-failed', 'Could not load the engine module', describe(err));
    });
  }
  return enginePromise;
}

const CODES: EngineErrorCode[] = [
  'unsupported-browser',
  'engine-load-failed',
  'unsupported-audio',
  'unsupported-image',
  'file-too-large',
  'out-of-memory',
  'aborted',
  'render-failed',
];

/**
 * Normalises anything thrown by the engine into a UiError.
 * Checks `code` rather than `instanceof`, so it works even if the error class
 * crosses a module or worker boundary.
 */
export function toUiError(err: unknown): UiError {
  if (err && typeof err === 'object' && 'code' in err) {
    const code = (err as { code: unknown }).code;
    if (CODES.includes(code as EngineErrorCode)) {
      const e = err as EngineError;
      return { code: e.code, details: e.details || e.message || undefined };
    }
  }
  if (err instanceof DOMException && err.name === 'AbortError') return { code: 'aborted' };
  if (err instanceof RangeError || /out of memory|memory access/i.test(describe(err))) {
    return { code: 'out-of-memory', details: describe(err) };
  }
  return { code: 'render-failed', details: describe(err) };
}

function describe(err: unknown): string {
  if (err instanceof Error) return `${err.name}: ${err.message}${err.stack ? `\n${err.stack}` : ''}`;
  return String(err);
}
