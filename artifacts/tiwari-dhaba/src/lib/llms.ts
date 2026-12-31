// /llms.txt — a short plain-text summary for AI agents, generated from the same
// facts the pages show. Google says it does not use this file for Search or its
// AI features; it costs nothing and some other tools read it.
import { BUSINESS_ADDRESS_FULL, BUSINESS_NAME, BUSINESS_PHONE_DISPLAY, GOOGLE_MAPS_URL } from './business';
import { absoluteUrl } from './site';
import type { SiteData } from './site-data';

export function llmsTxt(data: SiteData): string {
  const items = data.menu.filter(item => item.available && !item.priceIsPlaceholder && item.price > 0);
  const prices = items.map(item => item.price);
  const categories = [...new Set(data.menu.filter(item => item.available).map(item => item.category))];
  const rooms = data.rooms
    .filter(room => !room.priceIsPlaceholder && room.pricePerNight > 0)
    .map(room => `- ${room.name}: ₹${room.pricePerNight.toLocaleString('en-IN')} per night`);

  return [
    `# ${BUSINESS_NAME}`,
    '',
    '> Pure vegetarian dhaba on NH 19 near Bhaunti, Panki, Kanpur, open 24 hours every day, with AC and Non-AC rooms and an event lawn.',
    '',
    `- Address: ${BUSINESS_ADDRESS_FULL}`,
    `- Phone and WhatsApp: ${BUSINESS_PHONE_DISPLAY}`,
    '- Hours: 24 hours, Monday to Sunday',
    `- Google Maps: ${GOOGLE_MAPS_URL}`,
    '- Parking: open parking for around 20–25 cars; trucks and buses can also park',
    '- Instagram: https://www.instagram.com/tiwaridhaba_/',
    '- Swimming pool: under construction, not open yet',
    '',
    '## Menu',
    prices.length ? `- ${items.length} priced items, ₹${Math.min(...prices)} to ₹${Math.max(...prices)}` : '- See the menu page',
    `- Categories: ${categories.join(', ')}`,
    '',
    '## Rooms',
    ...(rooms.length ? rooms : ['- Rates confirmed by the owner']),
    '- Booking is a request; the owner confirms it.',
    '',
    '## Pages',
    `- [Home](${absoluteUrl('/')})`,
    `- [Menu and online order](${absoluteUrl('/menu')})`,
    `- [Rooms and booking request](${absoluteUrl('/rooms')})`,
    `- [Event lawn](${absoluteUrl('/event-lawn')})`,
    `- [Contact and directions](${absoluteUrl('/contact')})`,
    '',
  ].join('\n');
}
