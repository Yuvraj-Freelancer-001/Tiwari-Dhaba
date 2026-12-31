// Post-build checks for the SEO work. Reads dist/public (never the network)
// and fails loudly if something crawlers depend on is missing or wrong.
//   node scripts/verify-build.mjs
import { existsSync, readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist/public');
const SITE_URL = (process.env.SITE_URL || 'https://tiwari-dhaba-navy.vercel.app').trim().replace(/\/+$/, '');

let failed = 0;
const results = [];
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  if (!ok) failed += 1;
}
const read = file => readFile(path.join(dist, file), 'utf8');
const strip = html => html
  .replace(/<script[\s\S]*?<\/script>/gi, ' ')
  .replace(/<style[\s\S]*?<\/style>/gi, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ')
  .trim();
const meta = (html, attr, key) => {
  const m = html.match(new RegExp(`<meta[^>]+${attr}="${key}"[^>]*content="([^"]*)"`, 'i'))
    || html.match(new RegExp(`<meta[^>]+content="([^"]*)"[^>]+${attr}="${key}"`, 'i'));
  return m ? m[1] : null;
};

const contentPages = {
  'index.html': { path: '/', mustContain: ['Tiwari Dhaba', 'NH 19', 'open 24 hours', 'Kanpur'] },
  'menu.html': { path: '/menu', mustContain: ['Dal Makhani', 'Paneer Butter Masala', '₹'] },
  'rooms.html': { path: '/rooms', mustContain: ['Premium AC Rooms', 'Non-AC Rooms', '₹1,500', '₹1,000'] },
  'gallery.html': { path: '/gallery', mustContain: ['Tiwari Dhaba'] },
  'reviews.html': { path: '/reviews', mustContain: ['Tiwari Dhaba', 'Google'] },
  'event-lawn.html': { path: '/event-lawn', mustContain: ['Event lawn near Panki, Kanpur', 'NH 19', '+91 96701 35454'] },
  'contact.html': { path: '/contact', mustContain: ['Contact Tiwari Dhaba', 'Bhautipratappur', '208020', '+91 96701 35454'] },
  'privacy-policy.html': { path: '/privacy-policy', mustContain: ['Tiwari Dhaba'] },
};
const extraPages = process.env.VERIFY_EXTRA_PAGES ? JSON.parse(process.env.VERIFY_EXTRA_PAGES) : {};
Object.assign(contentPages, extraPages);

check('llms.txt exists with address and phone', existsSync(path.join(dist, 'llms.txt'))
  && /208020/.test(await read('llms.txt')) && /96701 35454/.test(await read('llms.txt')));

for (const [file, spec] of Object.entries(contentPages)) {
  if (!existsSync(path.join(dist, file))) { check(`${file} exists`, false); continue; }
  const html = await read(file);
  const text = strip(html);
  check(`${file}: <html lang="en-IN">`, /<html[^>]+lang="en-IN"/i.test(html));
  const h1 = (html.match(/<h1[\s>]/gi) || []).length;
  check(`${file}: exactly one <h1>`, h1 === 1, `found ${h1}`);
  const title = (html.match(/<title>([^<]*)<\/title>/i) || [])[1] || '';
  check(`${file}: title 10–59 chars`, title.length >= 10 && title.length < 60, `"${title}" (${title.length})`);
  const desc = meta(html, 'name', 'description') || '';
  check(`${file}: description 50–159 chars`, desc.length >= 50 && desc.length < 160, `${desc.length}`);
  const canonical = (html.match(/<link rel="canonical" href="([^"]+)"/i) || [])[1];
  const expected = spec.path === '/' ? `${SITE_URL}/` : `${SITE_URL}${spec.path}`;
  check(`${file}: canonical = ${expected}`, canonical === expected, canonical || 'missing');
  const ogImage = meta(html, 'property', 'og:image') || '';
  check(`${file}: og:image absolute PNG/JPG`, /^https:\/\/.+\.(png|jpe?g)$/i.test(ogImage), ogImage);
  check(`${file}: og:image 1200x630`, meta(html, 'property', 'og:image:width') === '1200' && meta(html, 'property', 'og:image:height') === '630');
  check(`${file}: twitter:image absolute`, /^https:\/\//.test(meta(html, 'name', 'twitter:image') || ''));
  check(`${file}: indexable robots`, !/noindex/i.test(meta(html, 'name', 'robots') || 'noindex'));
  check(`${file}: crawlable text > 600 chars in raw HTML`, text.length > 600, `${text.length} chars`);
  for (const needle of spec.mustContain) {
    check(`${file}: raw HTML contains "${needle}"`, text.toLowerCase().includes(needle.toLowerCase()));
  }
  check(`${file}: no swimming-pool claim`, !/swimming pool/i.test(text.replace(/swimming pool\s*[—-]\s*coming soon[^.]*\.[^.]*\./i, '').replace(/a swimming pool is being built[^.]*\./i, '')), 'pool may only appear as "coming soon"');
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => m[1]);
  for (const [i, block] of blocks.entries()) {
    try { JSON.parse(block); check(`${file}: JSON-LD #${i + 1} parses`, true); }
    catch (e) { check(`${file}: JSON-LD #${i + 1} parses`, false, String(e)); }
  }
  check(`${file}: no aggregateRating markup`, !blocks.some(b => b.includes('aggregateRating')));
  check(`${file}: no unconfirmed Swimming Pool amenity`, !blocks.some(b => /Swimming Pool/i.test(b)));
}

// Structured data that must be in the raw HTML
const typesIn = async file => {
  const html = await read(file);
  const block = (html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/) || [])[1];
  if (!block) return [];
  return JSON.parse(block)['@graph'].flatMap(node => [node['@type']].flat());
};
for (const [file, wanted] of Object.entries({
  'index.html': ['WebSite', 'Restaurant', 'LodgingBusiness', 'EventVenue', 'FAQPage'],
  'menu.html': ['Restaurant', 'Menu', 'BreadcrumbList'],
  'rooms.html': ['Restaurant', 'LodgingBusiness', 'BreadcrumbList'],
})) {
  const types = existsSync(path.join(dist, file)) ? await typesIn(file) : [];
  for (const type of wanted) check(`${file}: JSON-LD has ${type}`, types.includes(type), types.join(','));
}

