import { RESOLUTIONS, type AudioInfo } from '../engine/types';
import { t } from '../i18n';
import { audioFormatName, pcmDepth } from './files';
import { formatBytes, formatDuration, formatSampleRate } from './format';
import type { State } from './state';

function els(kind: 'image' | 'audio') {
  const root = document.getElementById(`slot-${kind}`)!;
  return {
    root,
    name: root.querySelector<HTMLElement>('[data-slot-name]')!,
    meta: root.querySelector<HTMLElement>('[data-slot-meta]')!,
    plan: root.querySelector<HTMLElement>('[data-slot-plan]'),
    warn: root.querySelector<HTMLElement>('[data-slot-warn]')!,
    choose: root.querySelector<HTMLButtonElement>('[data-slot-choose]')!,
    remove: root.querySelector<HTMLButtonElement>('[data-slot-remove]')!,
  };
}

function channelsLabel(n: number): string {
  if (n === 1) return t('audio.mono');
  if (n === 2) return t('audio.stereo');
  return t('audio.channels', { n });
}

/** Plain-language line about what happens to the audio. */
export function audioPlanLine(file: File, info: AudioInfo): string {
  const format = audioFormatName(file, info.codec);
  const rate = formatSampleRate(info.sampleRate);
  if (info.plan === 'pcm') return t('audio.decodeLossless', { format, rate });
  if (info.lossless) {
    const d = pcmDepth(info.codec);
    const depth = d === 'float' ? t('audio.float') : d ? t('audio.bits', { bits: d }) : '';
    return depth
      ? t('audio.copyLossless', { depth, rate, format })
      : t('audio.decodeLossless', { format, rate });
  }
  return t('audio.copyLossy', { format });
}

export function setupSlots(): (s: State) => void {
  const image = els('image');
  const audio = els('audio');

  return (s) => {
    const locked = s.phase === 'rendering';

    // Cover
    const img = s.image;
    image.root.dataset.filled = String(!!img);
    image.root.dataset.missing = String(s.attempted && !img);
    image.name.textContent = img ? img.file.name : t('slot.image.empty');
    image.name.title = img?.file.name ?? '';
    image.meta.textContent = img
      ? [img.width && img.height ? t('slot.image.dims', { w: img.width, h: img.height }) : '', formatBytes(img.file.size)]
          .filter(Boolean)
          .join(' · ')
      : '';
    const target = RESOLUTIONS[s.resolution].height;
    const small = !!img?.height && img.height < target;
    image.warn.hidden = !small;
    image.warn.textContent = small ? t('slot.image.small', { h: target }) : '';

    // Audio
    const a = s.audio;
    audio.root.dataset.filled = String(!!a);
    audio.root.dataset.missing = String(s.attempted && !a);
    audio.root.dataset.error = String(!!a?.error);
    audio.name.textContent = a ? a.file.name : t('slot.audio.empty');
    audio.name.title = a?.file.name ?? '';
    if (!a) {
      audio.meta.textContent = '';
    } else if (a.probing) {
      audio.meta.textContent = `${formatBytes(a.file.size)} · ${t('audio.probing')}`;
    } else if (a.info) {
      audio.meta.textContent = [
        formatDuration(a.info.durationSec),
        channelsLabel(a.info.channels),
        formatBytes(a.file.size),
      ].join(' · ');
    } else {
      audio.meta.textContent = formatBytes(a.file.size);
    }
    const planEl = audio.plan!;
    if (a?.info && !a.error) {
      planEl.hidden = false;
      // Two lines (CSS white-space: pre-line): what happens to the audio, then the output file type.
      planEl.textContent = `${audioPlanLine(a.file, a.info)}\n${t('audio.output', { ext: a.info.container })}`;
    } else {
      planEl.hidden = true;
      planEl.textContent = '';
    }
    audio.warn.hidden = !a?.error;
    audio.warn.textContent = a?.error ? t(`error.${a.error.code}`) : '';

    // Buttons
    for (const [slot, filled, kind] of [
      [image, !!img, 'Image'],
      [audio, !!a, 'Audio'],
    ] as const) {
      slot.choose.textContent = filled ? t('slot.replace') : t('slot.choose');
      slot.choose.setAttribute('aria-label', filled ? t(`slot.replace${kind}`) : t(`slot.choose${kind}`));
      slot.remove.hidden = !filled;
      slot.remove.textContent = t('slot.remove');
      slot.remove.setAttribute('aria-label', t(`slot.remove${kind}`));
      slot.choose.disabled = locked;
      slot.remove.disabled = locked;
    }
  };
}
