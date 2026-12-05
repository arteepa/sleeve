import { RESOLUTIONS, type Resolution } from '../engine/types';
import { t } from '../i18n';
import { formatBytes, formatDuration, formatPercent } from './format';
import { canRender, type State } from './state';

export interface PanelHandlers {
  onCreate(): void;
  onCancel(): void;
  onAnother(): void;
  onRetry(resolution?: Resolution): void;
}

const $ = (id: string) => document.getElementById(id)!;

function resolutionLabel(width: number, height: number): string {
  const named = (Object.keys(RESOLUTIONS) as Resolution[]).find(
    (r) => RESOLUTIONS[r].width === width && RESOLUTIONS[r].height === height,
  );
  const name = named ? t(`quality.${named}`) : '';
  return `${width} × ${height}${name && name !== `${height}p` ? ` (${name})` : ''}`;
}

/**
 * The area under the quality control: exactly one of action / progress / done / error,
 * plus the discreet engine download status and the file notice line.
 * Also owns the tab title.
 */
export function setupPanels(h: PanelHandlers) {
  const action = $('panel-action');
  const progress = $('panel-progress');
  const done = $('panel-done');
  const error = $('panel-error');
  const create = $('create') as HTMLButtonElement;
  const actionHint = $('action-hint');
  const notice = $('notice');
  const engineStatus = $('engine-status');
  const download = $('download') as HTMLAnchorElement;
  const retryLower = $('retry-lower') as HTMLButtonElement;
  const details = $('error-details') as HTMLDetailsElement;

  create.addEventListener('click', () => {
    h.onCreate();
    // Pressed again while something is still missing: nudge the hint and the empty slots.
    const s = lastState;
    if (s && s.phase === 'edit' && !canRender(s)) {
      for (const el of [actionHint, ...document.querySelectorAll<HTMLElement>('.slot[data-missing="true"]')]) {
        el.classList.remove('nudge');
        void el.offsetWidth;
        el.classList.add('nudge');
      }
    }
  });
  $('cancel').addEventListener('click', () => h.onCancel());
  $('another').addEventListener('click', () => h.onAnother());
  $('retry').addEventListener('click', () => h.onRetry());
  retryLower.addEventListener('click', () => h.onRetry('1080p'));

  let lastState: State | null = null;

  function renderElapsed(s: State) {
    if (s.phase !== 'rendering') return;
    const sec = (Date.now() - s.renderStartedAt) / 1000;
    $('progress-elapsed').textContent = t('progress.elapsed', { time: formatDuration(sec) });
  }

  function render(s: State, prev?: State) {
    lastState = s;
    action.hidden = s.phase !== 'edit';
    progress.hidden = s.phase !== 'rendering';
    done.hidden = s.phase !== 'done';
    error.hidden = s.phase !== 'error';

    // Action
    const ready = canRender(s);
    // The button lives in the quality row, outside the action panel.
    // Always enabled: pressing it early explains what's missing instead.
    create.hidden = s.phase !== 'edit';
    const missingAudio = !s.audio || !!s.audio.error;
    actionHint.textContent = ready
      ? ''
      : !s.image && !s.audio
        ? s.attempted
          ? t('action.needBoth')
          : ''
        : !s.image
          ? ''
          : missingAudio
            ? t('action.needAudio')
            : s.attempted && s.audio?.probing
              ? t('audio.probing')
              : '';
    actionHint.hidden = !actionHint.textContent;
    actionHint.dataset.alert = String(s.attempted && !ready);

    // Notice
    notice.textContent = s.notice ? t(s.notice.key, s.notice.params) : '';
    notice.hidden = !s.notice;

    // Progress
    if (s.phase === 'rendering') {
      const ratio = s.progress?.ratio ?? 0;
      const pct = Math.round(ratio * 100);
      $('progress-stage').textContent = t(`stage.${s.progress?.stage ?? 'loading-engine'}`);
      $('progress-pct').textContent = formatPercent(ratio);
      $('progress-fill').style.transform = `scaleX(${ratio})`;
      const bar = $('progress-bar');
      bar.setAttribute('aria-valuenow', String(pct));
      bar.setAttribute('aria-valuetext', `${formatPercent(ratio)}, ${t(`stage.${s.progress?.stage ?? 'loading-engine'}`)}`);
      renderElapsed(s);
    }

    // Done
    if (s.phase === 'done' && s.result && s.resultUrl) {
      const r = s.result;
      download.href = s.resultUrl;
      download.download = r.filename;
      $('done-file').textContent = r.filename;
      $('done-size').textContent = formatBytes(r.blob.size);
      $('done-resolution').textContent = resolutionLabel(r.width, r.height);
      $('done-duration').textContent = formatDuration(r.durationSec);
      $('done-time').textContent = formatDuration(r.elapsedMs / 1000);
    }

    // Error
    if (s.phase === 'error' && s.error) {
      $('error-message').textContent = t(`error.${s.error.code}`);
      const memoryIssue = s.error.code === 'out-of-memory' || s.error.code === 'file-too-large';
      retryLower.hidden = !(memoryIssue && s.resolution !== '1080p');
      details.hidden = !s.error.details;
      $('error-log').textContent = s.error.details ?? '';
    }

    // Engine status (discreet). Hidden once ready-and-idle is no longer interesting.
    const e = s.engine;
    engineStatus.dataset.state = e.state;
    engineStatus.textContent =
      e.state === 'loading'
        ? t('engine.loading', { pct: formatPercent(e.ratio) })
        : e.state === 'failed'
          ? t('engine.failed')
          : '';
    engineStatus.hidden = !engineStatus.textContent || s.phase !== 'edit';

    // Tab title
    document.title =
      s.phase === 'rendering'
        ? t('tab.progress', { pct: formatPercent(s.progress?.ratio ?? 0) })
        : s.phase === 'done'
          ? t('tab.done')
          : t('meta.title');

    // Focus follows the flow for keyboard and screen-reader users.
    if (prev && prev.phase !== s.phase) {
      if (s.phase === 'done') download.focus();
      else if (s.phase === 'error') error.focus();
      else if (s.phase === 'edit' && prev.phase !== 'edit') {
        if (canRender(s)) create.focus();
        else document.querySelector<HTMLButtonElement>('#slot-image [data-slot-choose]')?.focus();
      } else if (s.phase === 'rendering') ($('cancel') as HTMLButtonElement).focus();
    }
  }

  return {
    render,
    /** Called once a second while rendering, to update the elapsed time only. */
    tick() {
      if (lastState) renderElapsed(lastState);
    },
  };
}