// Client-only pages must be noindex but still exist (deep links / refresh).
for (const file of ['rate.html', 'thank-you.html', 'order-confirmation.html', 'booking-confirmation.html', 'admin.html']) {
  if (!existsSync(path.join(dist, file))) { check(`${file} exists`, false); continue; }
  const html = await read(file);
  check(`${file}: noindex`, /noindex/i.test(meta(html, 'name', 'robots') || ''));
}

// 404
if (existsSync(path.join(dist, '404.html'))) {
  const html = await read('404.html');
  check('404.html: noindex', /noindex/i.test(meta(html, 'name', 'robots') || ''));
  check('404.html: has page-not-found content', /page not found/i.test(strip(html)));
} else check('404.html exists', false);

// Google Search Console verification files
for (const name of ['google01adbab9bd7ca6b7.html', 'google7a792c9c78cab107.html']) {
  const file = path.join(dist, name);
  check(`${name} exists`, existsSync(file));
  if (existsSync(file)) check(`${name} content exact`, (await read(name)).trim() === `google-site-verification: ${name}`);
}

// Google Tag Manager: present everywhere public when GTM_ID is valid, otherwise absent.
const gtmId = (process.env.GTM_ID || '').trim().toUpperCase();
const gtmOn = /^GTM-[A-Z0-9]{4,12}$/.test(gtmId);
for (const file of [...Object.keys(contentPages), 'admin.html']) {
  if (!existsSync(path.join(dist, file))) continue;
  const html = await read(file);
  const expected = gtmOn && file !== 'admin.html';
  check(`${file}: GTM ${expected ? 'present' : 'absent'}`, expected ? html.includes(`'dataLayer','${gtmId}'`) && html.includes(`ns.html?id=${gtmId}`) : !html.includes('googletagmanager.com'));
  check(`${file}: no separate GA4 script`, !html.includes('gtag/js'));
}

// robots + sitemap
const robots = existsSync(path.join(dist, 'robots.txt')) ? await read('robots.txt') : '';
check('robots.txt has Sitemap line', robots.includes(`Sitemap: ${SITE_URL}/sitemap.xml`));
check('robots.txt does not block everything', !/Disallow:\s*\/\s*$/m.test(robots));
const sitemap = existsSync(path.join(dist, 'sitemap.xml')) ? await read('sitemap.xml') : '';
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
check('sitemap.xml lists URLs under SITE_URL', locs.length >= 5 && locs.every(l => l.startsWith(SITE_URL)), `${locs.length} urls`);
check('sitemap.xml has lastmod on every URL', (sitemap.match(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g) || []).length === locs.length);
check('sitemap.xml excludes noindex pages', !locs.some(l => /\/(rate|admin|thank-you|order-confirmation|booking-confirmation)$/.test(l)));

// og image really is 1200x630 PNG
if (existsSync(path.join(dist, 'og-tiwari-dhaba.png'))) {
  const buf = await readFile(path.join(dist, 'og-tiwari-dhaba.png'));
  const isPng = buf.slice(1, 4).toString() === 'PNG';
  check('og-tiwari-dhaba.png is 1200x630', isPng && buf.readUInt32BE(16) === 1200 && buf.readUInt32BE(20) === 630);
} else check('og-tiwari-dhaba.png exists', false);

// Nothing from the server bundle or leftover template markers is published
for (const f of readdirSync(dist).filter(f => f.endsWith('.html') && !f.startsWith('google'))) {
  const html = await read(f);
  if (/<!--td-/.test(html)) check(`${f}: no leftover <!--td-…--> markers`, false);
}

const width = Math.max(...results.map(r => r.name.length));
for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name.padEnd(width)}${r.detail && !r.ok ? '  → ' + r.detail : ''}`);
console.log(`\n${results.length - failed}/${results.length} checks passed`);
if (failed) process.exit(1);
