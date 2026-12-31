// Event Lawn and Contact pages. Only owner-confirmed facts are stated here:
// anything unknown (capacity, charges, parking) is left for the owner to
// confirm on the phone rather than guessed.
import { ArrowRight, Clock3, Leaf, MapPin, MessageCircle, Phone } from 'lucide-react';
import { Link } from 'wouter';
import { useGetBusiness, useListGallery } from '../_vendor/api-client-react';
import { PageIntro } from '../components/kit';
import {
  BUSINESS_ADDRESS,
  BUSINESS_ADDRESS_FULL,
  BUSINESS_NAME,
  BUSINESS_PHONE_DIGITS,
  BUSINESS_PHONE_DISPLAY,
  GOOGLE_MAPS_URL,
  INSTAGRAM_URL,
} from '../lib/business';

const LAWN_MESSAGE =
  'Hello Tiwari Dhaba, I would like to ask about the event lawn. Date: ____, approximate guests: ____, food needed: ____.';

function useWhatsAppLink(message: string) {
  const business = useGetBusiness();
  const digits = (business.data?.whatsappNumber || BUSINESS_PHONE_DIGITS).replace(/\D/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

const PILL = 'inline-flex min-h-12 items-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-bold text-foreground no-underline';

function ContactActions({ whatsappHref, whatsappLabel }: { whatsappHref: string; whatsappLabel: string }) {
  return (
    <div className="flex flex-wrap gap-3">
      <a className="button button-primary" href={`tel:+${BUSINESS_PHONE_DIGITS}`} data-testid="link-page-call">
        <Phone size={16} /> Call {BUSINESS_PHONE_DISPLAY}
      </a>
      <a className={PILL} href={whatsappHref} target="_blank" rel="noopener noreferrer" data-testid="link-page-whatsapp">
        <MessageCircle size={16} /> {whatsappLabel}
      </a>
      <a className={PILL} href={GOOGLE_MAPS_URL} target="_blank" rel="noopener noreferrer" data-testid="link-page-directions">
        <MapPin size={16} /> Get directions
      </a>
    </div>
  );
}

function AddressBlock() {
  return (
    <div className="rounded-[1.5rem] border border-border bg-card p-6">
      <h2 className="serif text-2xl font-bold">Address and timing</h2>
      <address className="mt-3 text-sm not-italic leading-7">
        <strong>{BUSINESS_NAME}</strong><br />
        {BUSINESS_ADDRESS.line1}, {BUSINESS_ADDRESS.line2}<br />
        {BUSINESS_ADDRESS.locality}, {BUSINESS_ADDRESS.region} {BUSINESS_ADDRESS.postalCode}<br />
        Phone: <a href={`tel:+${BUSINESS_PHONE_DIGITS}`} className="inline-flex min-h-12 items-center font-bold text-primary">{BUSINESS_PHONE_DISPLAY}</a>
      </address>
      <p className="mt-1 flex items-center gap-2 text-sm"><Clock3 size={16} /> Open 24 hours, every day</p>
      <p className="mt-2 flex items-center gap-2 text-sm"><Leaf size={16} /> Pure vegetarian</p>
    </div>
  );
}

function RelatedLinks({ links }: { links: ReadonlyArray<readonly [string, string]> }) {
  return (
    <nav aria-label="More from Tiwari Dhaba" className="mt-8 flex flex-wrap gap-3">
      {links.map(([label, href]) => (
        <Link key={href} href={href} className={PILL}>{label} <ArrowRight size={15} /></Link>
      ))}
    </nav>
  );
}

export function EventLawnPage() {
  const gallery = useListGallery();
  const photos = (gallery.data || []).filter(
    item => item.section === 'Lawn/Events' && item.imagePath && !item.isPlaceholder,
  );
  const whatsappHref = useWhatsAppLink(LAWN_MESSAGE);

  return (
    <div className="mx-auto max-w-4xl">
      <PageIntro
        eyebrow="Gather together"
        title="Event lawn near Panki, Kanpur"
        text="Tiwari Dhaba has an event lawn for functions on NH 19 near Bhaunti, with a pure vegetarian kitchen and AC and Non-AC rooms at the same address."
      />
      <ContactActions whatsappHref={whatsappHref} whatsappLabel="Ask about dates on WhatsApp" />

      {photos.length > 0 && (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {photos.map(photo => (
            <img key={photo.id} src={photo.imagePath ?? undefined} alt={`${photo.caption || 'Event lawn'} at Tiwari Dhaba, NH 19 Kanpur`} width={640} height={480} loading="lazy" className="h-60 w-full rounded-[1.3rem] object-cover" />
          ))}
        </div>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <div className="rounded-[1.5rem] border border-border bg-card p-6">
          <h2 className="serif text-2xl font-bold">How to check a date</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6">
            <li>Call or WhatsApp {BUSINESS_PHONE_DISPLAY}.</li>
            <li>Tell us the date, approximate number of guests and the food you need.</li>
            <li>The owner confirms space, charges and arrangements before you make plans.</li>
          </ol>
        </div>
        <AddressBlock />
      </div>

      <RelatedLinks links={[['Vegetarian menu', '/menu'], ['Rooms for guests', '/rooms'], ['Contact and map', '/contact']]} />
    </div>
  );
}

export function ContactPage() {
  const whatsappHref = useWhatsAppLink('Hello Tiwari Dhaba, I have a question.');

  return (
    <div className="mx-auto max-w-4xl">
      <PageIntro
        eyebrow="Find your way"
        title="Contact Tiwari Dhaba, Kanpur"
        text="Call, WhatsApp or drive in. The dhaba is on NH 19 near Bhaunti, Panki, and is open 24 hours."
      />
      <ContactActions whatsappHref={whatsappHref} whatsappLabel="WhatsApp us" />

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <AddressBlock />
        <iframe
          title="Map showing Tiwari Dhaba on NH 19, Kanpur"
          className="h-80 w-full rounded-[1.5rem] border border-border md:h-full"
          src={`https://www.google.com/maps?q=${encodeURIComponent(BUSINESS_ADDRESS_FULL)}&output=embed`}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>

      <div className="mt-8 rounded-[1.5rem] border border-border bg-card p-6">
        <h2 className="serif text-2xl font-bold">Parking and photos</h2>
        <p className="mt-3 text-sm leading-6">Open parking for around 20–25 cars, with room for trucks and buses too.</p>
        <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className={`${PILL} mt-4 inline-flex`}>Photos and videos on Instagram <ArrowRight size={15} /></a>
      </div>

      <RelatedLinks links={[['Order from the menu', '/menu'], ['Book a room', '/rooms'], ['Event lawn', '/event-lawn'], ['Google reviews', '/reviews']]} />
    </div>
  );
}
