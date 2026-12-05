import { t } from '../i18n';
import type { State } from './state';

export interface PreviewHandlers {
  onImageMeasured(url: string, width: number, height: number): void;
  onImageError(url: string): void;
}

/**
 * The 16:9 black stage. The cover uses object-fit: contain, which is exactly the
 * engine's framing: fit inside the frame, centered, never cropped.
 * Without a cover the stage is an empty black frame, with no text; files are dropped anywhere on the page.
 */
export function setupPreview(h: PreviewHandlers): (s: State) => void {
  const stage = document.getElementById('stage')!;
  const img = document.getElementById('stage-img') as HTMLImageElement;
  const caption = document.getElementById('stage-caption')!;

  img.addEventListener('load', () => {
    stage.dataset.state = 'filled';
    h.onImageMeasured(img.src, img.naturalWidth, img.naturalHeight);
  });
  img.addEventListener('error', () => {
    if (img.getAttribute('src')) h.onImageError(img.src);
  });

  return (s) => {
    const url = s.image?.url ?? '';
    if (img.getAttribute('src') !== url) {
      if (url) {
        stage.dataset.state = 'loading';
        img.src = url;
      } else {
        img.removeAttribute('src');
        stage.dataset.state = 'empty';
      }
    }
    const hasImage = !!url;
    img.hidden = !hasImage;
    img.alt = hasImage ? t('stage.alt') : '';
    // Keep the caption's space so the layout doesn't jump when the cover arrives.
    caption.style.visibility = hasImage ? '' : 'hidden';
  };
}
