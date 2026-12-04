import { t } from '../i18n';
import { APP_NAME, LINKS } from './config';

/** Text, or a link when a URL is configured in config.ts. */
function linkOrText(label: string, href: string): Node {
  if (!href) return document.createTextNode(label);
  const a = document.createElement('a');
  a.href = href;
  a.rel = 'noopener';
  a.textContent = label;
  return a;
}

export function renderFooter(): void {
  const credit = document.getElementById('footer-credit')!;
  const [before, after = ''] = t('footer.credit').split('{label}');
  credit.replaceChildren(
    document.createTextNode(before),
    linkOrText(t('footer.label'), LINKS.betterFuture),
    document.createTextNode(after),
  );

  document.getElementById('footer-oss')!.replaceChildren(linkOrText(t('footer.oss'), LINKS.repo));

  document.querySelectorAll('[data-app-name]').forEach((el) => {
    el.textContent = APP_NAME;
  });
}
