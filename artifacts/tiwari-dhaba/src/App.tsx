import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { MotionExperience } from '@/components/motion-experience';
import { SeoHead } from '@/components/seo-head';
import { BUSINESS_ADDRESS_FULL, BUSINESS_PHONE_DIGITS, GOOGLE_MAPS_URL } from '@/lib/business';
import LandingPage from '@/pages/landing-page';
import RatePage from '@/pages/rate-page';
import PrivacyPolicyPage from '@/pages/privacy-policy-page';
import ThankYouPage from '@/pages/thank-you-page';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, Route, Router as WouterRouter, Switch, useLocation, useRoute } from 'wouter';
import { ArrowRight, BedDouble, Check, Clock3, Images, Leaf, MapPin, MessageCircle, Menu as MenuIcon, Minus, Phone, Plus, ShieldCheck, ShoppingBag, Star, Waves, X } from 'lucide-react';
import {
  getGetAdminDashboardQueryKey, getGetAdminSessionQueryKey, getListBookingsQueryKey,
  getListGalleryQueryKey, getListMenuQueryKey, getListOrdersQueryKey, getListRoomsQueryKey,
  useAdminLogin, useAdminLogout, useCreateBooking, useCreateBookingPayment, useCreateGalleryImage,
  useCreateMenuItem, useCreateOrder, useCreateOrderPayment, useCreateRoomType, useDeleteMenuItem,
  useGetAdminDashboard, useGetAdminSession, useGetBusiness, useListBookings, useListGallery,
  useListMenu, useListOrders, useListRooms, useUpdateBooking, useUpdateGalleryImage, useUpdateMenuItem,
  useUpdateOrder, useUpdateRoomType, useVerifyPayment,
} from './_vendor/api-client-react';
import type { Booking, GalleryImage, MenuItem, Order, RoomType } from './_vendor/api-client-react';
import { uploadDhabaImage } from '@/lib/uploads';

export const queryClient = new QueryClient();
const categories = ['Drinks', 'Desserts', 'Thalis', 'Salads', 'Dal & Lentils', 'Breads', 'Raita & Curd', 'Vegetarian Curries', 'Paneer & Main Course', 'Snacks', 'Noodles & Starters', 'Rice & Pulao'];
const gallerySections = ['Food', 'Rooms', 'Pool', 'Lawn/Events', 'Sitting Area', 'Corridors'];
type Cart = Record<number, number>;
type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
declare global { interface Window { Razorpay?: new (options: Record<string, unknown>) => { open: () => void }; gtag?: (...args: unknown[]) => void; } }

