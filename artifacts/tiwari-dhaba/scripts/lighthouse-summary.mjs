// Prints a median-of-N summary of Lighthouse JSON reports.
//   node scripts/lighthouse-summary.mjs <label> <dir-with-json>...
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const [label, ...dirs] = process.argv.slice(2);
const reports = dirs.flatMap(dir => readdirSync(dir).filter(f => f.endsWith('.json')).map(f => JSON.parse(readFileSync(path.join(dir, f), 'utf8'))));
const median = values => { const s = [...values].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const score = (r, id) => Math.round((r.categories[id]?.score ?? 0) * 100);
const metric = (r, id) => r.audits[id]?.numericValue ?? NaN;
const rows = {
  Performance: reports.map(r => score(r, 'performance')),
  Accessibility: reports.map(r => score(r, 'accessibility')),
  'Best Practices': reports.map(r => score(r, 'best-practices')),
  SEO: reports.map(r => score(r, 'seo')),
  'FCP (s)': reports.map(r => metric(r, 'first-contentful-paint') / 1000),
  'LCP (s)': reports.map(r => metric(r, 'largest-contentful-paint') / 1000),
  'Speed Index (s)': reports.map(r => metric(r, 'speed-index') / 1000),
  'TBT (ms)': reports.map(r => metric(r, 'total-blocking-time')),
  CLS: reports.map(r => metric(r, 'cumulative-layout-shift')),
};
console.log(`\n=== ${label}: median of ${reports.length} mobile Lighthouse run(s) ===`);
for (const [name, values] of Object.entries(rows)) {
  const m = median(values);
  console.log(`${name.padEnd(18)} ${Number.isInteger(m) ? m : m.toFixed(name === 'CLS' ? 3 : 2)}   (runs: ${values.map(v => (Number.isInteger(v) ? v : v.toFixed(2))).join(', ')})`);
}
// Failing audits worth looking at
const failing = new Map();
for (const r of reports) for (const a of Object.values(r.audits)) {
  if (a.score !== null && a.score < 0.9 && a.scoreDisplayMode !== 'informative' && a.scoreDisplayMode !== 'notApplicable') failing.set(a.id, a.title);
}
if (failing.size) { console.log('\nAudits below 0.9:'); for (const [id, title] of failing) console.log(` - ${id}: ${title}`); }
