import type { Lang } from '../../i18n/lang';
import { emptyAnswers, journeyById, type Answers, type Length } from './journey';

/** Two questions, then the draft. */
export const STEPS = ['pick', 'what', 'draft'] as const;
export type Step = (typeof STEPS)[number];
export type Saved = { step: Step; answers: Answers; lang: Lang; length: Length; text: string; assisted: boolean };
const KEY = 'dmp-review';

function read(): Saved | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Saved | null;
    if (!s?.answers || !STEPS.includes(s.step)) return null;
    return journeyById(s.answers.journey) || s.step === 'pick' ? { ...s, answers: { ...emptyAnswers(), ...s.answers } } : null;
  } catch { return null; }
}
export function save(s: Saved) { try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage blocked */ } }

/** The step an unfinished review stopped at, if one was really started. */
export const savedStep = () => { const s = read(); return s && s.step !== 'pick' ? s.step : null; };

/** Carries on with an unfinished review, unless the link asks for a different one: ?for=repair. */
export function restore(lang: Lang): Saved {
  const visit = journeyById(new URLSearchParams(location.search).get('for'))?.id;
  const s = read();
  if (s && (!visit || visit === s.answers.journey)) return s;
  return { step: visit ? 'what' : 'pick', answers: emptyAnswers(visit), lang, length: 'medium', text: '', assisted: false };
}
