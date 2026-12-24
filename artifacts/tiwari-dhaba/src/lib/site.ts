// Site-wide URL helpers. SITE_URL is injected at build time (vite `define`)
// from the SITE_URL environment variable, so switching to a custom domain
// later is one env change — no code edits.

declare const __SITE_URL__: string | undefined;

const FALLBACK_SITE_URL = 'https://tiwari-dhaba-navy.vercel.app';

export const SITE_URL: string = (
  (typeof __SITE_URL__ === 'string' && __SITE_URL__.trim()) || FALLBACK_SITE_URL
).replace(/\/+$/, '');

// 1200x630 PNG, referenced by absolute URL in Open Graph / Twitter tags.
export const OG_IMAGE_PATH = '/og-tiwari-dhaba.png';
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;

export function absoluteUrl(path = '/'): string {
  const clean = path.split('?')[0].split('#')[0] || '/';
  const normalized = clean.startsWith('/') ? clean : `/${clean}`;
  if (normalized === '/') return `${SITE_URL}/`;
  return `${SITE_URL}${normalized.replace(/\/+$/, '')}`;
}
