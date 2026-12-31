/**
 * Everything about the shop lives here.
 * An empty string means "not confirmed yet": the site hides that detail instead of guessing.
 */
const env = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};

export const business = {
  name: 'Doon Mobile Point',

  /**
   * The official Google review link, from Google Business Profile > "Ask for reviews".
   * Usually https://g.page/r/.../review or https://search.google.com/local/writereview?placeid=...
   */
  googleReviewUrl: env.VITE_GOOGLE_REVIEW_URL || '',

  phone: '', // e.g. '+91 98xxx xxxxx'
  whatsapp: '', // digits with country code, e.g. '9198xxxxxxxx'
  address: '',
  mapsUrl: '',
  hours: '',
  instagram: '', // full URL

  /** Shop photos. Put files in public/shop/ and list them: { src: '/shop/counter.webp', alt: 'The repair counter' } */
  photos: [] as { src: string; alt: string }[],

  /** Small credit in the footer. Leave empty to remove it. */
  credit: 'OneScan360',
};

const GOOGLE_HOSTS = ['g.page', 'google.com', 'www.google.com', 'search.google.com', 'maps.google.com', 'maps.app.goo.gl', 'g.co'];

/** Only a real https Google address is ever used, so a typo cannot send customers elsewhere. */
export function validGoogleUrl(raw: string): string {
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'https:' && GOOGLE_HOSTS.includes(u.hostname) ? u.href : '';
  } catch {
    return '';
  }
}

export const googleUrl = validGoogleUrl(business.googleReviewUrl);
