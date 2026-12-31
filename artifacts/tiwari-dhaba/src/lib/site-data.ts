import type { Business, GalleryImage, MenuItem, RoomType } from '../_vendor/api-client-react';

/** Everything the build-time prerender needs from the API. */
export type SiteData = {
  business: Business;
  menu: MenuItem[];
  rooms: RoomType[];
  gallery: GalleryImage[];
};
