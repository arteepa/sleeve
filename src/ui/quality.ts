import type { Resolution } from '../engine/types';
import { t } from '../i18n';
import type { State } from './state';

/** 2160p on desktop; 1080p on low-memory, phone-sized or touch-primary devices. */
export function defaultResolution(): Resolution {
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if (typeof memory === 'number' && memory <= 4) return '1080p';
  const touchPrimary = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
  const phoneSized = Math.min(screen.width, screen.height) < 600;
  if (touchPrimary || phoneSized) return '1080p';
  return '2160p';
}

export function setupQuality(onChange: (r: Resolution) => void): (s: State) => void {
  const fieldset = document.getElementById('quality') as HTMLFieldSetElement;
  const hint = document.getElementById('quality-hint')!;
  const radios = Array.from(fieldset.querySelectorAll<HTMLInputElement>('input[name="resolution"]'));

  fieldset.addEventListener('change', (e) => {
    const input = e.target as HTMLInputElement;
    if (input.name === 'resolution') onChange(input.value as Resolution);
  });

  return (s) => {
    for (const r of radios) r.checked = r.value === s.resolution;
    hint.textContent = t(`quality.${s.resolution}.hint`);
    fieldset.disabled = s.phase === 'rendering';
  };
}
