/**
 * Everything about the shop lives here.
 * An empty string means "not confirmed yet": the site hides that detail instead of guessing.
 */
const env = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};

export const business = {
  name: 'Doon Mobile Point',

  /**
   * The official Google review link, built from the Place ID of the shop's listing.
   * VITE_GOOGLE_REVIEW_URL overrides it. Set that to an empty string to show the "not added yet" state.
   */
  googleReviewUrl: env.VITE_GOOGLE_REVIEW_URL ?? 'https://search.google.com/local/writereview?placeid=ChIJ8110zWApCTkRDhat5JCUAK4',

  phone: '', // e.g. '+91 98xxx xxxxx'
  whatsapp: '', // digits with country code, e.g. '9198xxxxxxxx'
  address: 'Chawla Chowk, Cement Rd, near DBS PG College, Karanpur, Dehradun, Uttarakhand 248001',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Doon%20Mobile%20Point&query_place_id=ChIJ8110zWApCTkRDhat5JCUAK4',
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
