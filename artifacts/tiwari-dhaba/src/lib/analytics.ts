// Analytics goes through Google Tag Manager only (GTM_ID is set at build time).
// These helpers just push to the dataLayer, so they are harmless no-ops when
// GTM is not configured. No separate GA4 script is loaded by the site.

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

export function trackEvent(event: string, params: Record<string, unknown> = {}): void {
  try {
    (window.dataLayer = window.dataLayer || []).push({ event, ...params });
  } catch {
    /* analytics must never break the page */
  }
}
