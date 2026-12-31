// Single source of truth for per-route SEO metadata. Used by:
//  - the build-time prerender (scripts/prerender.mjs via entry-server.tsx), and
//  - the client-side <SeoHead /> that keeps tags right on in-app navigation.
// Titles stay under 60 characters and descriptions under 160.
// Only facts the owner has confirmed appear here — no ratings, no pool.

import { absoluteUrl, OG_IMAGE_HEIGHT, OG_IMAGE_PATH, OG_IMAGE_WIDTH } from './site';

export type PageSeo = {
  title: string;
  description: string;
  /** false → `noindex, follow` and left out of the sitemap. */
  indexable: boolean;
  /** Sitemap hints (indexable pages only). */
  changefreq?: 'daily' | 'weekly' | 'monthly' | 'yearly';
  priority?: number;
};

export const PAGES: Record<string, PageSeo> = {
  '/': {
    title: 'Tiwari Dhaba | Pure Veg Dhaba & Rooms on NH 19, Kanpur',
    description:
      'Pure vegetarian dhaba on NH 19 near Bhaunti, Panki, Kanpur. Open 24 hours. Thalis, paneer, dal and tandoori breads, plus AC and Non-AC rooms and an event lawn.',
    indexable: true,
    changefreq: 'weekly',
    priority: 1.0,
  },
  '/menu': {
    title: 'Pure Veg Menu & Prices | Tiwari Dhaba, Kanpur',
    description:
      'See the full pure vegetarian menu with prices at Tiwari Dhaba, NH 19 Kanpur: thalis, paneer, dal, breads, rice, snacks and drinks. Open 24 hours. Order online.',
    indexable: true,
    changefreq: 'weekly',
    priority: 0.9,
  },
  '/rooms': {
    title: 'AC & Non-AC Rooms near Panki, Kanpur | Tiwari Dhaba',
    description:
      'Stay at Tiwari Dhaba on NH 19 near Panki, Kanpur. AC rooms from ₹1,500 and Non-AC rooms from ₹1,000 per night. Send a booking request online or call.',
    indexable: true,
    changefreq: 'weekly',
    priority: 0.9,
  },
  '/gallery': {
    title: 'Photo Gallery | Tiwari Dhaba, NH 19 Kanpur',
    description:
      'Photos of food, rooms and spaces at Tiwari Dhaba on NH 19, Kanpur. Real photos are added by the owner as they are supplied.',
    indexable: true,
    changefreq: 'monthly',
    priority: 0.5,
  },
  '/reviews': {
    title: 'Google Reviews & Rating | Tiwari Dhaba Kanpur',
    description:
      'Read Tiwari Dhaba reviews on Google and share your own experience of the pure vegetarian dhaba on NH 19, Kanpur.',
    indexable: true,
    changefreq: 'monthly',
    priority: 0.6,
  },
  '/event-lawn': {
    title: 'Event Lawn near Panki, Kanpur | Tiwari Dhaba',
    description:
      'Plan a function at the Tiwari Dhaba event lawn on NH 19 near Panki, Kanpur. Pure vegetarian food and rooms on site. Call or WhatsApp to check dates.',
    indexable: true,
    changefreq: 'monthly',
    priority: 0.8,
  },
  '/contact': {
    title: 'Contact, Phone & Directions | Tiwari Dhaba Kanpur',
    description:
      'Call or WhatsApp Tiwari Dhaba, open 24 hours on NH 19 near Bhaunti, Panki, Kanpur 208020. Get directions on Google Maps and see the address.',
    indexable: true,
    changefreq: 'monthly',
    priority: 0.8,
  },
  '/privacy-policy': {
    title: 'Privacy Information | Tiwari Dhaba',
    description:
      'How Tiwari Dhaba uses details submitted through online orders, room booking requests and owner-managed photos.',
    indexable: true,
    changefreq: 'yearly',
    priority: 0.2,
  },
  '/rate': {
    title: 'Rate Your Experience | Tiwari Dhaba Kanpur',
    description:
      'Tell us about your visit to Tiwari Dhaba, then share it as a Google review in one tap.',
    indexable: false,
  },
  '/thank-you': {
    title: 'Thank You | Tiwari Dhaba',
    description: 'Thank you for visiting Tiwari Dhaba online.',
    indexable: false,
  },
  '/order-confirmation': {
    title: 'Order Confirmation | Tiwari Dhaba',
    description: 'Your Tiwari Dhaba order confirmation.',
    indexable: false,
  },
  '/booking-confirmation': {
    title: 'Booking Request Confirmation | Tiwari Dhaba',
    description: 'Your Tiwari Dhaba room booking request confirmation.',
    indexable: false,
  },
  '/admin': {
    title: 'Owner Access | Tiwari Dhaba',
    description: 'Owner access for managing the Tiwari Dhaba menu, rooms, orders and bookings.',
    indexable: false,
  },
  '/404': {
    title: 'Page Not Found | Tiwari Dhaba',
    description: 'This Tiwari Dhaba page could not be found.',
    indexable: false,
  },
};

