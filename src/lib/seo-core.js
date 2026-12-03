// Page titles, descriptions and structured data. No browser or Vite APIs here, so the
// build-time prerender (scripts/prerender.mjs) produces exactly what the live site shows.

export const DEFAULT_SITE_URL = 'https://voltsharkofficial.com';
export const HOME_TITLE = 'Voltshark (Volt Shark) | Electric Motorcycles in Pakistan | Official Site';

const rupees = (n) => `Rs ${Math.round(n).toLocaleString('en-US')}`;
const clip = (text, max = 158) => (text.length <= max ? text : `${text.slice(0, max - 1).replace(/\s+\S*$/, '')}…`);
export const absUrl = (site, url) => (!url ? `${site}/og-image.jpg` : /^https?:/.test(url) ? url : `${site}${url}`);

export const homeDescription = (bikes = []) =>
  clip(
    `Voltshark (Volt Shark) official site. Electric motorcycles for Pakistan${
      bikes.length ? `: ${bikes.map((b) => b.name).join(', ')}` : ''
    }. Compare specs, see PKR prices and order online.`
  );

export const bikeTitle = (bike) => `Voltshark ${bike.name} Electric Motorcycle | Price, Specs & Range | Voltshark`;

export function bikeDescription(bike) {
  const lead = (bike.tagline || 'Electric motorcycle').replace(/[.\s]+$/, '');
  const price = bike.price > 0 ? ` Price ${rupees(bike.price)}.` : '';
  // Price and key figures first, so they survive when a long tagline gets clipped.
  return clip(`Voltshark ${bike.name} electric motorcycle.${price} Top speed ${bike.topSpeed} km/h, about ${bike.mileage} km per charge. ${lead}.`);
}

function availability(bike) {
  if (bike.inStock?.qty > 0) return 'https://schema.org/InStock';
  if (bike.production?.qty > 0 || bike.advanceBooking?.enabled) return 'https://schema.org/PreOrder';
  return 'https://schema.org/OutOfStock';
}

export function bikeJsonLd(site, bike) {
  const url = `${site}/bikes/${bike.slug}`;
  const images = (bike.images ?? []).map((i) => absUrl(site, i.url));
  const product = {
    '@type': 'Product',
    '@id': `${url}#product`,
    name: `Voltshark ${bike.name}`,
    description: bike.description || bike.tagline || `Voltshark ${bike.name} electric motorcycle`,
    brand: { '@type': 'Brand', name: 'Voltshark' },
    manufacturer: { '@id': `${site}/#organization` },
    category: 'Electric motorcycle',
    url,
    ...(images.length ? { image: images } : {}),
    ...(bike.colors?.length ? { color: bike.colors.map((c) => c.name).join(', ') } : {}),
  };
  if (bike.price > 0) {
    product.offers = { '@type': 'Offer', url, priceCurrency: 'PKR', price: bike.price, availability: availability(bike), seller: { '@id': `${site}/#organization` } };
  }
  return {
    '@context': 'https://schema.org',
    '@graph': [
      product,
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Voltshark', item: `${site}/` },
          { '@type': 'ListItem', position: 2, name: bike.name, item: url },
        ],
      },
    ],
  };
}

export const homeJsonLd = (site, bikes) => ({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'Voltshark electric motorcycles',
  itemListElement: bikes.map((b, i) => ({ '@type': 'ListItem', position: i + 1, url: `${site}/bikes/${b.slug}`, name: `Voltshark ${b.name}` })),
});
