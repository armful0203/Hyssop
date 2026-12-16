export interface Choice { value: string; label: string }

/** Solo datos confirmados. Los valores vacíos no generan enlaces ficticios. */
export const settings = {
  phone: '',
  email: '',
  hours: '',
  whatsapp: `https://wa.me/593998199022?text=${encodeURIComponent('Hola, me gustaría cotizar un servicio de limpieza con HYSSOP.')}`,
  coverage: '',
  location: '',
  privacyUrl: import.meta.env?.PUBLIC_PRIVACY_URL?.trim() ?? '',
  legalUrl: '',
  heroImage: '',
  heroImageAlt: '',
  logo: '',
  logoAlt: 'HYSSOP',
  turnstileSiteKey: import.meta.env?.PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? '',
  frequencyOptions: [
    { value: 'Una sola vez', label: 'Una sola vez' },
    { value: 'Semanal', label: 'Semanal' },
    { value: 'Quincenal', label: 'Quincenal' },
    { value: 'Mensual', label: 'Mensual' },
    { value: 'Por definir', label: 'Por definir' },
  ] satisfies Choice[],
  sizeOptions: [
    { value: 'Hasta 100 m²', label: 'Hasta 100 m²' },
    { value: 'Más de 100 y hasta 300 m²', label: 'Más de 100 y hasta 300 m²' },
    { value: 'Más de 300 m²', label: 'Más de 300 m²' },
    { value: 'Por definir', label: 'Por definir' },
  ] satisfies Choice[],
};