/** Routes that are pre-rendered with real content and listed in the sitemap. */
export const INDEXABLE_PATHS = Object.keys(PAGES).filter(p => PAGES[p].indexable);

export type ResolvedSeo = {
  path: string;
  title: string;
  description: string;
  robots: string;
  canonical: string;
  ogImage: string;
  ogImageWidth: number;
  ogImageHeight: number;
  ogImageAlt: string;
};

export function resolveSeo(rawPath: string): ResolvedSeo {
  const path = (rawPath.split('?')[0].split('#')[0] || '/').replace(/(.)\/+$/, '$1');
  const page = PAGES[path] ?? PAGES['/404'];
  return {
    path,
    title: page.title,
    description: page.description,
    robots: page.indexable
      ? 'index, follow, max-image-preview:large, max-snippet:-1'
      : 'noindex, follow',
    canonical: absoluteUrl(PAGES[path] ? path : '/404'),
    ogImage: absoluteUrl(OG_IMAGE_PATH),
    ogImageWidth: OG_IMAGE_WIDTH,
    ogImageHeight: OG_IMAGE_HEIGHT,
    ogImageAlt: 'Tiwari Dhaba, pure vegetarian dhaba on NH 19, Kanpur — open 24 hours',
  };
}

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/** The <title> + <meta>/<link> block that goes in <head> (as an HTML string). */
export function headTagsHtml(seo: ResolvedSeo): string {
  const noIndexPage = seo.robots.startsWith('noindex');
  const lines = [
    `<title>${esc(seo.title)}</title>`,
    `<meta name="description" content="${esc(seo.description)}" />`,
    `<meta name="robots" content="${esc(seo.robots)}" />`,
    // 404 / private pages should not advertise a canonical of their own.
    ...(seo.path === '/404' ? [] : [`<link rel="canonical" href="${esc(seo.canonical)}" />`]),
    `<meta property="og:site_name" content="Tiwari Dhaba" />`,
    `<meta property="og:locale" content="en_IN" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${esc(seo.title)}" />`,
    `<meta property="og:description" content="${esc(seo.description)}" />`,
    `<meta property="og:url" content="${esc(seo.canonical)}" />`,
    `<meta property="og:image" content="${esc(seo.ogImage)}" />`,
    `<meta property="og:image:width" content="${seo.ogImageWidth}" />`,
    `<meta property="og:image:height" content="${seo.ogImageHeight}" />`,
    `<meta property="og:image:alt" content="${esc(seo.ogImageAlt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(seo.title)}" />`,
    `<meta name="twitter:description" content="${esc(seo.description)}" />`,
    `<meta name="twitter:image" content="${esc(seo.ogImage)}" />`,
    `<meta name="twitter:image:alt" content="${esc(seo.ogImageAlt)}" />`,
  ];
  void noIndexPage;
  return lines.join('\n');
}
