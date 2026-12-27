// Build-time prerender.
//
// Runs after `vite build` (client → dist/public) and
// `vite build --ssr src/entry-server.tsx` (server → dist/server).
// For every public route it renders the real React page to HTML, wraps it in
// the built index.html template (so the hashed JS/CSS links are right) and
// writes <route>.html into dist/public. Vercel's `cleanUrls` then serves
// /menu from menu.html, etc. Also writes sitemap.xml and robots.txt from
// SITE_URL, and a real 404.html.
//
// Data comes from the live API (so the HTML matches what the owner has
// published). If the API is asleep or unreachable the committed snapshot in
// src/data/snapshot.json is used instead, and the log says so.

import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'dist/public');
const serverEntry = path.join(root, 'dist/server/entry-server.js');
const snapshotFile = path.join(root, 'src/data/snapshot.json');

const SITE_URL = (process.env.SITE_URL || 'https://tiwari-dhaba-navy.vercel.app').trim().replace(/\/+$/, '');
const API_URL = (process.env.PRERENDER_API_URL || process.env.VITE_API_URL || 'https://tiwari-dhaba.onrender.com').trim().replace(/\/+$/, '');
// Google Tag Manager is optional. It is added only when GTM_ID is set to a
// well-formed container ID; otherwise no tracking code is emitted at all.
const GTM_ID = (process.env.GTM_ID || '').trim().toUpperCase();
const GTM_VALID = /^GTM-[A-Z0-9]{4,12}$/.test(GTM_ID);
const STRICT = process.env.PRERENDER_STRICT === '1'; // any render error fails the build
const REQUIRE_LIVE = process.env.PRERENDER_REQUIRE_LIVE_DATA === '1'; // snapshot fallback fails the build

const log = (...args) => console.log('[prerender]', ...args);
const warn = (...args) => console.warn('[prerender] WARNING:', ...args);

// ---------------------------------------------------------------- data ----

async function fetchJson(url, { attempts = 3, timeoutMs = 60000 } = {}) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      lastError = error;
      warn(`${url} attempt ${attempt}/${attempts} failed: ${error?.message || error}`);
      if (attempt < attempts) await new Promise(resolve => setTimeout(resolve, 4000 * attempt));
    }
  }
  throw lastError;
}

const validators = {
  business: value => value && typeof value === 'object' && typeof value.name === 'string',
  menu: value => Array.isArray(value) && value.length >= 20,
  rooms: value => Array.isArray(value) && value.length >= 1,
  gallery: value => Array.isArray(value),
};

async function loadSiteData() {
  const snapshot = JSON.parse(await readFile(snapshotFile, 'utf8'));
  const endpoints = { business: '/api/business', menu: '/api/menu', rooms: '/api/rooms', gallery: '/api/gallery' };
  const data = {};
  const sources = {};
  for (const [key, endpoint] of Object.entries(endpoints)) {
    try {
      const live = await fetchJson(`${API_URL}${endpoint}`);
      if (!validators[key](live)) throw new Error('unexpected response shape');
      data[key] = live;
      sources[key] = 'live API';
    } catch (error) {
      warn(`using committed snapshot for "${key}" (${error?.message || error})`);
      data[key] = snapshot[key];
      sources[key] = 'snapshot';
    }
  }
  log('data sources:', JSON.stringify(sources));
  if (REQUIRE_LIVE && Object.values(sources).includes('snapshot')) {
    throw new Error('PRERENDER_REQUIRE_LIVE_DATA=1 but the live API could not be used.');
  }
  return data;
}

// Which API data each page actually uses (and therefore embeds for the
// browser to start from).
const SEED_KEYS = {
  '/': ['business', 'menu', 'gallery'],
  '/menu': ['business', 'menu'],
  '/rooms': ['business', 'rooms'],
  '/gallery': ['business', 'gallery'],
  '/reviews': ['business'],
  '/event-lawn': ['business', 'gallery'],
  '/contact': ['business'],
};

// Only used if the server bundle cannot be loaded: keeps every URL working
// (as a client-rendered page) instead of returning 404. Keep in sync with
// src/lib/seo-data.ts.
const FALLBACK_CONTENT_ROUTES = ['/', '/menu', '/rooms', '/gallery', '/reviews', '/event-lawn', '/contact', '/privacy-policy'];
const FALLBACK_SHELL_ROUTES = ['/rate', '/thank-you', '/order-confirmation', '/booking-confirmation', '/admin'];

// ------------------------------------------------------------ templating ----

