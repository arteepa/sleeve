/**
 * Locale data and helpers with no DOM access, shared by the page (src/i18n/index.ts)
 * and the build (scripts/vite-i18n-pages.ts), which writes the text into the HTML.
 */
import { en, type MessageKey, type Messages } from './en.ts';
import { es } from './es.ts';
import { APP_NAME, SITE_URL } from '../ui/config.ts';

export type Locale = 'en' | 'es';
export type { MessageKey };

export const LOCALES: readonly Locale[] = ['en', 'es'];
export const DEFAULT_LOCALE: Locale = 'en';

const dictionaries: Record<Locale, Messages> = { en, es };

/** `<html lang>` and hreflang value. */
export const HTML_LANG: Record<Locale, string> = { en: 'en', es: 'es' };
/** Open Graph locale. */
export const OG_LOCALE: Record<Locale, string> = { en: 'en_US', es: 'es_MX' };
/** Intl locale tag used for numbers. */
export const INTL_LOCALE: Record<Locale, string> = { en: 'en-US', es: 'es-MX' };

export function isLocale(value: unknown): value is Locale {
  return value === 'en' || value === 'es';
}

export function translate(
  locale: Locale,
  key: MessageKey,
  params: Record<string, string | number> = {},
): string {
  const template = dictionaries[locale][key] ?? en[key];
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    if (name === 'app') return APP_NAME;
    return name in params ? String(params[name]) : match;
  });
}

/** Path of a locale's page relative to the site root: '' for English, 'es/' for Spanish. */
export function localePath(locale: Locale): string {
  return locale === DEFAULT_LOCALE ? '' : `${locale}/`;
}

/** Absolute public URL of a locale's page. */
export function pageUrl(locale: Locale): string {
  return new URL(localePath(locale), SITE_URL).href;
}
