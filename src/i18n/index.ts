import { LANG_STORAGE_KEY } from '../ui/config';
import { DEFAULT_LOCALE, INTL_LOCALE, isLocale, localePath, translate, type Locale, type MessageKey } from './locales';
import { pageMeta } from './page-meta';

export type { Locale, MessageKey };

const listeners = new Set<(locale: Locale) => void>();

/**
 * The locale this HTML file was built for: index.html is English, es/index.html
 * is Spanish (the build writes <html lang>). Read once, before anything changes it.
 */
const pageLocale: Locale = document.documentElement.lang.toLowerCase().startsWith('es') ? 'es' : 'en';

/**
 * Path of the English page (the site root), e.g. /sleeve/. Derived from the URL
 * this page was loaded at, so the site keeps working from any subpath.
 */
const rootPath: string = (() => {
  let p = location.pathname.replace(/index\.html$/, '');
  if (pageLocale !== DEFAULT_LOCALE) p = p.replace(new RegExp(`${pageLocale}/?$`), '');
  return p.endsWith('/') ? p : `${p}/`;
})();

let current: Locale = pageLocale;

function readStored(): Locale | null {
  try {
    const v = localStorage.getItem(LANG_STORAGE_KEY);
    return isLocale(v) ? v : null;
  } catch {
    return null;
  }
}

function browserPrefersSpanish(): boolean {
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
  return langs.some((l) => l?.toLowerCase().startsWith('es'));
}

/**
 * Which language to show on load:
 * 1. ?lang=en|es wins (the URL path is left as is).
 * 2. A locale URL (es/) always shows its language.
 * 3. At the root: the remembered manual choice, else Spanish for a Spanish browser,
 *    else English. Switching away from English also moves the URL to es/.
 */
export function resolveInitialLocale(): { locale: Locale; syncUrl: boolean } {
  const fromUrl = new URLSearchParams(location.search).get('lang');
  if (isLocale(fromUrl)) return { locale: fromUrl, syncUrl: false };
  if (pageLocale !== DEFAULT_LOCALE) return { locale: pageLocale, syncUrl: false };
  const locale = readStored() ?? (browserPrefersSpanish() ? 'es' : DEFAULT_LOCALE);
  return { locale, syncUrl: locale !== pageLocale };
}

export function getLocale(): Locale {
  return current;
}

/** Intl locale tag used for numbers. */
export function intlLocale(): string {
  return INTL_LOCALE[current];
}

export function t(key: MessageKey, params: Record<string, string | number> = {}): string {
  return translate(current, key, params);
}

/**
 * Points the address bar at a locale's own URL without reloading (files loaded
 * in the page stay in memory). ?lang= is dropped: the path now says the language.
 */
function replaceUrl(locale: Locale): void {
  const url = new URL(location.href);
  url.pathname = rootPath + localePath(locale);
  url.searchParams.delete('lang');
  if (url.href !== location.href) history.replaceState(history.state, '', url);
}

/**
 * Switch language in place.
 * - `remember`: a manual choice from the header switch, stored for later visits.
 * - `syncUrl`: also move the address bar to the locale's URL (history.replaceState).
 */
export function setLocale(locale: Locale, { remember = false, syncUrl = false } = {}): void {
  current = locale;
  if (remember) {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, locale);
    } catch {
      /* private mode: keep the choice for this visit only */
    }
  }
  if (syncUrl) replaceUrl(locale);
  applyStaticTranslations();
  listeners.forEach((fn) => fn(locale));
}

export function onLocaleChange(fn: (locale: Locale) => void): void {
  listeners.add(fn);
}

function setContent(selector: string, value: string): void {
  document.head.querySelector(selector)?.setAttribute('content', value);
}

/** Keeps <html lang>, <title>, description, canonical and Open Graph in step with the language. */
function applyHead(): void {
  const m = pageMeta(current);
  document.documentElement.lang = m.lang;
  document.title = m.title;
  setContent('meta[name="description"]', m.description);
  document.head.querySelector('link[rel="canonical"]')?.setAttribute('href', m.url);
  setContent('meta[property="og:title"]', m.title);
  setContent('meta[property="og:description"]', m.description);
  setContent('meta[property="og:url"]', m.url);
  setContent('meta[property="og:locale"]', m.ogLocale);
  document.head
    .querySelectorAll('meta[property="og:locale:alternate"]')
    .forEach((el, i) => el.setAttribute('content', m.ogLocaleAlternates[i] ?? ''));
  setContent('meta[property="og:image:alt"]', m.imageAlt);
}

/**
 * Fills elements marked in index.html (the build does the same, see
 * scripts/vite-i18n-pages.ts, so the HTML already holds the text):
 *   data-i18n="key"                    -> textContent
 *   data-i18n-attr="attr:key;attr:key" -> attributes
 * and keeps the <head> in sync.
 */
export function applyStaticTranslations(root: ParentNode = document): void {
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n as MessageKey);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-attr]').forEach((el) => {
    for (const pair of (el.dataset.i18nAttr ?? '').split(';')) {
      const [attr, key] = pair.split(':').map((s) => s.trim());
      if (attr && key) el.setAttribute(attr, t(key as MessageKey));
    }
  });
  applyHead();
}
