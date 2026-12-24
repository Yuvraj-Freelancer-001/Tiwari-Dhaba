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
import type { Business, GalleryImage, MenuItem, RoomType } from './_vendor/api-client-react';
import { headTagsHtml, INDEXABLE_PATHS, PAGES, resolveSeo } from './lib/seo-data';

export type SiteData = {
  business: Business;
  menu: MenuItem[];
  rooms: RoomType[];
  gallery: GalleryImage[];
};

export { INDEXABLE_PATHS, PAGES };

export function render(path: string, data: SiteData): { appHtml: string; headHtml: string } {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  client.setQueryData(getGetBusinessQueryKey(), data.business);
  client.setQueryData(getListMenuQueryKey(), data.menu);
  client.setQueryData(getListRoomsQueryKey(), data.rooms);
  client.setQueryData(getListGalleryQueryKey(), data.gallery);

  const appHtml = renderToString(<ServerApp client={client} path={path} />);
  return { appHtml, headHtml: headTagsHtml(resolveSeo(path)) };
}

/** Head tags only — used for pages that stay client-rendered (admin, thank-you…). */
export function headOnly(path: string): string {
  return headTagsHtml(resolveSeo(path));
}
