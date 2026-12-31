// JSON-LD for the prerendered pages. Rules followed here:
//  - every value comes from the owner-confirmed business constants or from the
//    same API data the page displays;
//  - NO aggregateRating / review markup (the rating is not verified here and
//    self-serving review markup is not eligible for rich results);
//  - NO swimming pool or other unconfirmed amenity;
//  - all URLs are absolute and built from SITE_URL.

import {
  BUSINESS_ADDRESS,
  BUSINESS_NAME,
  BUSINESS_PHONE_E164,
  GOOGLE_MAPS_URL, INSTAGRAM_URL,
} from './business';
import { buildFaq } from './faq';
import { PAGES } from './seo-data';
import { absoluteUrl, OG_IMAGE_PATH, SITE_URL } from './site';
import type { SiteData } from './site-data';

const BUSINESS_ID = `${SITE_URL}/#business`;
const MENU_ID = `${SITE_URL}/menu#menu`;
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function priceRange(data: SiteData): string | undefined {
  const prices = data.menu
    .filter(item => item.available && !item.priceIsPlaceholder && item.price > 0)
    .map(item => item.price);
  if (!prices.length) return undefined;
  return `₹${Math.min(...prices)}–₹${Math.max(...prices)}`;
}

function businessNode(data: SiteData) {
  return {
    '@type': ['Restaurant', 'LodgingBusiness', 'EventVenue'],
    '@id': BUSINESS_ID,
    name: BUSINESS_NAME,
    url: absoluteUrl('/'),
    description:
      'Pure vegetarian dhaba on NH 19 near Bhaunti, Panki, Kanpur, open 24 hours every day, with AC and Non-AC rooms and an event lawn.',
    image: [absoluteUrl(OG_IMAGE_PATH)],
    telephone: BUSINESS_PHONE_E164,
    address: {
      '@type': 'PostalAddress',
      streetAddress: `${BUSINESS_ADDRESS.line1}, ${BUSINESS_ADDRESS.line2}`,
      addressLocality: BUSINESS_ADDRESS.locality,
      addressRegion: BUSINESS_ADDRESS.region,
      postalCode: BUSINESS_ADDRESS.postalCode,
      addressCountry: BUSINESS_ADDRESS.country,
    },
    geo: { '@type': 'GeoCoordinates', latitude: 26.4511796, longitude: 80.197233 },
    hasMap: GOOGLE_MAPS_URL,
    openingHoursSpecification: [
      { '@type': 'OpeningHoursSpecification', dayOfWeek: DAYS, opens: '00:00', closes: '23:59' },
    ],
    servesCuisine: ['North Indian', 'Vegetarian'],
    ...(priceRange(data) ? { priceRange: priceRange(data) } : {}),
    currenciesAccepted: 'INR',
    hasMenu: { '@id': MENU_ID },
    amenityFeature: [
      { '@type': 'LocationFeatureSpecification', name: 'Air-conditioned rooms', value: true },
      { '@type': 'LocationFeatureSpecification', name: 'Open parking for cars, trucks and buses', value: true },
    ],
    containsPlace: data.rooms.map(room => ({
      '@type': 'HotelRoom',
      name: room.name,
      description:
        room.priceIsPlaceholder || room.pricePerNight <= 0
          ? room.description
          : `${room.description} ₹${room.pricePerNight.toLocaleString('en-IN')} per night.`,
      url: absoluteUrl('/rooms'),
    })),
    sameAs: [GOOGLE_MAPS_URL, INSTAGRAM_URL],
  };
}

function menuNode(data: SiteData) {
  const byCategory = new Map<string, SiteData['menu']>();
  for (const item of data.menu.filter(i => i.available)) {
    byCategory.set(item.category, [...(byCategory.get(item.category) ?? []), item]);
  }
  return {
    '@type': 'Menu',
    '@id': MENU_ID,
    name: `${BUSINESS_NAME} menu`,
    url: absoluteUrl('/menu'),
    inLanguage: 'en-IN',
    hasMenuSection: [...byCategory.entries()].map(([category, items]) => ({
      '@type': 'MenuSection',
      name: category,
      hasMenuItem: items.map(item => ({
        '@type': 'MenuItem',
        name: item.name,
        ...(item.description ? { description: item.description } : {}),
        suitableForDiet: 'https://schema.org/VegetarianDiet',
        ...(item.priceIsPlaceholder || item.price <= 0
          ? {}
          : { offers: { '@type': 'Offer', price: item.price, priceCurrency: 'INR' } }),
      })),
    })),
  };
}

function breadcrumb(path: string) {
  if (path === '/') return null;
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
      { '@type': 'ListItem', position: 2, name: PAGES[path]?.title.split('|')[0].trim() ?? path, item: absoluteUrl(path) },
    ],
  };
}

export function buildJsonLd(path: string, data: SiteData): object | null {
  if (!PAGES[path]?.indexable) return null;
  const graph: object[] = [businessNode(data)];

  if (path === '/') {
    graph.unshift({
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: absoluteUrl('/'),
      name: BUSINESS_NAME,
      inLanguage: 'en-IN',
      publisher: { '@id': BUSINESS_ID },
    });
    graph.push({
      '@type': 'FAQPage',
      mainEntity: buildFaq(data.rooms).map(({ q, a }) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: a },
      })),
    });
  }
  if (path === '/menu') graph.push(menuNode(data));

  const crumbs = breadcrumb(path);
  if (crumbs) graph.push(crumbs);
  return { '@context': 'https://schema.org', '@graph': graph };
}

function safeJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function jsonLdHtml(path: string, data: SiteData): string {
  const graph = buildJsonLd(path, data);
  return graph ? `<script type="application/ld+json">${safeJson(graph)}</script>` : '';
}
