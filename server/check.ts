import type { ReviewRequest } from './facts.js';
import { toFacts } from './facts.js';
import { WORD_LIMIT } from './prompt.js';

/** Selling words we refuse unless the customer typed them. */
const PROMO = ['highly recommend', 'must visit', 'must-visit', 'best shop', 'best store', 'best mobile', 'one-stop', 'one stop', 'top-notch', 'top notch', 'world-class', 'unbeatable', 'five star', '5 star', '10/10', 'hidden gem', 'look no further', 'सबसे अच्छी दुकान', 'सबसे बढ़िया दुकान', 'ज़रूर जाएँ', 'zaroor jao', 'zaroor visit', 'sabse best', 'sabse achhi shop'];
const DEVANAGARI = /[\u0900-\u097F]/g;

export const clean = (s: string) =>
  s.replace(/https?:\/\/\S+/g, '').replace(/[\p{Extended_Pictographic}\u2605\u2606\uFE0F]/gu, '').replace(/#(?=[\p{L}])/gu, '')
    .replace(/[ \t]+/g, ' ').replace(/ +([,.!?।])/g, '$1').trim().replace(/^["“](.*)["”]$/s, '$1').trim();

/** Mechanical checks on what the model wrote. An empty list means it can be shown. */
export function problemsWith(review: string, included: string[], r: ReviewRequest): string[] {
  const out: string[] = [];
  const facts = toFacts(r.answers);
  const source = `${r.answers.note} ${r.answers.detail}`.toLowerCase();
  const lower = review.toLowerCase();
  const count = review.split(/\s+/).filter(Boolean).length;

  if (count < 4) out.push('the review is empty or too short');
  if (count > WORD_LIMIT[r.length]) out.push(`it is ${count} words, over the limit`);

  const letters = (review.match(/\p{L}/gu) ?? []).length || 1;
  const deva = (review.match(DEVANAGARI) ?? []).length;
  if (r.lang === 'hi' && deva / letters < 0.5) out.push('it must be in Devanagari script');
  if (r.lang !== 'hi' && deva > 0) out.push('it must use only Roman letters');

  const digits = (s: string) => s.replace(/[०-९]/g, (d) => String('०१२३४५६७८९'.indexOf(d))).match(/\d+/g) ?? [];
  const allowed = new Set(digits(source));
  const invented = digits(review).filter((n) => !allowed.has(n));
  if (invented.length) out.push(`it states numbers the customer never gave (${invented.join(', ')})`);

  const promo = PROMO.filter((p) => lower.includes(p) && !source.includes(p));
  if (promo.length) out.push(`it uses advertising phrases the customer did not use (${promo.join(', ')})`);

  const missing = facts.criticism.filter((c) => !included.includes(c.id));
  if (missing.length) out.push(`it leaves out criticism: ${missing.map((c) => c.point).join(', ')}`);

  if (r.previous && review.trim() === r.previous.trim()) out.push('it repeats the previous draft');
  return out;
}
