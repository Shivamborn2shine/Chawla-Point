import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET, POST } from '../api/review';
import { clean, problemsWith } from '../server/check';
import { parseRequest, toFacts } from '../server/facts';
import { userPrompt } from '../server/prompt';
import { business, googleUrl, validGoogleUrl } from '../src/config/business';
import { JOURNEYS, emptyAnswers, enoughDetail, type Answers } from '../src/features/review/journey';
import { compose } from '../src/features/review/compose';
import { S, PRIVACY } from '../src/i18n/strings';
import { modules } from '../src/config/modules';

const repair: Answers = { ...emptyAnswers('repair'), options: ['screen'], overall: 'mixed', outcome: 'yes', aspects: { work: 'good', time: 'bad' }, note: 'Took 2 days but the screen is fine' };
const ask = (body: unknown, headers: Record<string, string> = {}) =>
  POST(new Request('http://shop.test/api/review', { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) }));
const model = (...drafts: object[]) => {
  const f = vi.fn();
  for (const d of drafts) f.mockResolvedValueOnce(Response.json({ choices: [{ message: { content: JSON.stringify(d) } }] }));
  vi.stubGlobal('fetch', f);
  return f;
};
const good = { status: 'ok', review: 'Got my screen fixed here. The repair work is good and the screen is fine now, but it took 2 days, which could be quicker.', criticism_included: ['time'] };
let ip = 0;
const from = () => ({ 'x-forwarded-for': `10.0.0.${++ip}` });

