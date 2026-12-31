import type { Lang } from '../../i18n/lang';
import type { Answers, Length } from './journey';

export type DraftResult =
  | { kind: 'ok'; review: string }
  | { kind: 'needs_detail' }
  | { kind: 'error'; why: 'setup' | 'busy' | 'draft' | 'net' };

const TIMEOUT = 24_000;

export async function requestDraft(answers: Answers, lang: Lang, length: Length, previous: string, stop: AbortSignal): Promise<DraftResult> {
  // Hand-rolled instead of AbortSignal.any, which older phones do not have.
  const ctrl = new AbortController();
  const abort = () => ctrl.abort();
  const timer = setTimeout(abort, TIMEOUT);
  stop.addEventListener('abort', abort);
  try {
    const res = await fetch('/api/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers, lang, length, previous }),
      signal: ctrl.signal,
    });
    const j = (await res.json().catch(() => ({}))) as { status?: string; review?: string; error?: string };
    if (j.status === 'needs_detail') return { kind: 'needs_detail' };
    if (res.ok && j.status === 'ok' && j.review) return { kind: 'ok', review: j.review };
    if (res.status === 503 || res.status === 404) return { kind: 'error', why: 'setup' };
    if (res.status === 429) return { kind: 'error', why: 'busy' };
    if (j.error === 'no_good_draft') return { kind: 'error', why: 'draft' };
    return { kind: 'error', why: 'net' };
  } catch {
    return { kind: 'error', why: 'net' };
  } finally {
    clearTimeout(timer);
    stop.removeEventListener('abort', abort);
  }
}
