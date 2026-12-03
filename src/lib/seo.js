import { coverImage } from './bikes.js';
import * as core from './seo-core.js';

// Official address. Override with VITE_SITE_URL for a staging domain.
export const SITE_URL = (import.meta.env.VITE_SITE_URL || core.DEFAULT_SITE_URL).replace(/\/+$/, '');

export const HOME_TITLE = core.HOME_TITLE;
export const homeDescription = core.homeDescription;
export const bikeTitle = core.bikeTitle;
export const bikeDescription = core.bikeDescription;
export const bikeJsonLd = (bike) => core.bikeJsonLd(SITE_URL, bike);
export const homeJsonLd = (bikes) => core.homeJsonLd(SITE_URL, bikes);
export const coverFor = (bike) => coverImage(bike)?.url;

function setTag(selector, attr, value, create) {
  let el = document.head.querySelector(selector);
  if (!el && create) {
    el = create();
    document.head.append(el);
  }
  el?.setAttribute(attr, value);
}
const meta = (key, value, isProperty) =>
  setTag(`meta[${isProperty ? 'property' : 'name'}="${key}"]`, 'content', value, () => {
    const m = document.createElement('meta');
    m.setAttribute(isProperty ? 'property' : 'name', key);
    return m;
  });

function setJsonLd(data) {
  let el = document.getElementById('ld-page');
  if (!data) return el?.remove();
  if (!el) {
    el = document.createElement('script');
    el.type = 'application/ld+json';
    el.id = 'ld-page';
    document.head.append(el);
  }
  el.textContent = JSON.stringify(data);
}

// Keeps title, description, canonical URL and share tags in step with the page being viewed.
export function setPageMeta({ title, description, path = '/', image, jsonLd, noindex = false }) {
  const url = `${SITE_URL}${path}`;
  const img = core.absUrl(SITE_URL, image);
  document.title = title;
  meta('description', description);
  meta('robots', noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');
  setTag('link[rel="canonical"]', 'href', url, () => Object.assign(document.createElement('link'), { rel: 'canonical' }));
  meta('og:url', url, true);
  meta('og:title', title, true);
  meta('og:description', description, true);
  meta('og:image', img, true);
  meta('twitter:title', title);
  meta('twitter:description', description);
  meta('twitter:image', img);
  setJsonLd(jsonLd);
}
