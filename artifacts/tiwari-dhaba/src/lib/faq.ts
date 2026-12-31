import { BUSINESS_PHONE_DISPLAY } from './business';
import type { RoomType } from '../_vendor/api-client-react';

// FAQ shown on the home page AND emitted as FAQPage structured data from the
// same list, so the markup always mirrors what visitors can read.
// Only facts the owner has confirmed are stated; anything unconfirmed
// (other facilities) is deliberately left out.

export type FaqItem = { q: string; a: string };

function roomRates(rooms: RoomType[]): string {
  const priced = rooms.filter(room => !room.priceIsPlaceholder && room.pricePerNight > 0);
  if (!priced.length) return 'Room rates are confirmed by the owner when you call or send a booking request.';
  const parts = priced.map(
    room => `${room.name.replace(/\s*rooms?$/i, '')} rooms are ₹${room.pricePerNight.toLocaleString('en-IN')} per night`,
  );
  return `${parts.join(' and ')}.`;
}

export function buildFaq(rooms: RoomType[] = []): FaqItem[] {
  return [
    {
      q: 'Is Tiwari Dhaba fully vegetarian?',
      a: 'Yes. Tiwari Dhaba is a pure vegetarian dhaba in Kanpur, serving only vegetarian North Indian food.',
    },
    {
      q: 'When is the dhaba open?',
      a: 'Tiwari Dhaba is open 24 hours, every day of the week, on NH 19 near Bhaunti, Panki, Kanpur.',
    },
    {
      q: 'Where is Tiwari Dhaba located?',
      a: 'On NH 19 near Bhaunti, Panki, Kanpur, Uttar Pradesh 208020. Use the Get Directions button on this page to open the exact location in Google Maps.',
    },
    {
      q: 'Is there parking at Tiwari Dhaba?',
      a: 'Yes. Open parking for around 20–25 cars, with room for trucks and buses too.',
    },
    {
      q: 'Can I book a room?',
      a: `Yes. ${roomRates(rooms)} Send a booking request on the Rooms page or call ${BUSINESS_PHONE_DISPLAY}; the owner confirms every booking.`,
    },
    {
      q: 'Can I order food online?',
      a: 'Yes. Choose dishes on the Menu page and place your order, then pay at the counter.',
    },
    {
      q: 'Does Tiwari Dhaba have an event lawn?',
      a: `Yes, there is an event lawn for functions. Dates, space and arrangements are confirmed with the owner — call or WhatsApp ${BUSINESS_PHONE_DISPLAY}.`,
    },
    {
      q: 'Can I reserve a table in advance?',
      a: 'Tiwari Dhaba is a walk-in dhaba; advance table reservations are not available online. Please check the Google listing for any updates before travelling.',
    },
  ];
}
