import { MAX_AUDIO_BYTES, MAX_IMAGE_BYTES } from '../engine/types';

export type FileKind = 'image' | 'audio';

const IMAGE_EXT = ['jpg', 'jpeg', 'png', 'webp'];
const AUDIO_EXT = ['wav', 'wave', 'aiff', 'aif', 'aifc', 'flac', 'mp3', 'm4a', 'aac'];
const IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp'];

export const IMAGE_ACCEPT = [...IMAGE_MIME, ...IMAGE_EXT.map((e) => `.${e}`)].join(',');
export const AUDIO_ACCEPT = ['audio/*', ...AUDIO_EXT.map((e) => `.${e}`)].join(',');
export const ANY_ACCEPT = `${IMAGE_ACCEPT},${AUDIO_ACCEPT}`;

export function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot === -1 ? '' : name.slice(dot + 1).toLowerCase();
}

/** Extension first (MIME types for audio are unreliable across OSes), then MIME. */
export function classifyFile(file: File): FileKind | null {
  const ext = extensionOf(file.name);
  if (IMAGE_EXT.includes(ext)) return 'image';
  if (AUDIO_EXT.includes(ext)) return 'audio';
  if (IMAGE_MIME.includes(file.type)) return 'image';
  if (/^audio\/(wav|x-wav|wave|aiff|x-aiff|flac|x-flac|mpeg|mp3|mp4|x-m4a|aac)$/.test(file.type)) {
    return 'audio';
  }
  return null;
}

export function maxBytesFor(kind: FileKind): number {
  return kind === 'image' ? MAX_IMAGE_BYTES : MAX_AUDIO_BYTES;
}

/** Human format name for the audio summary, from the file and the probed codec. */
export function audioFormatName(file: File, codec: string): string {
  if (codec === 'flac') return 'FLAC';
  if (codec === 'alac') return 'ALAC';
  if (codec === 'mp3') return 'MP3';
  if (codec === 'aac') return 'AAC';
  const ext = extensionOf(file.name);
  if (ext === 'aif' || ext === 'aiff' || ext === 'aifc' || codec.endsWith('be')) return 'AIFF';
  if (ext === 'wav' || ext === 'wave') return 'WAV';
  if (codec.startsWith('pcm_')) return 'PCM';
  return codec.toUpperCase();
}

/** Bit depth from an ffmpeg PCM codec name: pcm_s24le -> 24, pcm_f32le -> 'float'. */
export function pcmDepth(codec: string): number | 'float' | null {
  const m = /^pcm_([suf])(\d+)/.exec(codec);
  if (!m) return null;
  if (m[1] === 'f' && m[2] === '32') return 'float';
  return Number(m[2]);
}