function safeJson(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function inject(template, marker, fallback, content) {
  if (template.includes(marker)) return template.replace(marker, () => content);
  if (fallback) return template.replace(fallback.pattern, () => fallback.build(content));
  return template;
}

function fileFor(route) {
  return route === '/' ? 'index.html' : `${route.slice(1)}.html`;
}

const gtmHead = `<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');</script>`;
const gtmBody = `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${GTM_ID}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`;

function buildHtml(template, { headHtml, appHtml = '', seed = null, analytics = true }) {
  let html = template;
  if (GTM_VALID && analytics) {
    html = inject(html, '<!--td-gtm-head-->', { pattern: /<head>/i, build: c => `<head>\n${c}` }, gtmHead);
    html = inject(html, '<!--td-gtm-body-->', { pattern: /<body>/i, build: c => `<body>\n${c}` }, gtmBody);
  }
  html = inject(html, '<!--td-head-->', { pattern: /<\/head>/i, build: c => `${c}\n</head>` }, headHtml);
  html = inject(html, '<!--td-body-->', { pattern: /<div id="root"><\/div>/i, build: c => `<div id="root">${c}</div>` }, appHtml);
  const dataScript = seed ? `<script>window.__TD_DATA__=${safeJson(seed)}</script>` : '';
  html = inject(html, '<!--td-data-->', null, dataScript);
  // Remove unused markers so the output has no leftover comments.
  return html.replace(/<!--td-[a-z-]+-->\s*/g, '');
}

// --------------------------------------------------------------- outputs ----

function sitemapXml(paths, lastmod) {
  const urls = paths
    .map(p => {
      const loc = p === '/' ? `${SITE_URL}/` : `${SITE_URL}${p}`;
      return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function robotsTxt() {
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /order-confirmation',
    'Disallow: /booking-confirmation',
    'Disallow: /thank-you',
    '',
    `Sitemap: ${SITE_URL}/sitemap.xml`,
    '',
  ].join('\n');
}

// ------------------------------------------------------------------ main ----

async function main() {
  const templatePath = path.join(publicDir, 'index.html');
  if (!existsSync(templatePath)) throw new Error(`Missing ${templatePath}. Run the client build first.`);
  const template = await readFile(templatePath, 'utf8');
  if (!template.includes('<!--td-body-->')) {
    warn('template markers not found in built index.html; using fallback injection');
  }

  let entry = null;
  try {
    entry = await import(pathToFileURL(serverEntry).href);
  } catch (error) {
    if (STRICT) throw error;
    warn(`could not load the server bundle, pages will be client-rendered with correct <head> only:\n${error?.stack || error}`);
  }

  if (GTM_ID && !GTM_VALID) warn(`GTM_ID "${GTM_ID}" does not look like GTM-XXXXXXX; no tracking code added.`);
  log(GTM_VALID ? `Google Tag Manager: ${GTM_ID}` : 'Google Tag Manager: not configured (GTM_ID unset)');
  const data = await loadSiteData();
  const failures = [];
  const written = [];

  // Routes with real server-rendered content vs. client-only routes (still get
  // their own correctly-tagged HTML file, so deep links and refreshes work).
  const contentPaths = entry ? entry.INDEXABLE_PATHS : FALLBACK_CONTENT_ROUTES;
  const shellPaths = entry
    ? Object.keys(entry.PAGES).filter(p => p !== '/404' && !contentPaths.includes(p))
    : FALLBACK_SHELL_ROUTES;
  const headFor = entry ? entry.headOnly : () => '';

  const write = async (route, html) => {
    const file = path.join(publicDir, fileFor(route));
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, html);
    written.push(path.relative(publicDir, file));
  };

  for (const route of contentPaths) {
    try {
      if (!entry) throw new Error('server bundle unavailable');
      const seedKeys = SEED_KEYS[route] || ['business'];
      const seed = Object.fromEntries(seedKeys.map(key => [key, data[key]]));
      const { appHtml, headHtml } = entry.render(route, data);
      if (appHtml.length < 500) throw new Error(`rendered suspiciously little HTML (${appHtml.length} bytes)`);
      await write(route, buildHtml(template, { headHtml, appHtml, seed }));
    } catch (error) {
      failures.push(route);
      warn(`render failed for ${route}: ${error?.stack || error}`);
      if (STRICT) throw error;
      await write(route, buildHtml(template, { headHtml: headFor(route) }));
    }
  }

  for (const route of shellPaths) {
    // No tracking on the owner's admin screen.
    await write(route, buildHtml(template, { headHtml: headFor(route), analytics: route !== '/admin' }));
  }

  // Real 404 page (served with HTTP 404 by the host).
  try {
    if (!entry) throw new Error('server bundle unavailable');
    const { appHtml, headHtml } = entry.render('/404', data);
    await write('/404', buildHtml(template, { headHtml, appHtml }));
  } catch (error) {
    failures.push('/404');
    warn(`render failed for /404: ${error?.stack || error}`);
    if (STRICT) throw error;
    await write('/404', buildHtml(template, { headHtml: headFor('/404') }));
  }

  const lastmod = process.env.SITEMAP_LASTMOD || new Date().toISOString().slice(0, 10);
  await writeFile(path.join(publicDir, 'sitemap.xml'), sitemapXml(contentPaths, lastmod));
  await writeFile(path.join(publicDir, 'robots.txt'), robotsTxt());
  if (entry) await writeFile(path.join(publicDir, 'llms.txt'), entry.llmsTxt(data));

  log(`wrote ${written.length} pages: ${written.join(', ')}`);
  log(`sitemap.xml (${contentPaths.length} URLs, lastmod ${lastmod}) and robots.txt for ${SITE_URL}`);
  if (failures.length) warn(`fell back to client rendering for: ${failures.join(', ')}`);
}

main().catch(error => {
  console.error('[prerender] FAILED:', error?.stack || error);
  process.exit(1);
});
