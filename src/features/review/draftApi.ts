import type { Lang } from '../../i18n/lang';
import type { Answers, Length } from './journey';

const TIMEOUT = 12_000;
/** Set once the server says it has no AI key, so later drafts do not wait for an answer that cannot come. */
let off = false;

/** The AI's draft, or null when there is none to be had and the built-in writer should step in. */
export async function requestDraft(answers: Answers, lang: Lang, length: Length, previous: string, stop: AbortSignal): Promise<string | null> {
  // Hand-rolled instead of AbortSignal.any, which older phones do not have.
  const ctrl = new AbortController();
  const abort = () => ctrl.abort();
  const timer = setTimeout(abort, TIMEOUT);
  stop.addEventListener('abort', abort);
  try {
    if (off) { await new Promise((r) => setTimeout(r, 450)); return null; }
    const res = await fetch('/api/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers, lang, length, previous }),
      signal: ctrl.signal,
    });
    if (res.status === 503) off = true;
    const j = (await res.json()) as { status?: string; review?: string };
    return res.ok && j.status === 'ok' && j.review ? j.review : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    stop.removeEventListener('abort', abort);
  }
}
