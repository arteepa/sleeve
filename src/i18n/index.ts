import { en, type MessageKey, type Messages } from './en';
import { es } from './es';
import { APP_NAME, LANG_STORAGE_KEY } from '../ui/config';

export type Locale = 'en' | 'es';
export type { MessageKey };

const dictionaries: Record<Locale, Messages> = { en, es };
const listeners = new Set<(locale: Locale) => void>();

let current: Locale = 'en';

function isLocale(value: unknown): value is Locale {
  return value === 'en' || value === 'es';
}

function readStored(): Locale | null {
  try {
    const v = localStorage.getItem(LANG_STORAGE_KEY);
    return isLocale(v) ? v : null;
  } catch {
    return null;
  }
}

/** ?lang= wins, then the remembered manual choice, then the browser language. */
export function resolveInitialLocale(): Locale {
  const fromUrl = new URLSearchParams(location.search).get('lang');
  if (isLocale(fromUrl)) return fromUrl;
  const stored = readStored();
  if (stored) return stored;
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
  return langs.some((l) => l?.toLowerCase().startsWith('es')) ? 'es' : 'en';
}

export function getLocale(): Locale {
  return current;
}

/** Intl locale tag used for numbers. */
export function intlLocale(): string {
  return current === 'es' ? 'es-MX' : 'en-US';
}

export function t(key: MessageKey, params: Record<string, string | number> = {}): string {
  const template = dictionaries[current][key] ?? en[key];
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    if (name === 'app') return APP_NAME;
    return name in params ? String(params[name]) : match;
  });
}

/**
 * Switch language. `remember` is true for a manual choice from the header switch.
 * A manual choice also drops ?lang= from the URL so the remembered choice applies next time.
 */
export function setLocale(locale: Locale, remember = false): void {
  current = locale;
  if (remember) {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, locale);
    } catch {
      /* private mode: keep the choice for this visit only */
    }
    const url = new URL(location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang', locale);
      history.replaceState(null, '', url);
    }
  }
  applyStaticTranslations();
  listeners.forEach((fn) => fn(locale));
}

export function onLocaleChange(fn: (locale: Locale) => void): void {
  listeners.add(fn);
}

/**
 * Fills elements marked in index.html:
 *   data-i18n="key"                 -> textContent
 *   data-i18n-attr="attr:key;attr:key" -> attributes
 * and keeps <html lang>, <title> and the meta description in sync.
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
  document.documentElement.lang = current === 'es' ? 'es-MX' : 'en';
  document
    .querySelector('meta[name="description"]')
    ?.setAttribute('content', t('meta.description'));
}