function money(amount: number) { return `₹${Number(amount || 0).toLocaleString('en-IN')}`; }
function WhatsAppButton({ number, message }: { number?: string | null; message: string }) {
  const digits = (number || '').replace(/\D/g, '');
  if (!digits) return <p className="mt-4 text-xs leading-5 text-muted-foreground">Owner WhatsApp is not configured yet. Add the dhaba number to enable direct order messages.</p>;
  return <a className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full border border-[#8da071] bg-[#eef2e7] px-5 py-2.5 text-sm font-bold text-[#425634] no-underline transition hover:-translate-y-0.5" href={`https://wa.me/${digits}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">Send details to the dhaba on WhatsApp</a>;
}
function Placeholder({ label = 'Photo coming soon', tall = false }: { label?: string; tall?: boolean }) {
  return <div className={`photo-placeholder grain flex ${tall ? 'min-h-[260px]' : 'min-h-[150px]'} items-center justify-center rounded-2xl border border-dashed border-[#b8a88c] p-5 text-center`}><div><Images className="mx-auto mb-2 h-6 w-6 opacity-70" /><p className="text-xs font-semibold uppercase tracking-[.16em]">{label}</p><p className="mt-1 text-[11px] opacity-75">Photo placeholder — awaiting owner supplied image</p></div></div>;
}
function LoadingBlock({ rows = 3 }: { rows?: number }) { return <div className="space-y-3" aria-label="Loading"><div className="h-4 w-40 animate-pulse rounded bg-[#e8ddca]" />{Array.from({ length: rows }, (_, i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-[#eee5d6]" />)}</div>; }
function ErrorBlock({ retry }: { retry: () => void }) { return <div className="rounded-2xl border border-[#ddb9a5] bg-[#fff4ed] p-5 text-sm"><p className="font-semibold">We couldn’t load this just now.</p><p className="mt-1 text-[#765d4a]">Please try again in a moment.</p><button onClick={retry} className="mt-3 rounded-full bg-primary px-4 py-2 text-primary-foreground" data-testid="button-retry">Try again</button></div>; }
function Button({ children, onClick, variant = 'primary', disabled, type = 'button', className = '', testId }: { children: React.ReactNode; onClick?: () => void; variant?: 'primary' | 'soft' | 'line'; disabled?: boolean; type?: 'button' | 'submit'; className?: string; testId?: string }) {
  const style = variant === 'primary' ? 'bg-primary text-primary-foreground shadow-sm hover:brightness-95' : variant === 'soft' ? 'bg-secondary text-secondary-foreground hover:brightness-95' : 'border border-border bg-card text-foreground hover:bg-muted';
  return <button type={type} onClick={onClick} disabled={disabled} data-testid={testId} className={`focus-ring tap-scale inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 ${style} ${className}`}>{children}</button>;
}
function Field({ label, ...props }: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) { return <label className="block text-sm font-semibold text-foreground">{label}<input {...props} className={`focus-ring mt-1.5 min-h-11 w-full rounded-xl border border-border bg-[#fffdf7] px-3.5 py-2.5 font-normal outline-none placeholder:text-muted-foreground ${props.className || ''}`} /></label>; }
function SelectField({ label, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; children: React.ReactNode }) { return <label className="block text-sm font-semibold">{label}<select {...props} className="focus-ring mt-1.5 min-h-11 w-full rounded-xl border border-border bg-[#fffdf7] px-3.5 py-2.5 font-normal">{children}</select></label>; }
function Shell({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const nav = [['Home', '/'], ['Menu', '/menu'], ['Rooms', '/rooms'], ['Gallery', '/gallery'], ['Reviews', '/reviews']] as const;
  const [path] = useLocation();
  const onHome = path === '/';
  // The first page is prerendered and already on screen, so it must not fade in
  // again when React mounts (that would blank the page and delay LCP). The
  // fade only plays for in-app navigation.
  const firstPath = useRef(path);
  const [navigated, setNavigated] = useState(false);
  useEffect(() => { if (path !== firstPath.current) setNavigated(true); }, [path]);
  const business = useGetBusiness();
  const contactDigits = (business.data?.whatsappNumber || BUSINESS_PHONE_DIGITS).replace(/\D/g, '');
  const contactConfigured = contactDigits.length > 0;
  // Visible NAP phone text (not just an icon button) so the number printed
  // on the page matches the Google Business Profile listing exactly.
  const displayPhone = contactConfigured
    ? (contactDigits.length === 12 && contactDigits.startsWith('91')
        ? `+91 ${contactDigits.slice(2, 7)} ${contactDigits.slice(7)}`
        : `+${contactDigits}`)
    : '';
  return <div className="site-shell min-h-[100dvh]">
    <SeoHead />
    <div className="topline"><span><Clock3 size={14} /> OPEN 24 HOURS · EVERY DAY</span><i /> PURE VEGETARIAN · KANPUR</div>
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="brand-lockup" data-testid="link-brand">
          <span className="brand-mark"><Leaf size={21} strokeWidth={1.6} /></span>
          <span className="brand-text"><strong className="serif">Tiwari Dhaba</strong><small>KANPUR · PURE VEG</small></span>
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          {nav.map(([label, href]) => <Link key={href} href={href} data-testid={`link-nav-${label.toLowerCase()}`} className={`nav-link ${path === href ? 'is-current' : ''}`}>{label}</Link>)}
          <Link href="/menu" className="button button-nav magnetic" data-testid="link-order" data-magnetic><ShoppingBag size={15} /> Order food</Link>
        </nav>
        <button
          onClick={() => setOpen(value => !value)}
          className="mobile-menu-toggle"
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          aria-expanded={open}
          aria-controls="mobile-navigation"
          data-testid="button-menu-toggle"
        >{open ? <X size={21} /> : <MenuIcon size={21} />}</button>
      </div>
      <AnimatePresence initial={false}>
        {open && <motion.nav
          id="mobile-navigation"
          className="mobile-navigation"
          aria-label="Mobile navigation"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.24, ease: 'easeOut' }}
        >
          <div className="mobile-navigation-inner">
            {nav.map(([label, href]) => <Link onClick={() => setOpen(false)} key={href} href={href} className={`mobile-nav-link ${path === href ? 'is-current' : ''}`} data-testid={`link-mobile-${label.toLowerCase()}`}>{label}<ArrowRight size={15} /></Link>)}
            <Link onClick={() => setOpen(false)} href="/rate" className={`mobile-nav-link ${path === '/rate' ? 'is-current' : ''}`} data-testid="link-mobile-rate">Rate your experience<ArrowRight size={15} /></Link>
            <Link onClick={() => setOpen(false)} href="/privacy-policy" className={`mobile-nav-link ${path === '/privacy-policy' ? 'is-current' : ''}`} data-testid="link-mobile-privacy">Privacy policy<ArrowRight size={15} /></Link>
            <Link onClick={() => setOpen(false)} href="/menu" className="button button-primary mobile-order-link" data-testid="link-mobile-order">Order food <ShoppingBag size={16} /></Link>
          </div>
        </motion.nav>}
      </AnimatePresence>
    </header>
    <main className={`${navigated ? 'page-enter ' : ''}${onHome ? 'home-main' : 'inner-main'}`}>
      {children}
    </main>
    <footer className="site-footer">
      <div className="site-container footer-main">
        <div className="footer-brand">
          <Link href="/" className="brand-lockup" data-testid="link-footer-brand">
            <span className="brand-mark"><Leaf size={20} strokeWidth={1.6} /></span>
            <span className="brand-text"><strong className="serif">Tiwari Dhaba</strong><small>KANPUR · PURE VEG</small></span>
          </Link>
          <p>{BUSINESS_ADDRESS_FULL}<br />Open 24 hours, every day.</p>
          <a className="footer-map-link" href={GOOGLE_MAPS_URL} target="_blank" rel="noopener noreferrer" data-testid="link-footer-maps"><MapPin size={14} /> Get directions on Google Maps</a>
          {contactConfigured ? (
            <>
              <a className="footer-map-link" href={`https://wa.me/${contactDigits}`} target="_blank" rel="noopener noreferrer" data-testid="link-footer-whatsapp"><MessageCircle size={14} /> Chat with us on WhatsApp</a>
              <a className="footer-map-link" href={`tel:+${contactDigits}`} data-testid="link-footer-call"><Phone size={14} /> Call: {displayPhone}</a>
            </>
          ) : (
            <p className="newsletter-note" data-testid="footer-contact-status">Direct call/WhatsApp number is not configured yet.</p>
          )}
        </div>
        <div className="footer-column">
          <p className="footer-label">Explore</p>
          <Link href="/menu">Menu</Link><Link href="/rooms">Rooms & stay</Link><Link href="/gallery">Spaces & events</Link><Link href="/reviews">Google rating</Link><Link href="/rate">Rate your experience</Link>
        </div>
        <div className="footer-column">
          <p className="footer-label">Information</p>
          <Link href="/privacy-policy">Privacy policy</Link>
        </div>
      </div>
      <div className="site-container footer-bottom">
        <span>© {new Date().getFullYear()} Tiwari Dhaba · Kanpur, India</span>
        <span>Business details are shown as confirmed; unverified details are labelled.</span>
      </div>
    </footer>
    <div className="mobile-cta-bar" aria-label="Quick actions">
      {contactConfigured ? (
        <a href={`tel:+${contactDigits}`} className="mobile-cta-item" data-testid="bottom-call"><Phone size={18} /><span>Call</span></a>
      ) : (
        <span className="mobile-cta-item mobile-cta-disabled" aria-disabled="true" data-testid="bottom-call-disabled"><Phone size={18} /><span>Call</span></span>
      )}
      <Link href="/menu" className="mobile-cta-item mobile-cta-primary" data-testid="bottom-menu"><ShoppingBag size={18} /><span>Order</span></Link>
      <a href={GOOGLE_MAPS_URL} target="_blank" rel="noopener noreferrer" className="mobile-cta-item" data-testid="bottom-directions"><MapPin size={18} /><span>Directions</span></a>
      <Link href="/rooms" className="mobile-cta-item" data-testid="bottom-rooms"><BedDouble size={18} /><span>Rooms</span></Link>
    </div>
    {contactConfigured && (
      <a
        href={`https://wa.me/${contactDigits}?text=${encodeURIComponent('Hello Tiwari Dhaba, I have a question.')}`}
        target="_blank"
        rel="noopener noreferrer"
        className="floating-whatsapp tap-scale"
        aria-label="Chat with Tiwari Dhaba on WhatsApp"
        data-testid="button-floating-whatsapp"
      >
        <MessageCircle size={24} />
      </a>
    )}
  </div>;
}
function HomePage() {
  return <LandingPage />;
}
function MenuCard({ item, compact = false, add }: { item: MenuItem; compact?: boolean; add?: (item: MenuItem) => void }) {
  return <article className={`overflow-hidden rounded-[1.35rem] border border-[#dfd1bc] bg-card transition duration-200 hover:-translate-y-1 hover:shadow-[var(--shadow-warm)] ${compact ? '' : 'flex flex-col'}`} data-testid={`card-menu-${item.id}`}>
    {item.imagePath ? <img src={item.imagePath} alt={`${item.name} vegetarian dish served at Tiwari Dhaba in Kanpur`} loading="lazy" width={640} height={420} className="h-36 w-full object-cover"/> : <div className="px-3 pt-3"><Placeholder label={`${item.name} photo`} /></div>}
    <div className="flex flex-1 flex-col p-4"><div className="flex items-start justify-between gap-3"><div><span className="text-[10px] font-bold uppercase tracking-[.13em] text-[#93775a]">{item.category}</span><h3 className="serif mt-1 text-xl font-bold">{item.name}</h3></div><span className="rounded-full bg-[#f2e7d4] px-2.5 py-1 text-sm font-bold text-primary">{item.priceIsPlaceholder ? 'Ask at counter' : money(item.price)}</span></div>{item.description && <p className="mt-2 text-sm leading-5 text-muted-foreground">{item.description}</p>}<div className="mt-auto flex items-center justify-between pt-4">{!item.available ? <span className="rounded-full bg-[#f7e5db] px-3 py-1 text-xs font-bold text-[#8b4731]">Currently unavailable</span> : <span className="text-xs font-semibold text-[#68814b]">Made fresh · Vegetarian</span>}{add && <button disabled={!item.available} onClick={()=>add(item)} className="tap-scale grid h-10 w-10 place-items-center rounded-full bg-primary text-primary-foreground transition disabled:opacity-40" aria-label={`Add ${item.name}`} data-testid={`button-add-${item.id}`}><Plus size={20}/></button>}</div></div>
  </article>;
}
function MenuPage() {
  const query = useListMenu(); const items = query.data || [];
  const [category, setCategory] = useState('All'); const [cart, setCart] = useState<Cart>({});
  const [checkout, setCheckout] = useState(false); const [done, setDone] = useState<Order | null>(null); const [paymentMessage, setPaymentMessage] = useState('');
  const business = useGetBusiness();
  const createOrder = useCreateOrder(); const makePayment = useCreateOrderPayment(); const verify = useVerifyPayment();
  const qc = useQueryClient();
  const cartRef = useRef<HTMLElement | null>(null);
  const [cartVisible, setCartVisible] = useState(false);
  useEffect(() => {
    const el = cartRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([entry]) => setCartVisible(entry.isIntersecting), { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, [done]);
  useEffect(() => {
    if (!items.length) return;
    let id: string | null = null;
    try { id = sessionStorage.getItem('td-focus-item'); sessionStorage.removeItem('td-focus-item'); } catch { id = null; }
    if (!id) return;
    const t = window.setTimeout(() => {
      const card = document.querySelector<HTMLElement>(`[data-testid="card-menu-${id}"]`);
      if (!card) return;
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      card.classList.add('ring-2', 'ring-primary');
      window.setTimeout(() => card.classList.remove('ring-2', 'ring-primary'), 2200);
    }, 350);
    return () => window.clearTimeout(t);
  }, [items.length]);
  const shown = items.filter(i => i.available && (category === 'All' || i.category === category));
  const total = items.reduce((sum, item)=>sum + (cart[item.id] || 0) * (item.price || 0), 0);
  const cartCount = Object.values(cart).reduce((a,b)=>a+b,0);
  const hasUnconfirmedPrice = items.some(item=>Boolean(cart[item.id])&&item.priceIsPlaceholder);
  function quantity(id: number, delta: number) { setCart(prev=>{ const next={...prev}; const value=(next[id]||0)+delta; if(value <= 0) delete next[id]; else next[id]=Math.min(value,50); return next; }); }
  async function startOrderPayment(order: Order) {
    setPaymentMessage('');
    try {
      const session = await makePayment.mutateAsync({id:order.id});
      if (!session.keyId || !session.razorpayOrderId) throw new Error('Payment setup is incomplete.');
      if (!window.Razorpay) await new Promise<void>((resolve,reject)=>{const script=document.createElement('script');script.src='https://checkout.razorpay.com/v1/checkout.js';script.onload=()=>resolve();script.onerror=()=>reject(new Error('Payment window could not be loaded.'));document.body.appendChild(script);});
      if (!window.Razorpay) throw new Error('Payment window unavailable.');
      new window.Razorpay({
        key:session.keyId, order_id:session.razorpayOrderId, amount:session.amount, currency:session.currency,
        name:'Tiwari Dhaba', description:`Order ${order.reference}`,
        handler:async (response:RazorpayResponse)=>{try{const result=await verify.mutateAsync({data:{kind:'order',recordId:order.id,razorpayOrderId:response.razorpay_order_id,razorpayPaymentId:response.razorpay_payment_id,razorpaySignature:response.razorpay_signature}});if(!result.verified)throw new Error('Payment verification did not complete.');setDone(current=>current?.id===order.id?{...current,paymentStatus:'paid'}:current);setPaymentMessage('Payment verified by the app server.');await qc.invalidateQueries({queryKey:getListOrdersQueryKey()});}catch{setPaymentMessage('Payment could not be verified yet. Your saved order is still available; retry online or pay at the counter.');}},
        modal:{ondismiss:()=>setPaymentMessage('Payment window closed. Your order is saved; retry online or pay at the counter.')},
      }).open();
    } catch (error) {
      setPaymentMessage(error instanceof Error ? `${error.message} Your order is saved; retry online or pay at the counter.` : 'Online payment is unavailable. Your order is saved; retry or pay at the counter.');
    }
  }
  async function checkoutOrder(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const fd=new FormData(e.currentTarget);
    try {
      const order = await createOrder.mutateAsync({data:{customerName:String(fd.get('customerName')).trim(),phone:String(fd.get('phone')).trim(),fulfillment:String(fd.get('fulfillment')) as 'dine-in'|'pickup',paymentMethod:(hasUnconfirmedPrice?'counter':String(fd.get('paymentMethod'))) as 'counter'|'online',items:Object.entries(cart).map(([id,quantity])=>({menuItemId:Number(id),quantity}))}});
      window.gtag?.('event', 'order_submitted', { payment_method: order.paymentMethod, fulfillment: order.fulfillment, has_unconfirmed_prices: order.items.some(item => item.priceIsPlaceholder) });
      setDone(order); setCart({}); setCheckout(false);
      await qc.invalidateQueries({queryKey:getListOrdersQueryKey()});
      if (fd.get('paymentMethod') === 'online') await startOrderPayment(order);
    } catch { /* Mutation error is rendered in the checkout form. */ }
  }
  if (done) return <div className="mx-auto max-w-2xl rounded-[2rem] border border-[#d9c9ae] bg-card p-7 text-center shadow-[var(--shadow-warm)] sm:p-12"><div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#e5eadb] text-[#5c7641]"><Check/></div><p className="mt-5 text-xs font-bold uppercase tracking-[.16em] text-primary">Order received</p><h1 className="serif mt-2 text-4xl font-bold">Thank you, {done.customerName}.</h1><p className="mt-3 text-muted-foreground">Keep this reference handy: <strong className="text-foreground">{done.reference}</strong></p><p className="mt-2 text-sm">Payment status: <strong>{done.paymentStatus === 'paid' ? 'Verified paid' : 'Pay at counter / pending'}</strong></p><div className="mx-auto mt-5 max-w-md rounded-xl bg-[#f6eedf] p-4 text-left text-sm"><p className="font-bold">Your saved order</p>{done.items.map((item,index)=><p key={`${item.menuItemId}-${index}`} className="mt-1 text-muted-foreground">{item.quantity} × {item.name}</p>)}<p className="mt-2 font-semibold text-foreground">{done.items.some(item=>item.priceIsPlaceholder)?'Price to be confirmed':money(done.total)} · {done.fulfillment}</p></div>{paymentMessage&&<p role="status" className="mt-4 rounded-xl bg-[#f4ead8] p-3 text-sm text-[#745d43]">{paymentMessage}</p>}{done.paymentMethod==='online'&&done.paymentStatus!=='paid'&&<Button className="mt-5" onClick={()=>void startOrderPayment(done)} disabled={makePayment.isPending||verify.isPending}>Retry online payment</Button>}<WhatsAppButton number={business.data?.whatsappNumber} message={`New Tiwari Dhaba order ${done.reference}\nName: ${done.customerName}\nPhone: ${done.phone}\nFor: ${done.fulfillment}\n${done.items.map(item=>`${item.quantity} x ${item.name}`).join('\n')}\nTotal: ${done.items.some(item=>item.priceIsPlaceholder)?'To be confirmed':money(done.total)}\nPayment: ${done.paymentStatus}`} /><div className="mt-7 flex justify-center gap-3"><Button onClick={()=>{setDone(null);setPaymentMessage('');}} variant="line">Back to menu</Button><Link href="/order-confirmation" className="inline-flex items-center rounded-full bg-primary px-5 font-bold text-primary-foreground no-underline">Order details</Link></div></div>;
  return <div className="grid items-start gap-8 lg:grid-cols-[1fr_350px]"><div><PageIntro eyebrow="Food for the road" title="Vegetarian menu in Kanpur" text="Explore the Tiwari Dhaba vegetarian menu: paneer curries, dal, Indian breads, snacks, rice, thalis and refreshing drinks."/><div className="sticky top-[72px] z-20 -mx-4 mb-5 overflow-x-auto bg-background/90 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:px-0"><div className="flex min-w-max gap-2">{['All',...Array.from(new Set([...categories, ...items.map(item => item.category)])).sort((x,y)=>categories.indexOf(x)-categories.indexOf(y))].map(c=><button key={c} onClick={()=>setCategory(c)} className={`tap-scale rounded-full px-4 py-2 text-sm font-bold transition ${category===c?'bg-[#593a2a] text-[#fff3df]':'border border-border bg-card text-[#614b38]'}`} data-testid={`filter-${c.toLowerCase()}`}>{c}</button>)}</div></div>
  {query.isLoading ? <LoadingBlock rows={5}/> : query.isError ? <ErrorBlock retry={()=>query.refetch()}/> : shown.length ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{shown.map(item=><MenuCard key={item.id} item={item} add={i=>quantity(i.id,1)}/>)}</div> : items.length===0 && category==='All' ? <div className="rounded-[1.6rem] border border-dashed border-[#cdbc9e] bg-[#faf4e7] p-6"><h2 className="serif text-2xl font-bold">Dhaba favourites</h2><p className="mt-1 text-sm text-muted-foreground">Availability and prices will appear once the owner publishes the current menu.</p><div className="mt-4 flex flex-wrap gap-2">{['Aloo Paratha','Sweet Lassi','Paneer Tikka','Veg Fried Rice','Special Kheer','Butter Naan','Noodles','Daal','Roti'].map(d=><span key={d} className="rounded-full border border-[#d9c9ae] bg-card px-3 py-2 text-sm font-semibold">{d}</span>)}</div></div> : <EmptyState title="Nothing on this part of the menu yet" text="Try another menu category, or check back soon."/>}</div>
  <aside ref={cartRef} className="rounded-[1.6rem] border border-[#dccdb6] bg-[#fbf6ea] p-5 lg:sticky lg:top-24"><div className="flex items-center justify-between"><h2 className="serif text-2xl font-bold">Your order</h2><span className="rounded-full bg-[#e8dfcd] px-2.5 py-1 text-xs font-bold">{cartCount} items</span></div>
  {Object.keys(cart).length===0 ? <div className="mt-5 rounded-2xl border border-dashed border-[#cbb99d] bg-[#f6eedf] p-5 text-center"><ShoppingBag className="mx-auto text-[#947859]"/><p className="mt-2 text-sm font-bold">Your basket is empty</p><p className="mt-1 text-xs text-muted-foreground">Add something you fancy.</p></div> : <div className="mt-4 space-y-3">{Object.entries(cart).map(([id,count])=>{const item=items.find(i=>i.id===Number(id));if(!item)return null;return <div key={id} className="flex items-center justify-between gap-3 border-b border-[#e1d5c1] pb-3"><div><p className="font-bold">{item.name}</p><p className="text-xs text-muted-foreground">{item.priceIsPlaceholder?'Price at counter':money(item.price)}</p></div><div className="flex items-center gap-2"><button onClick={()=>quantity(item.id,-1)} className="tap-scale grid h-8 w-8 place-items-center rounded-full border border-border" aria-label={`Remove one ${item.name}`} data-testid={`button-minus-${id}`}><Minus size={14}/></button><span className="w-4 text-center text-sm font-bold">{count}</span><button onClick={()=>quantity(item.id,1)} className="tap-scale grid h-8 w-8 place-items-center rounded-full border border-border" aria-label={`Add one ${item.name}`} data-testid={`button-plus-${id}`}><Plus size={14}/></button></div></div>})}<div className="flex justify-between pt-1 font-bold"><span>{hasUnconfirmedPrice?'Total':'Order total'}</span><span>{hasUnconfirmedPrice?'To be confirmed':money(total)}</span></div></div>}
  <p className="mt-4 text-xs leading-5 text-muted-foreground">Prices marked as placeholders are confirmed at the counter. Dine-in and pickup only.</p>
  {Object.keys(cart).length>0 && <Button className="mt-4 w-full" onClick={()=>setCheckout(!checkout)} testId="button-checkout">{checkout?'Close checkout':'Continue to checkout'} <ArrowRight size={16}/></Button>}
  {checkout && <form onSubmit={checkoutOrder} className="mt-4 space-y-3 border-t border-[#dfd1bc] pt-4"><Field label="Your name" name="customerName" required minLength={1} placeholder="Name for the order" data-testid="input-order-name"/><Field label="Mobile number" name="phone" required minLength={8} placeholder="For order updates" data-testid="input-order-phone"/><SelectField label="Fulfilment" name="fulfillment"><option value="pickup">Pickup</option><option value="dine-in">Dine-in</option></SelectField><SelectField label="Payment" name="paymentMethod"><option value="counter">Pay at counter</option><option value="online" disabled={hasUnconfirmedPrice}>Online (requires confirmed prices)</option></SelectField>{hasUnconfirmedPrice&&<p className="text-xs leading-5 text-muted-foreground">Menu prices are still being confirmed. This order will be saved for payment at the counter.</p>}<p className="text-xs leading-5 text-muted-foreground">Online checkout opens only if a configured payment session is returned. Only server verification can confirm payment.</p>{createOrder.isError&&<p role="alert" className="text-sm font-semibold text-destructive">Order couldn’t be placed. Please check your details and try again.</p>}<Button type="submit" disabled={createOrder.isPending} className="w-full" testId="button-place-order">{createOrder.isPending?'Placing order…':'Place order'}</Button></form>}</aside>
  {cartCount>0 && !cartVisible && !done && typeof document!=='undefined' && createPortal(<button type="button" onClick={()=>cartRef.current?.scrollIntoView({behavior:'smooth',block:'start'})} className="tap-scale fixed bottom-24 left-1/2 z-[70] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 items-center justify-between gap-3 rounded-full bg-[#593a2a] px-5 py-3.5 text-[#fff3df] shadow-2xl lg:hidden" data-testid="button-floating-cart" aria-label={`View your cart, ${cartCount} items`}><span className="flex items-center gap-2 font-bold"><ShoppingBag size={18}/> View cart · {cartCount} {cartCount===1?'item':'items'}</span><span className="font-bold">{hasUnconfirmedPrice?'TBC':money(total)} <ArrowRight size={15} className="inline"/></span></button>, document.body)}
  {cartCount>0 && !checkout && <button onClick={()=>cartRef.current?.scrollIntoView({behavior:'smooth',block:'start'})} className="tap-scale fixed inset-x-4 bottom-4 z-30 flex items-center justify-between rounded-full bg-[#593a2a] px-5 py-3.5 text-[#fff4e2] shadow-[0_10px_30px_rgba(40,26,20,.35)] lg:hidden" data-testid="button-floating-cart"><span className="flex items-center gap-2 font-bold"><ShoppingBag size={18}/> View cart <span className="rounded-full bg-[#fff4e2] px-2 py-0.5 text-xs font-bold text-[#593a2a]">{cartCount}</span></span><span className="font-bold">{hasUnconfirmedPrice?'See total':money(total)}</span></button>}
  </div>;
}
function PageIntro({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) { return <div className="mb-7"><p className="text-xs font-bold uppercase tracking-[.17em] text-primary">{eyebrow}</p><h1 className="serif mt-2 text-4xl font-bold tracking-tight sm:text-5xl">{title}</h1><p className="mt-3 max-w-2xl text-base leading-7 text-muted-foreground">{text}</p></div>; }
function EmptyState({ title, text }: { title: string; text: string }) { return <div className="rounded-[1.6rem] border border-dashed border-[#cdbc9e] bg-[#faf4e7] p-9 text-center"><div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#eee3cf] text-[#80664a]"><Leaf size={21}/></div><h3 className="serif mt-4 text-2xl font-bold">{title}</h3><p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{text}</p></div>; }
function RoomsPage() {
  const roomsQuery=useListRooms();
  const rooms=roomsQuery.data||[];
  const create=useCreateBooking();
  const pay=useCreateBookingPayment();
  const verify=useVerifyPayment();
  const qc=useQueryClient();
  const business=useGetBusiness();
  const [booking,setBooking]=useState<Booking|null>(null);
  const [bookingPaymentMessage,setBookingPaymentMessage]=useState('');
  const [selectedRoomId,setSelectedRoomId]=useState(0);
  const selectedRoom=rooms.find(room=>room.id===selectedRoomId);

  async function startBookingPayment(record:Booking) {
    setBookingPaymentMessage('');
    try {
      const session=await pay.mutateAsync({id:record.id});
      if(!session.keyId||!session.razorpayOrderId)throw new Error('Payment setup is incomplete.');
      if(!window.Razorpay)await new Promise<void>((resolve,reject)=>{const script=document.createElement('script');script.src='https://checkout.razorpay.com/v1/checkout.js';script.onload=()=>resolve();script.onerror=()=>reject(new Error('Payment window could not be loaded.'));document.body.appendChild(script);});
      if(!window.Razorpay)throw new Error('Payment window unavailable.');
      new window.Razorpay({
        key:session.keyId,order_id:session.razorpayOrderId,amount:session.amount,currency:session.currency,
        name:'Tiwari Dhaba',description:`Room booking ${record.reference}`,
        handler:async(response:RazorpayResponse)=>{try{const result=await verify.mutateAsync({data:{kind:'booking',recordId:record.id,razorpayOrderId:response.razorpay_order_id,razorpayPaymentId:response.razorpay_payment_id,razorpaySignature:response.razorpay_signature}});if(!result.verified)throw new Error('Payment verification did not complete.');setBooking(current=>current?.id===record.id?{...current,paymentStatus:'paid'}:current);setBookingPaymentMessage('Payment verified by the app server.');await qc.invalidateQueries({queryKey:getListBookingsQueryKey()});}catch{setBookingPaymentMessage('Payment could not be verified yet. Your saved booking is still available; retry online or pay at the counter.');}},
        modal:{ondismiss:()=>setBookingPaymentMessage('Payment window closed. Your booking is saved; retry online or pay at the counter.')},
      }).open();
    } catch(error) {
      setBookingPaymentMessage(error instanceof Error?`${error.message} Your booking is saved; retry online or pay at the counter.`:'Online payment is unavailable. Your booking is saved; retry or pay at the counter.');
    }
  }

  async function submit(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f=new FormData(e.currentTarget);
    try {
      const result=await create.mutateAsync({data:{customerName:String(f.get('name')).trim(),phone:String(f.get('phone')).trim(),checkIn:String(f.get('checkIn')),checkOut:String(f.get('checkOut')),guests:Number(f.get('guests')),roomTypeId:Number(f.get('roomTypeId')),paymentMethod:String(f.get('paymentMethod')) as 'counter'|'online'}});
      window.gtag?.('event', 'booking_request_submitted', { room_type: result.roomTypeName, payment_method: result.paymentMethod });
      setBooking(result);
      await qc.invalidateQueries({queryKey:getListBookingsQueryKey()});
      if(result.paymentMethod==='online')await startBookingPayment(result);
    } catch {/* Error displayed below. */}
  }

  if(booking) return <div className="mx-auto max-w-2xl rounded-[2rem] border border-[#d9c9ae] bg-card p-8 text-center"><Check className="mx-auto h-12 w-12 rounded-full bg-[#e5eadb] p-2 text-[#5c7641]"/><p className="mt-4 text-xs font-bold uppercase tracking-[.16em] text-primary">Booking request sent</p><h1 className="serif mt-2 text-4xl font-bold">We have your request.</h1><p className="mt-3 text-muted-foreground">Reference <strong className="text-foreground">{booking.reference}</strong> · Status: {booking.status}</p><p className="mt-2 text-sm">Payment: {booking.paymentStatus==='paid'?'Verified paid':booking.paymentMethod==='online'?'Pending online payment':'Pay at counter'}</p>{!booking.priceIsPlaceholder&&<p className="mt-2 text-sm">Stay total: {money(booking.total)} · amount due now: {money(booking.paymentAmount)}</p>}{booking.priceIsPlaceholder&&<p className="mt-2 text-sm">Room price will be confirmed by the team.</p>}<p className="mt-2 text-xs text-muted-foreground">Your booking request is saved. The team will confirm availability.</p>{bookingPaymentMessage&&<p role="status" className="mt-4 rounded-xl bg-[#f4ead8] p-3 text-sm text-[#745d43]">{bookingPaymentMessage}</p>}{booking.paymentMethod==='online'&&booking.paymentStatus!=='paid'&&<Button className="mt-5" onClick={()=>void startBookingPayment(booking)} disabled={pay.isPending||verify.isPending}>Retry online payment</Button>}<WhatsAppButton number={business.data?.whatsappNumber} message={`New Tiwari Dhaba room booking ${booking.reference}\nName: ${booking.customerName}\nPhone: ${booking.phone}\nRoom: ${booking.roomTypeName}\nStay: ${booking.checkIn} to ${booking.checkOut}\nGuests: ${booking.guests}\nTotal: ${booking.priceIsPlaceholder?'To be confirmed':money(booking.total)}\nAmount due now: ${booking.priceIsPlaceholder?'To be confirmed':money(booking.paymentAmount)}\nPayment: ${booking.paymentStatus}`} /><Button className="mt-6" variant="line" onClick={()=>{setBooking(null);setBookingPaymentMessage('');}}>Back to rooms</Button></div>;
  return <><PageIntro eyebrow="Rest easy in Kanpur" title="AC & Non-AC rooms in Kanpur" text="A practical place to recharge on your journey. Room prices are confirmed by the owner. Call or send a booking request to check availability."/><div className="grid gap-5 lg:grid-cols-[1.05fr_.95fr]"><div className="space-y-4">{roomsQuery.isLoading?<LoadingBlock rows={2}/>:roomsQuery.isError?<ErrorBlock retry={()=>roomsQuery.refetch()}/>:rooms.length?rooms.map(room=><RoomCard key={room.id} room={room}/>):<div className="rounded-2xl border border-dashed border-border bg-card p-6 text-sm text-muted-foreground">Room information is being updated. Contact the counter to confirm availability.</div>}<div className="rounded-2xl bg-[#e6ead9] p-5"><Waves className="text-[#64794b]"/><h3 className="serif mt-3 text-xl font-bold">Swimming pool — coming soon</h3><p className="mt-1 text-sm text-[#4f5a40]">A swimming pool is being built at Tiwari Dhaba. It is not open yet; we will announce it here once it is ready.</p></div></div>
  <form onSubmit={submit} className="rounded-[1.6rem] border border-[#dccdb6] bg-[#fbf6ea] p-5 sm:p-7"><div className="flex items-center gap-2 text-primary"><BedDouble size={19}/><span className="text-xs font-bold uppercase tracking-[.15em]">Request a room</span></div><h2 className="serif mt-2 text-2xl font-bold">Plan your stay</h2><p className="mt-1 text-sm text-muted-foreground">Booking requests are confirmed by the team.</p><div className="mt-5 space-y-3"><Field label="Your name" name="name" required placeholder="Full name" data-testid="input-book-name"/><Field label="Mobile number" name="phone" required minLength={8} placeholder="For booking updates" data-testid="input-book-phone"/><SelectField label="Room type" name="roomTypeId" required onChange={e=>setSelectedRoomId(Number(e.target.value))}><option value="">Choose a room</option>{rooms.map(r=><option key={r.id} value={r.id}>{r.name} · {r.priceIsPlaceholder?'Price to confirm':money(r.pricePerNight)+' / night'}</option>)}</SelectField><div className="grid grid-cols-2 gap-3"><Field label="Check-in" name="checkIn" type="date" required min={new Date().toISOString().slice(0,10)}/><Field label="Check-out" name="checkOut" type="date" required min={new Date().toISOString().slice(0,10)}/></div><Field label="Guests" name="guests" type="number" min={1} max={20} defaultValue={2} required/><SelectField label="Payment option" name="paymentMethod"><option value="counter">Pay at counter</option><option value="online" disabled={!selectedRoom||selectedRoom.priceIsPlaceholder}>Online (requires a confirmed room price)</option></SelectField>{selectedRoom?.priceIsPlaceholder&&<p className="text-xs leading-5 text-muted-foreground">Room pricing is being confirmed. You can save the booking and pay at the counter.</p>}<p className="text-xs leading-5 text-muted-foreground">Online payment appears only when the room price is confirmed and Razorpay is configured. Payments are verified server-side.</p>{create.isError&&<p role="alert" className="text-sm font-semibold text-destructive">We couldn’t send this request. Please review the details.</p>}<Button type="submit" className="w-full" disabled={create.isPending||rooms.length===0} testId="button-submit-booking">{create.isPending?'Sending request…':'Request booking'}</Button></div></form></div></>;
}
function RoomCard({room}:{room:RoomType}) { return <div className="grid overflow-hidden rounded-[1.5rem] border border-[#dfd1bc] bg-card sm:grid-cols-[.82fr_1.18fr]"><div className="p-3">{room.imagePath?<img src={room.imagePath} alt={`${room.name} accommodation at Tiwari Dhaba in Kanpur`} loading="lazy" width={800} height={600} className="h-full min-h-36 w-full rounded-xl object-cover"/>:<Placeholder label={`${room.name} photo`}/>}</div><div className="p-4 sm:py-5"><p className="text-xs font-bold uppercase tracking-[.14em] text-primary">Stay</p><h2 className="serif mt-1 text-2xl font-bold">{room.name}</h2><p className="mt-2 text-sm leading-5 text-muted-foreground">{room.description}</p><p className="mt-3 font-bold">{room.priceIsPlaceholder?'Price to be confirmed':`${money(room.pricePerNight)} / night`}</p></div></div>; }
function GalleryLightbox({item,onClose}:{item:GalleryImage;onClose:()=>void}){
  useEffect(()=>{
    const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape')onClose();};
    document.addEventListener('keydown',onKey);
    return ()=>document.removeEventListener('keydown',onKey);
  },[onClose]);
  return <motion.div
    className="gallery-lightbox"
    role="dialog"
    aria-modal="true"
    aria-label={item.caption||item.section}
    onClick={onClose}
    initial={{opacity:0}}
    animate={{opacity:1}}
    exit={{opacity:0}}
    transition={{duration:.2}}
  >
    <motion.button
      type="button"
      className="gallery-lightbox-close tap-scale"
      onClick={onClose}
      aria-label="Close photo"
      data-testid="button-lightbox-close"
    ><X size={22}/></motion.button>
    <motion.img
      src={item.imagePath||''}
      alt={`${item.caption} at Tiwari Dhaba, Kanpur`}
      className="gallery-lightbox-image"
      onClick={e=>e.stopPropagation()}
      initial={{scale:.92,opacity:0}}
      animate={{scale:1,opacity:1}}
      exit={{scale:.92,opacity:0}}
      transition={{duration:.22,ease:'easeOut'}}
    />
    {(item.caption||item.section)&&<p className="gallery-lightbox-caption" onClick={e=>e.stopPropagation()}>{item.caption||item.section}</p>}
  </motion.div>;
}
function GalleryPage(){const q=useListGallery();const images=q.data||[];const [openImage,setOpenImage]=useState<GalleryImage|null>(null);return <><PageIntro eyebrow="A look around" title="Dhaba, room & event lawn gallery — Kanpur" text="Photos from the food, rooms and spaces at Tiwari Dhaba will be added by the owner. For now, every image slot is clearly marked."/><div className="space-y-10">{gallerySections.filter(section=>section!=='Pool').map((section,idx)=>{const cards=images.filter(i=>i.section.toLowerCase()===section.toLowerCase()&&i.imagePath&&!i.isPlaceholder);return <section key={section}><div className="mb-4 flex items-end justify-between"><h2 className="serif text-2xl font-bold sm:text-3xl">{section}</h2><span className="text-xs font-semibold text-muted-foreground">{cards.length||'—'} {cards.length===1?'photo':'photos'}</span></div>{q.isLoading?<LoadingBlock rows={1}/>:q.isError?<ErrorBlock retry={()=>q.refetch()}/>:<div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{cards.length?cards.map(card=><GalleryCard key={card.id} item={card} onOpen={setOpenImage}/>):[0,1].map(n=><Placeholder key={n} tall label={`${section} photo placeholder`}/>)}</div>}</section>})}</div>
  <AnimatePresence>{openImage&&<GalleryLightbox item={openImage} onClose={()=>setOpenImage(null)}/>}</AnimatePresence>
  </>}
function GalleryCard({item,onOpen}:{item:GalleryImage;onOpen:(item:GalleryImage)=>void}){
  const hasRealPhoto=item.imagePath&&!item.isPlaceholder;
  return <figure className="overflow-hidden rounded-2xl border border-[#dfd1bc] bg-card p-3">
    {hasRealPhoto
      ? <button type="button" className="gallery-thumb-button tap-scale" onClick={()=>onOpen(item)} aria-label={`Open ${item.caption||item.section} photo`} data-testid={`button-gallery-zoom-${item.id}`}>
          <img className="h-56 w-full rounded-xl object-cover" src={item.imagePath ?? undefined} alt={`${item.caption} at Tiwari Dhaba, Kanpur`} loading="lazy" width={900} height={700}/>
        </button>
      : <Placeholder tall label={`${item.section} photo`}/>}
    <figcaption className="px-1 pb-1 pt-3 text-sm font-semibold">{item.caption||item.section}</figcaption>
  </figure>;
}
function ReviewsPage(){const b=useGetBusiness();
  // Verified directly against the live Google Business Profile listing —
  // kept as a static fallback (not solely b.data?.rating) so the trust
  // signal still renders even if the backend/API is unreachable.
  const rating = Number(b.data?.rating) || 3.8;
  const reviewCount = b.data?.reviewCount || '513+ Google reviews';
  return <div className="mx-auto max-w-4xl"><PageIntro eyebrow="Guest feedback" title="Google reviews & rating — Tiwari Dhaba, Kanpur" text="Real, verified feedback from Google — nothing on this page is invented."/><div className="grid gap-5 sm:grid-cols-[.85fr_1.15fr]"><div className="rounded-[1.7rem] bg-[#593a2a] p-7 text-[#fff4e2] sm:p-9"><p className="text-xs font-bold uppercase tracking-[.16em] text-[#e0bd7c]">Google Business Profile</p><div className="mt-4 flex items-center gap-3"><span className="serif text-5xl font-bold">{rating}</span><div><div className="flex gap-0.5 text-[#e5b45c]">{Array.from({length:5}).map((_,i)=><Star key={i} size={16} fill={i<Math.round(rating)?'currentColor':'none'}/>)}</div><p className="mt-1 text-xs text-[#e1d1bb]">{reviewCount}</p></div></div><p className="mt-4 text-sm leading-6 text-[#e1d1bb]">Open Google to check the current rating, recent customer comments, directions and business information.</p><a className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-[#e5b45c] px-5 font-bold text-[#2a1a11] no-underline" href={GOOGLE_MAPS_URL} target="_blank" rel="noopener noreferrer">Open Google listing ↗</a><Link href="/rate" className="mt-3 inline-flex min-h-11 items-center justify-center rounded-full border border-[#e5b45c] px-5 font-bold text-[#fff4e2] no-underline">Rate your experience</Link></div><div className="flex flex-col justify-center rounded-[1.7rem] border border-dashed border-[#cdbc9e] bg-[#faf4e7] p-7 sm:p-9"><div className="grid h-12 w-12 place-items-center rounded-full bg-[#eee3cf] text-[#80664a]"><Star size={21}/></div><h2 className="serif mt-4 text-2xl font-bold">Authentic feedback only</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Customer comments will appear here only when the owner provides genuine review text or a verified integration is configured. This avoids publishing invented testimonials.</p><p className="mt-4 text-xs text-muted-foreground">Business: {b.data?.name || 'Tiwari Dhaba'} · {b.data?.location || BUSINESS_ADDRESS_FULL}</p></div></div></div>}
function AdminPage(){const [session] = useLocation();const auth=useGetAdminSession({query:{queryKey:getGetAdminSessionQueryKey()}});const login=useAdminLogin();const logout=useAdminLogout();const qc=useQueryClient();const [tab,setTab]=useState('Overview');const dash=useGetAdminDashboard({query:{enabled:!!auth.data?.authenticated,queryKey:getGetAdminDashboardQueryKey()}});const orders=useListOrders({query:{enabled:!!auth.data?.authenticated,queryKey:getListOrdersQueryKey()}});const bookings=useListBookings({query:{enabled:!!auth.data?.authenticated,queryKey:getListBookingsQueryKey()}});const menu=useListMenu({query:{enabled:!!auth.data?.authenticated,queryKey:getListMenuQueryKey()}});const rooms=useListRooms({query:{enabled:!!auth.data?.authenticated,queryKey:getListRoomsQueryKey()}});const gallery=useListGallery({query:{enabled:!!auth.data?.authenticated,queryKey:getListGalleryQueryKey()}});
  const doLogout=async()=>{await logout.mutateAsync();await qc.invalidateQueries({queryKey:getGetAdminSessionQueryKey()});};
  if(auth.isLoading)return <div className="mx-auto max-w-3xl"><PageIntro eyebrow="Owner desk" title="Admin" text="Loading secure owner session…"/><LoadingBlock rows={2}/></div>;
  if(auth.isError)return <div className="mx-auto max-w-xl"><PageIntro eyebrow="Owner desk" title="Admin access" text="Couldn’t confirm the admin session."/><ErrorBlock retry={()=>auth.refetch()}/></div>;
  if(!auth.data?.authenticated)return <div className="mx-auto grid max-w-4xl overflow-hidden rounded-[2rem] border border-[#d9c8ac] bg-card shadow-[var(--shadow-warm)] md:grid-cols-[.9fr_1.1fr]"><div className="bg-[#593a2a] p-7 text-[#fff4e2] sm:p-10"><ShieldCheck size={25} className="text-[#e3bd78]"/><p className="mt-5 text-xs font-bold uppercase tracking-[.17em] text-[#e3bd78]">Owner access</p><h1 className="serif mt-2 text-4xl font-bold">The counter,<br/>from here.</h1><p className="mt-4 text-sm leading-6 text-[#e1d1bb]">Manage incoming orders, booking requests, menu details, rooms and gallery placeholders.</p></div><form className="space-y-4 p-6 sm:p-10" onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);try{await login.mutateAsync({data:{email:String(f.get('email')),password:String(f.get('password'))}});await qc.invalidateQueries({queryKey:getGetAdminSessionQueryKey()});}catch{/* Error shown. */}}}><p className="text-xs font-bold uppercase tracking-[.15em] text-primary">Sign in</p><Field name="email" type="email" label="Email" required placeholder="Owner email" data-testid="input-admin-email"/><Field name="password" type="password" label="Password" required placeholder="Admin password" data-testid="input-admin-password"/>{login.isError&&<p role="alert" className="text-sm font-semibold text-destructive">Sign in failed. Check your details and try again.</p>}{auth.data?.configured===false&&<p className="rounded-xl bg-[#f4ead8] p-3 text-xs leading-5 text-[#745d43]">Admin credentials are not configured on the server yet.</p>}<Button type="submit" className="w-full" disabled={login.isPending} testId="button-admin-login">{login.isPending?'Signing in…':'Sign in to dashboard'}</Button><p className="text-xs leading-5 text-muted-foreground">Owner-only area. Credentials are checked by the app server.</p></form></div>;
  return <div><div className="flex flex-wrap items-start justify-between gap-4"><PageIntro eyebrow="Owner desk" title="Good day." text="Your live service overview and the tools to keep things moving."/><Button variant="line" onClick={doLogout} disabled={logout.isPending} testId="button-admin-logout">Sign out</Button></div><div className="mb-6 flex gap-2 overflow-x-auto pb-2">{['Overview','Orders','Bookings','Menu','Rooms','Gallery'].map(t=><button key={t} onClick={()=>setTab(t)} className={`whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-bold ${tab===t?'bg-[#593a2a] text-[#fff4e2]':'border border-border bg-card text-[#654d38]'}`} data-testid={`tab-admin-${t.toLowerCase()}`}>{t}</button>)}</div>
  {tab==='Overview'&&<div className="space-y-6">{dash.isLoading?<LoadingBlock rows={3}/>:dash.isError?<ErrorBlock retry={()=>dash.refetch()}/>:<><div className="grid gap-3 sm:grid-cols-3">{[['Open orders',dash.data?.openOrders??0],['Pending bookings',dash.data?.pendingBookings??0],["Today's orders",dash.data?.todayOrders??0]].map(([label,val])=><div key={label} className="rounded-2xl border border-[#ddceb7] bg-card p-5"><p className="text-sm font-semibold text-muted-foreground">{label}</p><p className="serif mt-2 text-4xl font-bold text-primary">{val}</p></div>)}</div><div className="grid gap-5 lg:grid-cols-2"><div className="rounded-2xl border border-border bg-card p-5"><h2 className="serif text-2xl font-bold">Recent orders</h2><OrderList orders={dash.data?.recentOrders||[]} refresh={()=>qc.invalidateQueries({queryKey:getListOrdersQueryKey()})}/></div><div className="rounded-2xl border border-border bg-card p-5"><h2 className="serif text-2xl font-bold">Recent bookings</h2><BookingList bookings={dash.data?.recentBookings||[]} refresh={()=>qc.invalidateQueries({queryKey:getListBookingsQueryKey()})}/></div></div></>}</div>}
  {tab==='Orders'&&<AdminOrders query={orders} refresh={()=>qc.invalidateQueries({queryKey:getListOrdersQueryKey()})}/>}
  {tab==='Bookings'&&<AdminBookings query={bookings} refresh={()=>qc.invalidateQueries({queryKey:getListBookingsQueryKey()})}/>}
  {tab==='Menu'&&<AdminMenu query={menu} refresh={()=>qc.invalidateQueries({queryKey:getListMenuQueryKey()})}/>}
  {tab==='Rooms'&&<AdminRooms query={rooms} refresh={()=>qc.invalidateQueries({queryKey:getListRoomsQueryKey()})}/>}
  {tab==='Gallery'&&<AdminGallery query={gallery} refresh={()=>qc.invalidateQueries({queryKey:getListGalleryQueryKey()})}/>}
  </div>;
}
function OrderList({orders,refresh}:{orders:Order[];refresh:()=>void}) {
  const update=useUpdateOrder();
  return <div className="mt-4 space-y-3">{!orders.length?<p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">No orders to show.</p>:orders.map(order=>{const hasPlaceholder=order.items.some(item=>item.priceIsPlaceholder);return <div key={order.id} className="rounded-xl border border-border p-4" data-testid={`order-row-${order.id}`}><div className="flex flex-wrap justify-between gap-2"><strong>{order.reference} · {order.customerName}</strong><span className="rounded-full bg-[#f2e7d4] px-2.5 py-1 text-xs font-bold">{order.status}</span></div><p className="mt-1 text-xs text-muted-foreground">{order.items.map(item=>`${item.quantity} × ${item.name}`).join(', ')} · {hasPlaceholder?'Price to confirm':money(order.total)} · {order.fulfillment}</p><p className="mt-1 text-xs">Payment: {order.paymentStatus} · {order.paymentMethod}</p><div className="mt-3 flex flex-wrap gap-2">{(['Received','Preparing','Ready','Completed'] as const).filter(status=>status!==order.status).map(status=><button key={status} onClick={async()=>{await update.mutateAsync({id:order.id,data:{status}});refresh();}} className="rounded-full border border-border px-3 py-1.5 text-xs font-bold hover:bg-muted" data-testid={`order-status-${order.id}-${status.toLowerCase()}`}>Mark {status}</button>)}</div></div>})}</div>;
}
function BookingList({bookings,refresh}:{bookings:Booking[];refresh:()=>void}) {
  const update=useUpdateBooking();
  return <div className="mt-4 space-y-3">{!bookings.length?<p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">No booking requests to show.</p>:bookings.map(booking=><div key={booking.id} className="rounded-xl border border-border p-4" data-testid={`booking-row-${booking.id}`}><div className="flex flex-wrap justify-between gap-2"><strong>{booking.reference} · {booking.customerName}</strong><span className="rounded-full bg-[#f2e7d4] px-2.5 py-1 text-xs font-bold">{booking.status}</span></div><p className="mt-1 text-xs text-muted-foreground">{booking.roomTypeName} · {booking.checkIn} – {booking.checkOut} · {booking.guests} guests · {booking.priceIsPlaceholder?'Price to confirm':`${money(booking.total)} total · ${money(booking.paymentAmount)} due now`}</p><p className="mt-1 text-xs">Payment: {booking.paymentStatus} · {booking.paymentMethod}</p><div className="mt-3 flex gap-2">{(['Confirmed','Rejected'] as const).filter(status=>status!==booking.status).map(status=><button key={status} onClick={async()=>{await update.mutateAsync({id:booking.id,data:{status}});refresh();}} className={`rounded-full px-3 py-1.5 text-xs font-bold ${status==='Confirmed'?'bg-[#e4ead7] text-[#536b39]':'bg-[#f7e5db] text-[#87452f]'}`} data-testid={`booking-${status.toLowerCase()}-${booking.id}`}>{status==='Confirmed'?'Confirm booking':'Reject'}</button>)}</div></div>)}</div>;
}
function AdminOrders({query,refresh}:{query:any;refresh:()=>void}){return query.isLoading?<LoadingBlock/>:query.isError?<ErrorBlock retry={()=>query.refetch()}/>:<OrderList orders={query.data||[]} refresh={refresh}/>;}
function AdminBookings({query,refresh}:{query:any;refresh:()=>void}){return query.isLoading?<LoadingBlock/>:query.isError?<ErrorBlock retry={()=>query.refetch()}/>:<BookingList bookings={query.data||[]} refresh={refresh}/>;}
function AdminMenu({query,refresh}:{query:any;refresh:()=>void}) {
  const create=useCreateMenuItem(); const update=useUpdateMenuItem(); const remove=useDeleteMenuItem(); const [edit,setEdit]=useState<MenuItem|null>(null);
  return <section><div className="mb-4 flex items-center justify-between"><h2 className="serif text-2xl font-bold">Menu management</h2><Button onClick={()=>setEdit({id:0,name:'',category:'Breakfast',description:'',price:100,priceIsPlaceholder:true,available:true,imagePath:null})}>Add item</Button></div>{query.isLoading?<LoadingBlock/>:query.isError?<ErrorBlock retry={()=>query.refetch()}/>:<div className="space-y-3">{(query.data||[]).map((item:MenuItem)=><div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4"><div><strong>{item.name}</strong><p className="text-xs text-muted-foreground">{item.category} · {item.priceIsPlaceholder?'Price placeholder':money(item.price)} · {item.available?'Available':'Unavailable'}</p></div><div className="flex gap-2"><Button variant="line" onClick={()=>setEdit(item)}>Edit</Button><Button variant="line" onClick={async()=>{if(window.confirm(`Remove ${item.name} from the menu?`)){await remove.mutateAsync({id:item.id});refresh();}}}>Remove</Button></div></div>)}</div>}{edit&&<AdminModal title={edit.id?'Edit menu item':'Add menu item'} close={()=>setEdit(null)} submit={async form=>{const data={name:String(form.get('name')),category:String(form.get('category')),description:String(form.get('description')),price:Number(form.get('price')||100),priceIsPlaceholder:form.get('placeholder')==='on',available:form.get('available')==='on',imagePath:String(form.get('imagePath')||'')||null};if(edit.id)await update.mutateAsync({id:edit.id,data});else await create.mutateAsync({data});refresh();setEdit(null);}}><Field label="Name" name="name" defaultValue={edit.name} required/><SelectField label="Category" name="category" defaultValue={edit.category}>{categories.map(category=><option key={category} value={category}>{category}</option>)}</SelectField><Field label="Description" name="description" defaultValue={edit.description}/><Field label="Price (₹)" name="price" type="number" min="1" max="200" defaultValue={edit.price}/><Field label="Photo path (leave blank to remove the photo)" name="imagePath" defaultValue={edit.imagePath||''} placeholder="Or upload a photo below"/><label className="flex gap-2 text-sm"><input type="checkbox" name="placeholder" defaultChecked={edit.priceIsPlaceholder}/> Price is a placeholder</label><label className="flex gap-2 text-sm"><input type="checkbox" name="available" defaultChecked={edit.available}/> Available</label></AdminModal>}</section>;
}
function AdminRooms({query,refresh}:{query:any;refresh:()=>void}){const create=useCreateRoomType();const update=useUpdateRoomType();const [edit,setEdit]=useState<RoomType|null>(null);return <section><div className="mb-4 flex justify-between"><h2 className="serif text-2xl font-bold">Room management</h2><Button onClick={()=>setEdit({id:0,name:'',description:'',pricePerNight:0,priceIsPlaceholder:true,imagePath:null,blockedDates:[]})}>Add room type</Button></div>{query.isLoading?<LoadingBlock/>:query.isError?<ErrorBlock retry={()=>query.refetch()}/>:<div className="space-y-3">{(query.data||[]).map((r:RoomType)=><div key={r.id} className="flex justify-between rounded-xl border border-border bg-card p-4"><div><strong>{r.name}</strong><p className="text-xs text-muted-foreground">{r.priceIsPlaceholder?'Price placeholder':money(r.pricePerNight)+' / night'} · {r.blockedDates.length} blocked dates</p></div><Button variant="line" onClick={()=>setEdit(r)}>Edit</Button></div>)}</div>}{edit&&<AdminModal title={edit.id?'Edit room type':'Add room type'} close={()=>setEdit(null)} submit={async f=>{const data={name:String(f.get('name')),description:String(f.get('description')),pricePerNight:Number(f.get('price')||0),priceIsPlaceholder:f.get('placeholder')==='on',imagePath:String(f.get('imagePath')||'')||null,blockedDates:String(f.get('blockedDates')||'').split(',').map(s=>s.trim()).filter(Boolean)};if(edit.id)await update.mutateAsync({id:edit.id,data});else await create.mutateAsync({data});refresh();setEdit(null);}}><Field label="Room type" name="name" defaultValue={edit.name} required/><Field label="Description" name="description" defaultValue={edit.description}/><Field label="Price per night (₹)" name="price" type="number" min="0" defaultValue={edit.pricePerNight}/><Field label="Image URL / path" name="imagePath" defaultValue={edit.imagePath||''}/><Field label="Blocked dates (comma separated)" name="blockedDates" defaultValue={edit.blockedDates.join(', ')}/><label className="flex gap-2 text-sm"><input type="checkbox" name="placeholder" defaultChecked={edit.priceIsPlaceholder}/> Price is a placeholder</label></AdminModal>}</section>}
function AdminGallery({query,refresh}:{query:any;refresh:()=>void}) {
  const create=useCreateGalleryImage(); const update=useUpdateGalleryImage(); const [edit,setEdit]=useState<GalleryImage|null>(null);
  return <section><div className="mb-4 flex justify-between"><h2 className="serif text-2xl font-bold">Gallery management</h2><Button onClick={()=>setEdit({id:0,section:'Food',caption:'',imagePath:null,isPlaceholder:true})}>Add photo slot</Button></div><p className="mb-4 text-sm text-muted-foreground">Upload real owner-provided photos. Clear a photo path and save to restore that section’s labeled placeholder.</p>{query.isLoading?<LoadingBlock/>:query.isError?<ErrorBlock retry={()=>query.refetch()}/>:<div className="space-y-3">{(query.data||[]).map((image:GalleryImage)=><div key={image.id} className="flex items-center justify-between rounded-xl border border-border bg-card p-4"><div><strong>{image.section}</strong><p className="text-xs text-muted-foreground">{image.caption} · {image.isPlaceholder?'Placeholder':'Image set'}</p></div><Button variant="line" onClick={()=>setEdit(image)}>Edit</Button></div>)}</div>}{edit&&<AdminModal title={edit.id?'Edit gallery image':'Add gallery slot'} close={()=>setEdit(null)} submit={async form=>{const data={section:String(form.get('section')),caption:String(form.get('caption')),imagePath:String(form.get('imagePath')||'')||null};if(edit.id)await update.mutateAsync({id:edit.id,data});else await create.mutateAsync({data});refresh();setEdit(null);}}><SelectField label="Section" name="section" defaultValue={edit.section}>{gallerySections.map(section=><option key={section} value={section}>{section}</option>)}</SelectField><Field label="Caption" name="caption" defaultValue={edit.caption}/><Field label="Photo path (leave blank to remove the photo)" name="imagePath" defaultValue={edit.imagePath||''} placeholder="Or upload a photo below"/></AdminModal>}</section>;
}
function AdminModal({title,close,submit,children}:{title:string;close:()=>void;submit:(f:FormData)=>Promise<void>;children:React.ReactNode}) {
  const [busy,setBusy]=useState(false); const [error,setError]=useState('');
  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#302016]/55 p-0 sm:items-center sm:p-5"><form onSubmit={async e=>{e.preventDefault();setBusy(true);setError('');try{const formData=new FormData(e.currentTarget);const selected=formData.get('imageFile');if(selected instanceof File&&selected.size>0)formData.set('imagePath',await uploadDhabaImage(selected));await submit(formData);}catch(reason){setError(reason instanceof Error?reason.message:'Could not save these changes.');}finally{setBusy(false);}}} className="max-h-[92dvh] w-full max-w-lg space-y-4 overflow-y-auto rounded-t-[1.6rem] border border-border bg-background p-5 shadow-2xl sm:rounded-[1.6rem] sm:p-7"><div className="flex items-center justify-between"><h2 className="serif text-2xl font-bold">{title}</h2><button type="button" onClick={close} className="grid h-10 w-10 place-items-center rounded-full border border-border" aria-label="Close"><X/></button></div>{children}<Field label="Upload a real photo (JPEG, PNG or WebP; up to 8 MB)" name="imageFile" type="file" accept="image/jpeg,image/png,image/webp"/>{error&&<p role="alert" className="rounded-xl bg-[#f7e5db] p-3 text-sm text-[#87452f]">{error}</p>}<div className="flex gap-3 pt-2"><Button type="submit" disabled={busy} className="flex-1">{busy?'Uploading / saving…':'Save changes'}</Button><Button variant="line" onClick={close}>Cancel</Button></div></form></div>;
}
function ConfirmationPage({kind}:{kind:'order'|'booking'}){const [loc]=useLocation();const params=new URLSearchParams(loc.split('?')[1]||'');const ref=params.get('reference');return <div className="mx-auto max-w-2xl rounded-[2rem] border border-[#d9c9ae] bg-card p-8 text-center sm:p-12"><div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#e5eadb] text-[#5c7641]"><Check/></div><p className="mt-5 text-xs font-bold uppercase tracking-[.16em] text-primary">{kind==='order'?'Order update':'Booking update'}</p><h1 className="serif mt-2 text-4xl font-bold">{kind==='order'?'Your order is in.':'Your stay request is in.'}</h1><p className="mt-3 text-muted-foreground">Reference: <strong className="text-foreground">{ref||'See the confirmation shown after submission'}</strong></p><p className="mt-3 text-xs leading-5 text-muted-foreground">Payment is considered verified only after the app server confirms it. Counter payment remains available.</p><Link href={kind==='order'?'/menu':'/rooms'} className="mt-6 inline-flex rounded-full bg-primary px-5 py-3 font-bold text-primary-foreground no-underline">Back to {kind==='order'?'menu':'rooms'}</Link></div>}
function NotFound(){return <div className="standalone-message" data-testid="page-not-found"><span className="eyebrow">Page not found</span><h1 className="serif">This road<br/><em>doesn’t go anywhere.</em></h1><p className="standalone-copy">That page may have moved. Let’s get you back to Tiwari Dhaba.</p><Link href="/" className="button button-primary magnetic" data-testid="link-not-found-home" data-magnetic>Back to home <ArrowRight size={17}/></Link></div>}
function Router(){const [path]=useLocation();return <MotionExperience><ErrorBoundary resetKey={path}><Shell><Switch><Route path="/" component={HomePage}/><Route path="/menu" component={MenuPage}/><Route path="/rooms" component={RoomsPage}/><Route path="/gallery" component={GalleryPage}/><Route path="/reviews" component={ReviewsPage}/><Route path="/rate" component={RatePage}/><Route path="/admin" component={AdminPage}/><Route path="/thank-you" component={ThankYouPage}/><Route path="/privacy-policy" component={PrivacyPolicyPage}/><Route path="/404" component={NotFound}/><Route path="/order-confirmation">{()=> <ConfirmationPage kind="order"/>}</Route><Route path="/booking-confirmation">{()=> <ConfirmationPage kind="booking"/>}</Route><Route component={NotFound}/></Switch></Shell></ErrorBoundary></MotionExperience>}
function App(){return <QueryClientProvider client={queryClient}><TooltipProvider><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/,'')}><Router/></WouterRouter><Toaster/></TooltipProvider></QueryClientProvider>}

// Used only by the build-time prerender (src/entry-server.tsx). Same tree as
// the browser app, minus the toaster, with the router pinned to `path` and a
// query client that is already seeded with the site data.
export function ServerApp({ client, path }: { client: QueryClient; path: string }) {
  return <QueryClientProvider client={client}><TooltipProvider><WouterRouter ssrPath={path}><Router/></WouterRouter></TooltipProvider></QueryClientProvider>;
}
export default App;