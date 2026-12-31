export type Lang = 'en' | 'hi' | 'hl';
export type Text = Record<Lang, string>;
/** English, Hindi, Hinglish. */
export const l = (en: string, hi: string, hl: string): Text => ({ en, hi, hl });
export const LANGS: { id: Lang; label: string; short: string; html: string }[] = [
  { id: 'en', label: 'English', short: 'EN', html: 'en' },
  { id: 'hi', label: 'हिन्दी', short: 'हिन्दी', html: 'hi' },
  { id: 'hl', label: 'Hinglish', short: 'Hing', html: 'hi-Latn' },
];
export const isLang = (v: unknown): v is Lang => v === 'en' || v === 'hi' || v === 'hl';
