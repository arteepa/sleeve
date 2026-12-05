/**
 * Writes the text into the HTML at build time, one page per locale, so search
 * engines and assistants that don't run JavaScript read the real content:
 *
 *   index.html     English, served at /
 *   es/index.html  Spanish, served at /es/ (generated from the same index.html)
 *
 * It fills, from src/i18n/*.ts (the only source of the strings):
 *   data-i18n="key"                     -> text content (the page also does this at runtime)
 *   data-i18n-attr="attr:key;attr:key"  -> attributes   (the page also does this at runtime)
 *   data-i18n-initial="key"             -> initial text only; the UI scripts own it afterwards
 *   <!--i18n-head-->                    -> title, description, canonical, hreflang, Open Graph, JSON-LD
 *   <html lang>, #footer-credit, #footer-oss
 *
 * In dev, /es/ falls back to index.html and is rendered in Spanish from the request URL.
 * es/index.html is a virtual build input: Vite computes its relative asset paths
 * (../assets/…) itself, and both pages share the same JS, CSS and ffmpeg/ files.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { IndexHtmlTransformContext, Plugin } from 'vite';
import { DEFAULT_LOCALE, HTML_LANG, LOCALES, localePath, translate, type Locale, type MessageKey } from '../src/i18n/locales.ts';
import { en } from '../src/i18n/en.ts';
import { escapeHtml, headHtml } from '../src/i18n/page-meta.ts';
import { LINKS } from '../src/ui/config.ts';

const OTHER_LOCALES = LOCALES.filter((l) => l !== DEFAULT_LOCALE);

function msg(locale: Locale, key: string): string {
  if (!(key in en)) throw new Error(`i18n-pages: unknown message key "${key}" in index.html`);
  return translate(locale, key as MessageKey);
}

function linkOrText(label: string, href: string): string {
  return href ? `<a href="${escapeHtml(href)}" rel="noopener">${escapeHtml(label)}</a>` : escapeHtml(label);
}

/** Same output as renderFooter() in src/ui/footer.ts. */
function footerCredit(locale: Locale): string {
  const [before, after = ''] = translate(locale, 'footer.credit').split('{label}');
  return escapeHtml(before) + linkOrText(translate(locale, 'footer.label'), LINKS.author) + escapeHtml(after);
}

export function renderLocale(html: string, locale: Locale): string {
  const fillText = (attr: string) =>
    new RegExp(`<([a-zA-Z][\\w-]*)\\b([^>]*?\\s${attr}="([^"]+)"[^>]*)>[^<]*</\\1>`, 'g');

  let out = html
    .replace(/<html\b([^>]*?)\slang="[^"]*"/, `<html$1 lang="${HTML_LANG[locale]}"`)
    .replace('<!--i18n-head-->', headHtml(locale))
    .replace(fillText('data-i18n'), (_m, tag: string, attrs: string, key: string) =>
      `<${tag}${attrs}>${escapeHtml(msg(locale, key))}</${tag}>`,
    )
    .replace(fillText('data-i18n-initial'), (_m, tag: string, attrs: string, key: string) =>
      `<${tag}${attrs}>${escapeHtml(msg(locale, key))}</${tag}>`,
    )
    .replace(/<([a-zA-Z][\w-]*)\b([^>]*?\sdata-i18n-attr="([^"]+)"[^>]*)>/g, (_m, tag: string, attrs: string, spec: string) => {
      for (const pair of spec.split(';')) {
        const [attr, key] = pair.split(':').map((s) => s.trim());
        if (!attr || !key) continue;
        const value = `${attr}="${escapeHtml(msg(locale, key))}"`;
        const existing = new RegExp(`\\s${attr}="[^"]*"`);
        attrs = existing.test(attrs) ? attrs.replace(existing, ` ${value}`) : `${attrs} ${value}`;
      }
      return `<${tag}${attrs}>`;
    })
    .replace(/(<p id="footer-credit">)(<\/p>)/, `$1${footerCredit(locale)}$2`)
    .replace(/(<p id="footer-oss">)(<\/p>)/, `$1${linkOrText(translate(locale, 'footer.oss'), LINKS.repo)}$2`);

  if (out.includes('<!--i18n-head-->')) throw new Error('i18n-pages: head placeholder not replaced');
  return out;
}

/** Which locale an HTML request is for, or null for other pages (engine-test.html). */
function localeForPage(ctx: IndexHtmlTransformContext): Locale | null {
  if (ctx.originalUrl) {
    // Dev server: /es/ falls back to /index.html; the original URL says which page it is.
    if (ctx.path !== '/index.html') return null;
    const path = new URL(ctx.originalUrl, 'http://x').pathname;
    return OTHER_LOCALES.find((l) => new RegExp(`^/${l}(/|$)`).test(path)) ?? DEFAULT_LOCALE;
  }
  // Build: /index.html, /es/index.html
  if (ctx.path === '/index.html') return DEFAULT_LOCALE;
  return OTHER_LOCALES.find((l) => ctx.path === `/${localePath(l)}index.html`) ?? null;
}

export function i18nPages(): Plugin {
  let root = process.cwd();
  const virtualPages = () => OTHER_LOCALES.map((l) => join(root, localePath(l), 'index.html'));

  return {
    name: 'i18n-pages',
    enforce: 'pre',
    config(config, { command }) {
      if (command !== 'build') return;
      root = config.root ?? process.cwd();
      return {
        build: {
          rollupOptions: {
            input: Object.fromEntries(OTHER_LOCALES.map((l, i) => [l, virtualPages()[i]])),
          },
        },
      };
    },
    configResolved(config) {
      root = config.root;
    },
    resolveId(id) {
      return virtualPages().includes(id) ? id : null;
    },
    load(id) {
      return virtualPages().includes(id) ? readFileSync(join(root, 'index.html'), 'utf8') : null;
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const locale = localeForPage(ctx);
        return locale ? renderLocale(html, locale) : html;
      },
    },
  };
}
