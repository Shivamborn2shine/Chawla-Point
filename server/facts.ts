import type { Lang } from '../src/i18n/lang.js';
import { isLang } from '../src/i18n/lang.js';
import { LENGTHS, MAX, OVERALL, journeyById, type Answers, type Length } from '../src/features/review/journey.js';

export type ReviewRequest = { answers: Answers; lang: Lang; length: Length; previous: string };

/** Phone numbers and email addresses never reach the AI provider. */
export const redact = (s: string) =>
  s.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '').replace(/\+?\d[\d\s-]{8,}\d/g, '').replace(/\s+/g, ' ').trim();

const text = (v: unknown, max: number) => (typeof v === 'string' ? redact(v.slice(0, max)) : '');
const known = (list: { id: string }[], v: unknown) => (typeof v === 'string' && list.some((x) => x.id === v) ? v : null);

/** Everything from the browser is untrusted: unknown ids are dropped, text is trimmed. Returns null if unusable. */
export function parseRequest(body: unknown): ReviewRequest | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  const a = (b.answers && typeof b.answers === 'object' ? b.answers : {}) as Record<string, unknown>;
  const j = journeyById(a.journey);
  if (!j) return null;
  const aspects: Answers['aspects'] = {};
  if (a.aspects && typeof a.aspects === 'object') {
    for (const x of j.aspects) {
      const v = (a.aspects as Record<string, unknown>)[x.id];
      if (v === 'good' || v === 'bad') aspects[x.id] = v;
    }
  }
  return {
    answers: {
      journey: j.id,
      options: j.options.map((x) => x.id).filter((id) => Array.isArray(a.options) && a.options.includes(id)),
      detail: text(a.detail, MAX.detail),
      overall: known(OVERALL, a.overall),
      outcome: known(j.outcome.options, a.outcome),
      aspects,
      note: text(a.note, MAX.note),
    },
    lang: isLang(b.lang) ? b.lang : 'en',
    length: LENGTHS.includes(b.length as Length) ? (b.length as Length) : 'medium',
    previous: text(b.previous, 1200),
  };
}

/** The only things the writer may say. Negative points carry ids so we can check that none was dropped. */
export function toFacts(a: Answers) {
  const j = journeyById(a.journey)!;
  const pick = (want: 'good' | 'bad') => j.aspects.filter((x) => a.aspects[x.id] === want);
  const outcome = j.outcome.options.find((x) => x.id === a.outcome);
  const criticism = pick('bad').map((x) => ({ id: x.id, point: `${x.fact} could be better` }));
  if (outcome && ['no', 'partly'].includes(outcome.id)) criticism.unshift({ id: 'outcome', point: outcome.fact });
  if (a.overall === 'bad') criticism.unshift({ id: 'overall', point: 'the visit overall was not good' });
  return {
    visit: j.fact,
    about: j.options.filter((x) => a.options.includes(x.id) && x.id !== 'other').map((x) => x.fact),
    product_or_model: a.detail || null,
    overall: OVERALL.find((x) => x.id === a.overall)?.fact ?? null,
    outcome: outcome?.fact ?? null,
    liked: pick('good').map((x) => x.fact),
    criticism,
    own_words: a.note || null,
  };
}
export type Facts = ReturnType<typeof toFacts>;
