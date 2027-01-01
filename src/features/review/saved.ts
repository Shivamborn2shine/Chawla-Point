import type { Lang } from '../../i18n/lang';
import { OVERALL, emptyAnswers, journeyById, type Answers, type Length } from './journey';

/** One question on each screen. Most are answered with a single tap. */
export const STEPS = ['mood', 'pick', 'what', 'outcome', 'points', 'words', 'draft'] as const;
export type Step = (typeof STEPS)[number];
export type Saved = { step: Step; answers: Answers; lang: Lang; length: Length; text: string; assisted: boolean };
const KEY = 'dmp-review';

function read(): Saved | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Saved | null;
    if (!s?.answers || !STEPS.includes(s.step)) return null;
    return journeyById(s.answers.journey) || s.step === 'mood' || s.step === 'pick' ? { ...s, answers: { ...emptyAnswers(), ...s.answers } } : null;
  } catch { return null; }
}
export function save(s: Saved) { try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage blocked */ } }

/** The step an unfinished review stopped at, if one was really started. */
export const savedStep = () => { const s = read(); return s && s.step !== 'mood' ? s.step : null; };

/** Carries on with an unfinished review, unless the link asks for a different one: ?for=repair or ?mood=good. */
export function restore(lang: Lang): Saved {
  const q = new URLSearchParams(location.search);
  const visit = journeyById(q.get('for'))?.id;
  const mood = OVERALL.find((x) => x.id === q.get('mood'))?.id;
  const s = read();
  if (s && (!visit || visit === s.answers.journey) && (!mood || mood === s.answers.overall)) return s;
  return { step: mood ? 'pick' : 'mood', answers: { ...emptyAnswers(visit ?? null), overall: mood ?? null }, lang, length: 'medium', text: '', assisted: false };
}
