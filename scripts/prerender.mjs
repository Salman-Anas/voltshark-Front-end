// Runs after `vite build`. Writes search-engine-ready HTML for every page, plus sitemap.xml and robots.txt.
//
// Each model gets dist/bikes/<slug>.html with its own title, description, canonical URL, share tags,
// structured data and a plain-text summary inside #root (the app replaces it once it loads).
// Models come from the live API (VITE_API_URL); if it can't be reached, scripts/models-fallback.json is used.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as seo from '../src/lib/seo-core.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(here, '../dist');
const SITE = (process.env.VITE_SITE_URL || seo.DEFAULT_SITE_URL).replace(/\/+$/, '');
const API = (process.env.VITE_API_URL || '').trim().replace(/\/+$/, '');

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const jsonLd = (data, id) => `<script type="application/ld+json" id="${id}">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
const rupees = (n) => `Rs ${Math.round(n).toLocaleString('en-US')}`;

async function loadBikes() {
  if (API) {
    try {
      // Generous timeout: the API may be waking up from sleep.
      const res = await fetch(`${API}/api/bikes`, { signal: AbortSignal.timeout(30000) });
      const data = await res.json();
      if (Array.isArray(data) && data.length) {
        console.log(`prerender: ${data.length} models from ${API}`);
        return data;
      }
    } catch (err) {
      console.warn(`prerender: could not load models from ${API} (${err.message}); using the fallback list`);
    }
  }
  const fallback = JSON.parse(await fs.readFile(path.join(here, 'models-fallback.json'), 'utf8'));
  console.log(`prerender: ${fallback.length} models from models-fallback.json`);
  return fallback;
}

// Swap the head tags and the #root placeholder in the built index.html.
function render(template, { title, description, urlPath, image, ld, body }) {
  const url = `${SITE}${urlPath}`;
  const img = seo.absUrl(SITE, image);
  const set = (html, re, value) => {
    if (!re.test(html)) throw new Error(`prerender: index.html is missing ${re}`);
    return html.replace(re, value);
  };
  let html = template;
  html = set(html, /<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  html = set(html, /<meta name="description" content="[^"]*" \/>/, `<meta name="description" content="${esc(description)}" />`);
  html = set(html, /<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${esc(url)}" />`);
  html = set(html, /<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${esc(url)}" />`);
  html = set(html, /<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${esc(title)}" />`);
  html = set(html, /<meta property="og:description" content="[^"]*" \/>/, `<meta property="og:description" content="${esc(description)}" />`);
  html = set(html, /<meta property="og:image" content="[^"]*" \/>/, `<meta property="og:image" content="${esc(img)}" />`);
  html = set(html, /<meta name="twitter:title" content="[^"]*" \/>/, `<meta name="twitter:title" content="${esc(title)}" />`);
  html = set(html, /<meta name="twitter:description" content="[^"]*" \/>/, `<meta name="twitter:description" content="${esc(description)}" />`);
  html = set(html, /<meta name="twitter:image" content="[^"]*" \/>/, `<meta name="twitter:image" content="${esc(img)}" />`);
  if (image) html = html.replace(/\s*<meta property="og:image:(width|height|alt)" content="[^"]*" \/>/g, '');
  html = html.replace(/https:\/\/voltsharkofficial\.com(?=[/"#])/g, SITE);
  html = set(html, /<\/head>/, `    ${jsonLd(ld, 'ld-page')}\n  </head>`);
  html = set(html, /<!--seo-->[\s\S]*?<!--\/seo-->/, `<!--seo--><main class="seo-fallback">${body}</main><!--/seo-->`);
  return html;
}

function bikeBody(bike, bikes) {
  const facts = [
    ['Top speed', `${bike.topSpeed} km/h`],
    ['Range per charge', `about ${bike.mileage} km`],
    ['Charging time', `${bike.chargeTime} hours`],
    bike.battery && ['Battery', bike.battery],
    bike.motor && ['Motor', bike.motor],
    ['Price', bike.price > 0 ? rupees(bike.price) : 'Price on request'],
    bike.colors?.length && ['Colours', bike.colors.map((c) => c.name).join(', ')],
  ].filter(Boolean);
  const others = bikes.filter((b) => b.slug !== bike.slug);
  return `
      <p><a href="/">Voltshark</a> › ${esc(bike.name)}</p>
      <h1>Voltshark ${esc(bike.name)}</h1>
      <p>${esc(bike.description || bike.tagline)}</p>
      <ul>${facts.map(([k, v]) => `<li><strong>${esc(k)}:</strong> ${esc(v)}</li>`).join('')}</ul>
      ${others.length ? `<p>Other Voltshark models: ${others.map((b) => `<a href="/bikes/${esc(b.slug)}">Voltshark ${esc(b.name)}</a>`).join(', ')}.</p>` : ''}
    `;
}

function homeBody(bikes) {
  return `
      <h1>Voltshark electric motorcycles</h1>
      <p>Voltshark (also written Volt Shark) makes electric motorcycles for Pakistan. This is the official Voltshark website, voltsharkofficial.com.</p>
      <ul>${bikes
        .map((b) => `<li><a href="/bikes/${esc(b.slug)}">Voltshark ${esc(b.name)}</a>: ${esc(b.tagline)} Top speed ${b.topSpeed} km/h, about ${b.mileage} km per charge.</li>`)
        .join('')}</ul>
      <p>Compare every model, check prices in Pakistani rupees and order online.</p>
    `;
}

const template = await fs.readFile(path.join(DIST, 'index.html'), 'utf8');
const bikes = await loadBikes();
const today = new Date().toISOString().slice(0, 10);

await fs.writeFile(
  path.join(DIST, 'index.html'),
  render(template, { title: seo.HOME_TITLE, description: seo.homeDescription(bikes), urlPath: '/', ld: seo.homeJsonLd(SITE, bikes), body: homeBody(bikes) })
);

await fs.mkdir(path.join(DIST, 'bikes'), { recursive: true });
for (const bike of bikes) {
  const html = render(template, {
    title: seo.bikeTitle(bike),
    description: seo.bikeDescription(bike),
    urlPath: `/bikes/${bike.slug}`,
    image: bike.images?.[0]?.url,
    ld: seo.bikeJsonLd(SITE, bike),
    body: bikeBody(bike, bikes),
  });
  await fs.writeFile(path.join(DIST, 'bikes', `${bike.slug}.html`), html);
}

const urls = [
  { loc: `${SITE}/`, lastmod: today, priority: '1.0' },
  ...bikes.map((b) => ({ loc: `${SITE}/bikes/${b.slug}`, lastmod: (b.updatedAt || '').slice(0, 10) || today, priority: '0.8' })),
];
await fs.writeFile(
  path.join(DIST, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${esc(u.loc)}</loc><lastmod>${u.lastmod}</lastmod><priority>${u.priority}</priority></url>`)
    .join('\n')}\n</urlset>\n`
);
await fs.writeFile(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${SITE}/sitemap.xml\n`);

console.log(`prerender: wrote index.html, ${bikes.length} model pages, sitemap.xml and robots.txt for ${SITE}`);
