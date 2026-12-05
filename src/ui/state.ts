import type {
  AudioInfo,
  EngineErrorCode,
  Progress,
  RenderResult,
  Resolution,
} from '../engine/types';
import type { MessageKey } from '../i18n';

export interface ImageSlot {
  file: File;
  /** Object URL for the preview. Revoked when replaced/removed. */
  url: string;
  width?: number;
  height?: number;
}

export interface AudioSlot {
  file: File;
  info?: AudioInfo;
  probing: boolean;
  /** Probe failure; blocks rendering. */
  error?: UiError;
}

export interface UiError {
  code: EngineErrorCode;
  details?: string;
}

export interface Notice {
  key: MessageKey;
  params?: Record<string, string | number>;
}

export type Phase = 'edit' | 'rendering' | 'done' | 'error';

export interface EngineStatus {
  state: 'idle' | 'loading' | 'ready' | 'failed';
  /** 0..1 download progress while loading. */
  ratio: number;
}

export interface State {
  phase: Phase;
  image: ImageSlot | null;
  audio: AudioSlot | null;
  resolution: Resolution;
  engine: EngineStatus;
  /** File feedback (wrong type, too large, cancelled…). Cleared on the next file action. */
  notice: Notice | null;
  /** The user pressed "Create video" before the files were ready: point at what's missing. */
  attempted: boolean;
  progress: Progress | null;
  renderStartedAt: number;
  result: RenderResult | null;
  resultUrl: string | null;
  error: UiError | null;
}

type Listener = (state: State, prev: State) => void;

export interface Store {
  get(): State;
  set(patch: Partial<State>): void;
  subscribe(fn: Listener): void;
}

export function createStore(initial: State): Store {
  let state = initial;
  const listeners = new Set<Listener>();
  return {
    get: () => state,
    set(patch) {
      const prev = state;
      state = { ...state, ...patch };
      listeners.forEach((fn) => fn(state, prev));
    },
    subscribe(fn) {
      listeners.add(fn);
    },
  };
}

export function canRender(s: State): boolean {
  return (
    s.phase === 'edit' &&
    !!s.image &&
    !!s.audio &&
    !s.audio.probing &&
    !s.audio.error
  );
}
