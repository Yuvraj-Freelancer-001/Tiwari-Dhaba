// Build-time server render. Runs in Node (never shipped to browsers):
//   vite build --ssr src/entry-server.tsx  →  dist/server/entry-server.js
// scripts/prerender.mjs imports it, renders every public route to HTML and
// writes the files into dist/public. The browser still mounts the normal app
// with createRoot, so interactive behaviour is unchanged — crawlers and slow
// phones just get real content in the first HTML response.

import { renderToString } from 'react-dom/server';
import { QueryClient } from '@tanstack/react-query';

import { ServerApp } from './App';
import {
  getGetBusinessQueryKey,
  getListGalleryQueryKey,
  getListMenuQueryKey,
  getListRoomsQueryKey,
} from './_vendor/api-client-react';
import { heroPreloadHtml, pickHeroImage } from './lib/hero';
import { headTagsHtml, INDEXABLE_PATHS, PAGES, resolveSeo } from './lib/seo-data';
import type { SiteData } from './lib/site-data';
import { jsonLdHtml } from './lib/structured-data';

export type { SiteData };
export { INDEXABLE_PATHS, PAGES };
export { llmsTxt } from './lib/llms';

// The two fonts every page uses above the fold.
const FONT_PRELOADS = ['/fonts/dm-sans-latin.woff2', '/fonts/fraunces-latin.woff2']
  .map(href => `<link rel="preload" href="${href}" as="font" type="font/woff2" crossorigin />`)
  .join('\n');

export function render(path: string, data: SiteData): { appHtml: string; headHtml: string } {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  client.setQueryData(getGetBusinessQueryKey(), data.business);
  client.setQueryData(getListMenuQueryKey(), data.menu);
  client.setQueryData(getListRoomsQueryKey(), data.rooms);
  client.setQueryData(getListGalleryQueryKey(), data.gallery);

  const appHtml = renderToString(<ServerApp client={client} path={path} />);
  const heroPreload = path === '/'
    ? heroPreloadHtml(pickHeroImage(data.menu, data.gallery.filter(i => i.imagePath && !i.isPlaceholder)))
    : '';
  const headHtml = [headTagsHtml(resolveSeo(path)), heroPreload, FONT_PRELOADS, jsonLdHtml(path, data)]
    .filter(Boolean)
    .join('\n');
  return { appHtml, headHtml };
}

/** Head tags only — used for pages that stay client-rendered (admin, thank-you…). */
export function headOnly(path: string): string {
  return `${headTagsHtml(resolveSeo(path))}\n${FONT_PRELOADS}`;
}
