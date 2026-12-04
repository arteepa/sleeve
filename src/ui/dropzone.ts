import { ANY_ACCEPT, AUDIO_ACCEPT, IMAGE_ACCEPT, type FileKind } from './files';

export interface DropzoneHandlers {
  /** Files from a drop or a picker. `expected` is set when picked from a specific slot. */
  onFiles(files: File[], expected?: FileKind): void;
  onRemove(kind: FileKind): void;
  /** Drops and picks are ignored while this returns false (e.g. during a render). */
  isEnabled(): boolean;
}

/**
 * Wires every way to add a file:
 *  - drag files anywhere on the page (both at once or one by one)
 *  - the empty preview stage (opens a multi-file picker)
 *  - each slot's Choose/Replace and Remove buttons
 */
export function setupDropzone(h: DropzoneHandlers): void {
  const overlay = document.getElementById('drop-overlay')!;
  const pickAny = document.getElementById('pick-any') as HTMLInputElement;
  pickAny.accept = ANY_ACCEPT;

  document.getElementById('stage-pick')!.addEventListener('click', () => {
    if (h.isEnabled()) pickAny.click();
  });
  pickAny.addEventListener('change', () => {
    const files = Array.from(pickAny.files ?? []);
    pickAny.value = '';
    if (files.length) h.onFiles(files);
  });

  for (const kind of ['image', 'audio'] as const) {
    const slot = document.getElementById(`slot-${kind}`)!;
    const input = slot.querySelector<HTMLInputElement>('[data-slot-input]')!;
    input.accept = kind === 'image' ? IMAGE_ACCEPT : AUDIO_ACCEPT;
    slot.querySelector('[data-slot-choose]')!.addEventListener('click', () => {
      if (h.isEnabled()) input.click();
    });
    slot.querySelector('[data-slot-remove]')!.addEventListener('click', () => {
      if (h.isEnabled()) h.onRemove(kind);
    });
    input.addEventListener('change', () => {
      const files = Array.from(input.files ?? []);
      input.value = '';
      if (files.length) h.onFiles(files, kind);
    });
  }

  // Page-wide drag and drop. A depth counter avoids flicker from child dragenter/leave.
  let depth = 0;
  const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files');
  const hide = () => {
    depth = 0;
    overlay.hidden = true;
  };

  window.addEventListener('dragenter', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    depth++;
    if (h.isEnabled()) overlay.hidden = false;
  });
  window.addEventListener('dragover', (e) => {
    if (!hasFiles(e)) return;
    // Always prevent default so a stray drop never navigates away from a render in progress.
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = h.isEnabled() ? 'copy' : 'none';
  });
  window.addEventListener('dragleave', (e) => {
    if (!hasFiles(e)) return;
    depth = Math.max(0, depth - 1);
    if (depth === 0) overlay.hidden = true;
  });
  window.addEventListener('drop', (e) => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    hide();
    if (!h.isEnabled()) return;
    const files = Array.from(e.dataTransfer?.files ?? []);
    if (files.length) h.onFiles(files);
  });
  window.addEventListener('blur', hide);
}
