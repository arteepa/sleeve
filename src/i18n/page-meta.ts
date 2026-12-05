/**
 * Per-locale <head> metadata: title, description, canonical, hreflang, Open Graph
 * and JSON-LD. No DOM access: the build writes `headHtml()` into each page, and
 * the page calls `pageMeta()` to update the head in place when the language changes.
 */
import { APP_NAME, AUTHOR_NAME, LINKS, SITE_URL } from '../ui/config.ts';
import { DEFAULT_LOCALE, HTML_LANG, LOCALES, OG_LOCALE, pageUrl, translate, type Locale } from './locales.ts';

/** Social preview image (1200 × 630), served from public/og.png. */
export const OG_IMAGE = { url: new URL('og.png', SITE_URL).href, width: 1200, height: 630 };

export interface PageMeta {
  lang: string;
  title: string;
  description: string;
  url: string;
  ogLocale: string;
  ogLocaleAlternates: string[];
  imageAlt: string;
}

export function pageMeta(locale: Locale): PageMeta {
  return {
    lang: HTML_LANG[locale],
    title: translate(locale, 'meta.title'),
    description: translate(locale, 'meta.description'),
    url: pageUrl(locale),
    ogLocale: OG_LOCALE[locale],
    ogLocaleAlternates: LOCALES.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
    imageAlt: translate(locale, 'meta.imageAlt'),
  };
}

export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function structuredData(locale: Locale, m: PageMeta): string {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: APP_NAME,
    url: m.url,
    description: m.description,
    applicationCategory: 'MultimediaApplication',
    operatingSystem: 'Any (web browser)',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    inLanguage: HTML_LANG[locale],
    isAccessibleForFree: true,
    license: 'https://spdx.org/licenses/GPL-2.0-or-later.html',
    sameAs: [LINKS.repo],
    image: OG_IMAGE.url,
    author: { '@type': 'Person', name: AUTHOR_NAME, url: LINKS.author },
  };
  // "<" escaped so the JSON can never close the <script> element.
  return JSON.stringify(data, null, 2).replace(/</g, '\\u003c');
}

/** Everything locale-specific in <head>, as HTML. */
export function headHtml(locale: Locale): string {
  const m = pageMeta(locale);
  const e = escapeHtml;
  const lines = [
    `<title>${e(m.title)}</title>`,
    `<meta name="description" content="${e(m.description)}" />`,
    `<link rel="canonical" href="${e(m.url)}" />`,
    ...LOCALES.map((l) => `<link rel="alternate" hreflang="${HTML_LANG[l]}" href="${e(pageUrl(l))}" />`),
    `<link rel="alternate" hreflang="x-default" href="${e(pageUrl(DEFAULT_LOCALE))}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${e(APP_NAME)}" />`,
    `<meta property="og:title" content="${e(m.title)}" />`,
    `<meta property="og:description" content="${e(m.description)}" />`,
    `<meta property="og:url" content="${e(m.url)}" />`,
    `<meta property="og:locale" content="${m.ogLocale}" />`,
    ...m.ogLocaleAlternates.map((l) => `<meta property="og:locale:alternate" content="${l}" />`),
    `<meta property="og:image" content="${e(OG_IMAGE.url)}" />`,
    `<meta property="og:image:type" content="image/png" />`,
    `<meta property="og:image:width" content="${OG_IMAGE.width}" />`,
    `<meta property="og:image:height" content="${OG_IMAGE.height}" />`,
    `<meta property="og:image:alt" content="${e(m.imageAlt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<script type="application/ld+json">\n${structuredData(locale, m)}\n</script>`,
  ];
  return lines.join('\n    ');
}
