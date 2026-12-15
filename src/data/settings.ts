export interface Choice { value: string; label: string }

/** Solo datos confirmados. Los valores vacíos no generan enlaces ficticios. */
export const settings = {
  phone: '',
  email: '',
  hours: '',
  whatsapp: `https://wa.me/593998199022?text=${encodeURIComponent('Hola, me gustaría cotizar un servicio de limpieza con HYSSOP.')}`,
  coverage: '',
  location: '',
  privacyUrl: '',
  legalUrl: '',
  heroImage: '',
  heroImageAlt: '',
  logo: '',
  logoAlt: 'HYSSOP',
  quoteEndpoint: import.meta.env.PUBLIC_QUOTE_ENDPOINT?.trim() ?? '',
  frequencyOptions: [] as Choice[],
  sizeOptions: [] as Choice[],
};
