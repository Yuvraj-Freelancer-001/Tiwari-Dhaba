import type { GalleryImage, MenuItem } from '../_vendor/api-client-react';

// The home-page hero image. Shared by the page component and the build-time
// <head> (which preloads exactly the file the browser will use, so the
// Largest Contentful Paint request starts immediately).

export const HERO_DEFAULT = '/tiwari-dhaba-feast.webp';
export const HERO_WIDTH = 840;
export const HERO_HEIGHT = 1024;
export const HERO_SIZES = '(min-width: 900px) 480px, min(88vw, 390px)';
const HERO_VARIANTS = [360, 540, 840] as const;

export function pickHeroImage(menu: MenuItem[] = [], gallery: GalleryImage[] = []): string {
  return (
    menu.find(item => item.available && item.imagePath)?.imagePath ||
    gallery.find(item => item.imagePath && !item.isPlaceholder)?.imagePath ||
    HERO_DEFAULT
  );
}

export const isDefaultHero = (src: string) => src === HERO_DEFAULT;

export function heroSrcSet(ext: 'avif' | 'webp'): string {
  return HERO_VARIANTS.map(w => `/tiwari-dhaba-feast-${w}.${ext} ${w}w`).join(', ');
}

/** <link rel="preload"> for the LCP image (string for the prerendered <head>). */
export function heroPreloadHtml(src: string): string {
  if (isDefaultHero(src)) {
    return `<link rel="preload" as="image" type="image/avif" imagesrcset="${heroSrcSet('avif')}" imagesizes="${HERO_SIZES}" fetchpriority="high" />`;
  }
  return `<link rel="preload" as="image" href="${src.replace(/"/g, '&quot;')}" fetchpriority="high" />`;
}