beforeEach(() => { vi.stubEnv('GROQ_API_KEY', 'test-key'); vi.spyOn(console, 'error').mockImplementation(() => {}); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('journeys', () => {
  it('has six, with unique ids and every language filled in', () => {
    expect(JOURNEYS).toHaveLength(6);
    const texts: Record<string, string>[] = [...Object.values(S), ...PRIVACY, ...modules.flatMap((m) => [m.name, m.about])];
    for (const j of JOURNEYS) {
      for (const list of [j.options, j.outcome.options, j.aspects]) {
        expect(new Set(list.map((x) => x.id)).size).toBe(list.length);
        texts.push(...list.map((x) => x.label));
      }
      texts.push(j.label, j.ask, j.detail, j.outcome.ask, j.prompt);
    }
    for (const x of texts) for (const k of ['en', 'hi', 'hl']) expect(x[k]?.length).toBeGreaterThan(0);
    for (const x of texts) expect(x.hl).not.toMatch(/[\u0900-\u097F]/);
  });
  it('asks for more only when there is nothing to write about', () => {
    expect(enoughDetail(emptyAnswers('visit'))).toBe(false);
    expect(enoughDetail({ ...emptyAnswers('visit'), overall: 'good' })).toBe(false);
    expect(enoughDetail({ ...emptyAnswers('visit'), options: ['other'] })).toBe(false);
    expect(enoughDetail({ ...emptyAnswers('visit'), options: ['browse'] })).toBe(true);
    expect(enoughDetail({ ...emptyAnswers('repair'), detail: 'Redmi' })).toBe(true);
    expect(enoughDetail({ ...emptyAnswers('visit'), overall: 'good', note: 'ok' })).toBe(true);
    expect(enoughDetail({ ...emptyAnswers('visit'), note: '... !!! ???' })).toBe(false);
    expect(enoughDetail({ ...emptyAnswers('visit'), note: 'स्टाफ़ ने अच्छे से बताया' })).toBe(true);
    expect(enoughDetail({ ...emptyAnswers('visit'), overall: 'bad', aspects: { staff: 'bad' } })).toBe(true);
  });
});

describe('facts', () => {
  it('drops unknown ids and contact details', () => {
    const r = parseRequest({ answers: { journey: 'repair', options: ['screen', 'hack'], aspects: { work: 'good', designs: 'good', time: 'amazing' }, note: 'call me 98765 43210 or a@b.com please' }, lang: 'xx', length: 'epic' })!;
    expect(r.answers.options).toEqual(['screen']);
    expect(r.answers.aspects).toEqual({ work: 'good' });
    expect(r.answers.note).toBe('call me or please');
    expect([r.lang, r.length]).toEqual(['en', 'medium']);
    expect(parseRequest({ answers: { journey: '__proto__' } })).toBeNull();
  });
  it('marks every negative answer as criticism', () => {
    expect(toFacts({ ...repair, overall: 'bad', outcome: 'no' }).criticism.map((c) => c.id)).toEqual(['overall', 'outcome', 'time']);
    expect(toFacts({ ...repair, outcome: 'early', aspects: {} }).criticism).toEqual([]);
  });
  it('sends the chosen facts, language and last draft to the model', () => {
    const p = userPrompt({ answers: repair, lang: 'hl', length: 'short', previous: 'Old one' }, []);
    for (const x of ['Hinglish', 'the screen', 'quality of the repair work', 'time taken could be better', 'Took 2 days', 'Old one']) expect(p).toContain(x);
  });
});

describe('built-in writer', () => {
  const langs = ['en', 'hi', 'hl'] as const;
  const opinion = /good|well|not |mixed|अच्छ|मिला|achh|recommend|best|great|quick|cheap|friendly/i;
  it('fills every visit type, language, length and wording, with no leftover blanks and no opinion the customer did not give', () => {
    for (const j of JOURNEYS) for (const lang of langs) for (const length of ['short', 'medium', 'long'] as const) for (let turn = 0; turn < 12; turn++) {
      for (const options of [j.options.map((x) => x.id), ['other'], ...j.options.map((x) => [x.id])]) {
        const d = compose({ ...emptyAnswers(j.id), options, detail: 'Zed 9' }, lang, length, turn);
        expect(d).not.toMatch(/[{}]|undefined|\s{2}|\(\)|[.।]{2}/);
        expect(d).not.toMatch(opinion);
        expect(d).toContain('(Zed 9)');
        expect(d).toContain('Doon Mobile Point');
        if (lang === 'hl') expect(d).not.toMatch(/[\u0900-\u097F]/);
      }
    }
  });
  it('rewords on each press and changes with length', () => {
    const a = { ...emptyAnswers('repair'), options: ['battery'] };
    for (const lang of langs) expect(new Set([0, 1, 2, 3].map((n) => compose(a, lang, 'medium', n))).size).toBe(4);
    expect(compose(a, 'en', 'long', 0).length).toBeGreaterThan(compose(a, 'en', 'short', 0).length);
  });
  it('keeps the customer’s words, and never drops a bad or mixed experience', () => {
    for (const length of ['short', 'medium', 'long'] as const) for (let n = 0; n < 6; n++) {
      const d = compose({ ...emptyAnswers('repair'), options: ['screen'], overall: 'bad', note: 'took 5 days' }, 'en', length, n);
      expect(d).toContain('Took 5 days.');
      expect(d).toMatch(/not good|not a good|not go well/);
    }
  });
});

describe('checks on a draft', () => {
  const r = { answers: repair, lang: 'en' as const, length: 'medium' as const, previous: '' };
  it('accepts a faithful one', () => expect(problemsWith(good.review, ['time'], r)).toEqual([]));
  it('rejects dropped criticism', () => expect(problemsWith('The repair work was good and it works.', [], r).join()).toContain('leaves out criticism'));
  it('rejects invented numbers, in either script', () => {
    expect(problemsWith('Paid 500 for it and it works.', ['time'], r).join()).toContain('500');
    expect(problemsWith('इसमें ५०० रुपये लगे और फ़ोन ठीक है', ['time'], { ...r, lang: 'hi' }).join()).toContain('500');
  });
  it('rejects selling language unless the customer said it', () => {
    expect(problemsWith('Best shop, highly recommend it.', ['time'], r).join()).toContain('advertising');
    expect(problemsWith('I highly recommend this place.', ['time'], { ...r, answers: { ...repair, note: 'would highly recommend' } })).toEqual([]);
  });
  it('rejects the wrong script', () => {
    expect(problemsWith(good.review, ['time'], { ...r, lang: 'hi' }).join()).toContain('Devanagari');
    expect(problemsWith('स्क्रीन ठीक हो गई है अब', ['time'], { ...r, lang: 'hl' }).join()).toContain('Roman');
  });
  it('strips links, emoji and hashtags', () => expect(clean('"Good work 😍 #DoonMobile https://x.y ★★★ thanks ."')).toBe('Good work DoonMobile thanks.'));
});

describe('POST /api/review', () => {
  it('returns a checked draft and never the key', async () => {
    const f = model(good);
    const res = await ask({ answers: repair, lang: 'en', length: 'medium' }, from());
    const body = await res.text();
    expect(JSON.parse(body)).toEqual({ status: 'ok', review: good.review });
    expect(body).not.toContain('test-key');
    expect(f.mock.calls[0][1].headers.Authorization).toBe('Bearer test-key');
  });
  it('sends a bad draft back once, saying why', async () => {
    const f = model({ ...good, criticism_included: [] }, good);
    expect((await (await ask({ answers: repair }, from())).json()).status).toBe('ok');
    expect(JSON.parse(f.mock.calls[1][1].body).messages[1].content).toContain('leaves out criticism');
  });
  it('gives no draft rather than a wrong one', async () => {
    model({ ...good, criticism_included: [] }, { ...good, review: 'Highly recommend, best shop in town, 5 star.' });
    const res = await ask({ answers: repair }, from());
    expect([res.status, await res.json()]).toEqual([502, { error: 'no_good_draft' }]);
  });
  it('asks for detail without calling the model', async () => {
    const f = model();
    expect(await (await ask({ answers: emptyAnswers('visit') }, from())).json()).toEqual({ status: 'needs_detail' });
    expect(f).not.toHaveBeenCalled();
  });
  it('passes on the model asking for detail', async () => {
    model({ status: 'needs_detail', review: '', criticism_included: [] });
    expect(await (await ask({ answers: { ...emptyAnswers('visit'), note: 'asdf qwer zxcv hjkl' } }, from())).json()).toEqual({ status: 'needs_detail' });
  });
  it('handles a missing key, provider errors, junk and other sites', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ error: { code: 'x' } }, { status: 500 })));
    expect((await ask({ answers: repair }, from())).status).toBe(502);
    expect((await ask('not json')).status).toBe(400);
    expect((await ask('x'.repeat(9000))).status).toBe(413);
    expect((await ask({ answers: repair }, { origin: 'https://evil.test', host: 'shop.test' })).status).toBe(403);
    vi.stubEnv('GROQ_API_KEY', '');
    expect((await ask({ answers: repair }, from())).status).toBe(503);
    expect(await GET().json()).toEqual({ ready: false });
  });
  it('slows down a flood from one address', async () => {
    vi.stubGlobal('fetch', vi.fn().mockImplementation(async () => Response.json({ choices: [{ message: { content: JSON.stringify(good) } }] })));
    const h = from();
    const codes = [];
    for (let i = 0; i < 16; i++) codes.push((await ask({ answers: repair }, h)).status);
    expect(codes.filter((c) => c === 200)).toHaveLength(15);
    expect(codes.at(-1)).toBe(429);
  });
});

it('accepts only real Google links', () => {
  expect(googleUrl).toContain('writereview?placeid=');
  expect(new URL(business.mapsUrl).searchParams.get('query_place_id')).toBe(new URL(googleUrl).searchParams.get('placeid'));
  expect(validGoogleUrl('https://g.page/r/abc/review')).toBe('https://g.page/r/abc/review');
  for (const bad of ['', 'http://g.page/r/x', 'https://g.page.evil.com/r', 'https://evil.com/?google.com', 'javascript:alert(1)']) expect(validGoogleUrl(bad)).toBe('');
});
