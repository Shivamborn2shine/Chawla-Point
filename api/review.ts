/**
 * POST /api/review  turns one customer's answers into a draft. Nothing is stored.
 * GET  /api/review  says whether the assistant is set up: { "ready": true }.
 */
import { enoughDetail } from '../src/features/review/journey.js';
import { parseRequest } from '../server/facts.js';
import { SYSTEM, userPrompt } from '../server/prompt.js';
import { clean, problemsWith } from '../server/check.js';
import { aiConfig, askModel } from '../server/provider.js';

const DEADLINE = 20_000;
const LIMIT = { count: 15, window: 10 * 60_000 };

const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const fail = (status: number, error: string) => reply(status, { error });

/** Per-instance limit. It slows casual abuse; the hard limit is the spend cap on the AI account. */
const seen = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  if (seen.size > 5000) seen.clear();
  const recent = (seen.get(ip) ?? []).filter((t) => now - t < LIMIT.window);
  if (recent.length >= LIMIT.count) return true;
  seen.set(ip, [...recent, now]);
  return false;
}

export function GET() {
  return reply(200, { ready: Boolean(aiConfig().key) });
}

export async function POST(req: Request) {
  const origin = req.headers.get('origin');
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  if (origin && host && URL.canParse(origin) && new URL(origin).host !== host) return fail(403, 'forbidden');

  const raw = await req.text();
  if (raw.length > 8000) return fail(413, 'too_large');
  let body: unknown;
  try { body = JSON.parse(raw); } catch { return fail(400, 'bad_request'); }
  const r = parseRequest(body);
  if (!r) return fail(400, 'bad_request');
  if (!enoughDetail(r.answers)) return reply(200, { status: 'needs_detail' });
  if (!aiConfig().key) return fail(503, 'not_configured');
  if (limited((req.headers.get('x-forwarded-for') ?? 'local').split(',')[0].trim())) return fail(429, 'busy');

  const signal = AbortSignal.timeout(DEADLINE);
  let problems: string[] = [];
  try {
    // A draft that breaks a rule is sent back once. If it breaks one again, the customer gets no draft rather than a wrong one.
    for (let attempt = 0; attempt < 2; attempt++) {
      const d = await askModel(SYSTEM, userPrompt(r, problems), signal);
      if (d.status === 'needs_detail') return reply(200, { status: 'needs_detail' });
      const review = clean(d.review);
      problems = problemsWith(review, d.criticism_included, r);
      if (!problems.length) return reply(200, { status: 'ok', review });
    }
    console.error('review: draft rejected twice');
    return fail(502, 'no_good_draft');
  } catch {
    return signal.aborted ? fail(504, 'timeout') : fail(502, 'provider');
  }
}
