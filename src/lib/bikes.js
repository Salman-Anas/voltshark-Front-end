import { assetUrl } from './api.js';

export const formatPrice = (n) => (n > 0 ? `Rs ${Math.round(n).toLocaleString('en-US')}` : 'Price on request');
export const formatNumber = (n, decimals = 0) => Number(n).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
export const decimalsOf = (n) => (Number.isInteger(Number(n)) ? 0 : 1);

export function formatHours(h) {
  const total = Math.round(h * 60);
  const hh = Math.floor(total / 60);
  const mm = total % 60;
  if (!hh) return `${mm} min`;
  return mm ? `${hh} h ${mm} min` : `${hh} h`;
}

export const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';

// "1.5 kWh" or "72V 30Ah" -> kWh. Used for the savings estimate.
export function batteryKwh(battery = '') {
  const kwh = battery.match(/(\d+(?:\.\d+)?)\s*kwh/i);
  if (kwh) return Number(kwh[1]);
  const v = battery.match(/(\d+(?:\.\d+)?)\s*v\b/i);
  const ah = battery.match(/(\d+(?:\.\d+)?)\s*ah\b/i);
  return v && ah ? (Number(v[1]) * Number(ah[1])) / 1000 : null;
}

export const fullName = (bike) => `Voltshark ${bike.name}`;
// CSS variables for a colour swatch: main colour plus an optional stripe colour.
export const swatchStyle = (c) => ({ '--c': c.hex, '--c2': c.accent || c.hex });
export const images = (bike) => (bike.images ?? []).map((i) => ({ ...i, url: assetUrl(i.url) }));
export const coverImage = (bike) => images(bike)[0] ?? null;
export const imageOfKind = (bike, kind) => images(bike).find((i) => i.kind === kind) ?? null;

// The headline availability for cards and badges.
export function availabilityBadge(bike) {
  if (bike.inStock?.qty > 0) return { tone: 'go', label: `${bike.inStock.qty} in stock` };
  if (bike.production?.qty > 0) return { tone: 'wait', label: 'In production' };
  if (bike.advanceBooking?.enabled) return { tone: 'wait', label: 'Advance booking open' };
  return { tone: 'off', label: 'Coming soon' };
}

export const OPTION_LABELS = {
  'in-stock': 'In stock',
  production: 'Pre-order from production',
  'advance-booking': 'Advance booking',
};
