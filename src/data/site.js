// Site-wide content. Everything per model (specs, prices, photos) comes from the API and is edited in /admin.

export const BRAND = 'Voltshark';

// Defaults for the savings calculator. Riders can edit the prices on the page.
export const SAVINGS_DEFAULTS = {
  currency: 'Rs',
  petrolPricePerLitre: 270,
  electricityPricePerUnit: 50,
  petrolBikeKmPerLitre: 50,
  evKwhPerKm: 0.025,
  co2KgPerLitre: 2.31,
};

export const CONTACT = {
  email: 'hello@voltshark.example',
  phone: '+00 000 0000000',
  socials: [
    { label: 'Instagram', href: '#' },
    { label: 'YouTube', href: '#' },
    { label: 'WhatsApp', href: '#' },
  ],
};
