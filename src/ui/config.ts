/**
 * Site-wide constants. Rename the product or add links here only.
 */

/** Working product name. Used in the header, <title> and every string with {app}. */
export const APP_NAME = 'sleeve';

/**
 * Public URL of the English page, with the trailing slash. Used for canonical,
 * hreflang, Open Graph and structured data; the page itself only uses relative
 * URLs, so it still runs from any path. public/sitemap.xml and public/llms.txt
 * repeat it: keep them in step.
 */
export const SITE_URL = 'https://tools.artee.xyz/sleeve/';

/** Author name for the structured data (JSON-LD). */
export const AUTHOR_NAME = 'Pablo Artee';

/** Leave empty to render plain text instead of a link. */
export const LINKS = {
  /** The author's site, linked from the footer credit. */
  author: 'https://artee.xyz',
  /** Source code, linked from the footer and the structured data. */
  repo: 'https://github.com/arteepa/sleeve',
};

/** localStorage key for the remembered manual language choice. */
export const LANG_STORAGE_KEY = 'sleeve.lang';
