// Single source of truth for Tiwari Dhaba's real-world business details.
export const INSTAGRAM_URL = 'https://www.instagram.com/tiwaridhaba_/';
// Update these values here when the owner confirms a change — every page
// that mentions the address, directions link, or review link reads from
// this file instead of hardcoding its own copy.

export const BUSINESS_NAME = "Tiwari Dhaba";

export const BUSINESS_ADDRESS = {
  line1: "NH 19, Bhautipratappur",
  line2: "Near Bhaunti",
  locality: "Kanpur",
  region: "Uttar Pradesh",
  postalCode: "208020",
  country: "IN",
} as const;

export const BUSINESS_ADDRESS_FULL =
  "Tiwari Dhaba, NH 19, Bhautipratappur, near Bhaunti, Kanpur, Uttar Pradesh 208020";

// Verified Google Maps place link (owner-supplied) — used for every
// "Get Directions" / "Open in Google Maps" action across the site.
export const GOOGLE_MAPS_URL = "https://maps.app.goo.gl/TcJkJSTgZrZQ2Qn39";

// Verified Google "write a review" link (owner-supplied) — used by the
// review funnel and any "Rate Your Experience" entry point.
export const GOOGLE_REVIEW_URL =
  "https://www.google.com/searchviewer/43?sca_esv=0870488b18ab7d11&output=search&hl=en-IN&gl=in&svid=CAESxQEKuQEStgEKd0FERGJXZVoxZWhNRGtpTkhfdFNyaVRCR0RXbEZyTEVqRzJiUjFlTXZ5aEpjUmdNQmM2SzhWbFloc1p2b3ZvRjNJX2FlWkdiMXBzd1RrZlFzTm1YWkp4Vkp2U2dxV3c0emhWeEJIU3RjQXgwanZkZHpETExfR0swEhd0OTd1YXJQRUhabnFrdlFQMnFQcTJBZxoiQUhOMEU3R2tyM2RHSzU0TWNwZzhyQzFSU1JaVlh6VEtCURIEODA1MRoBMxgr";

// Owner-supplied contact number. It matches the telephone already published
// in the site's structured data and the Google Business Profile. The API's
// `whatsappNumber` (set in the backend environment) still wins when present;
// this is the fallback so the number is also in the pre-rendered HTML that
// search engines read before any API call finishes.
export const BUSINESS_PHONE_E164 = "+919670135454";
export const BUSINESS_PHONE_DISPLAY = "+91 96701 35454";
export const BUSINESS_PHONE_DIGITS = "919670135454";

// Descriptive area names used in page copy. "Panki" is the nearest named
// locality; the postal address above stays exactly as it is on the listing.
export const BUSINESS_AREA = "Bhaunti, Panki, Kanpur";
