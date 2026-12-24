import { createRoot } from 'react-dom/client';

import App, { queryClient } from './App';
import { ErrorBoundary } from '@/components/error-boundary';
import {
  getBusiness,
  getGetBusinessQueryKey,
  getListGalleryQueryKey,
  getListMenuQueryKey,
  getListRoomsQueryKey,
  listGallery,
  listMenu,
  listRooms,
  setBaseUrl,
} from './_vendor/api-client-react';

import './index.css';

// Point API calls at the backend. When the frontend and backend are hosted
// on different domains (e.g. frontend on Vercel, backend on Railway), set
// VITE_API_URL to the backend's URL. If unset, API calls stay relative
// (same-origin), which is correct when both are served from one domain.
if (import.meta.env.VITE_API_URL) {
  setBaseUrl(import.meta.env.VITE_API_URL);
}

// The prerendered HTML carries the data it was built from. Seeding the query
// cache with it means the first client render shows the same content that is
// already on screen (no skeleton flash). Fresh data is then fetched quietly in
// the background and swapped in only if the request succeeds — a sleeping or
// unreachable API never replaces good content with an error message.
type SeedData = Partial<Record<'business' | 'menu' | 'rooms' | 'gallery', unknown>>;
const FRESH_FOR_MS = 5 * 60 * 1000;
try {
  const seed = (window as unknown as { __TD_DATA__?: SeedData }).__TD_DATA__;
  if (seed) {
    const sources = [
      ['business', getGetBusinessQueryKey(), getBusiness],
      ['menu', getListMenuQueryKey(), listMenu],
      ['rooms', getListRoomsQueryKey(), listRooms],
      ['gallery', getListGalleryQueryKey(), listGallery],
    ] as const;
    for (const [name, key, load] of sources) {
      if (!seed[name]) continue;
      queryClient.setQueryDefaults(key, { staleTime: FRESH_FOR_MS });
      queryClient.setQueryData(key, seed[name]);
      void (load as () => Promise<unknown>)()
        .then(fresh => queryClient.setQueryData(key, fresh))
        .catch(() => { /* keep the prerendered data */ });
    }
  }
} catch {
  /* seeding is an optimisation only */
}

createRoot(document.getElementById('root')!, {
  // Keeps caught errors off reportError(), which would raise the dev overlay.
  onCaughtError: (error, errorInfo) => {
    console.error(error, errorInfo.componentStack);
  },
}).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
