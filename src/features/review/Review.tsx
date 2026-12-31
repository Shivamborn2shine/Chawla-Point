import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { googleUrl } from '../../config/business';
import { LANGS, type Lang } from '../../i18n/lang';
import { useI18n } from '../../i18n/I18n';
import { S } from '../../i18n/strings';
import { Link, withTransition } from '../../router';
import { Arrow, LangSwitch, Segmented, Tick } from '../../components/bits';
import { tick } from '../../components/haptic';
import { PhoneStack } from '../../components/PhoneStack';
import { copyText } from './copy';
import { requestDraft } from './draftApi';
import { JOURNEYS, MAX, OVERALL, emptyAnswers, enoughDetail, journeyById, type Answers, type Length } from './journey';

const STEPS = ['pick', 'what', 'how', 'words', 'draft'] as const;
type Step = (typeof STEPS)[number];
type Problem = 'setup' | 'busy' | 'draft' | 'net';
type Saved = { step: Step; answers: Answers; lang: Lang; length: Length; text: string; assisted: boolean };

const KEY = 'dmp-review';
function restore(uiLang: Lang): Saved {
  const asked = journeyById(new URLSearchParams(location.search).get('for'));
  const fresh: Saved = { step: asked ? 'what' : 'pick', answers: emptyAnswers(asked?.id), lang: uiLang, length: 'medium', text: '', assisted: false };
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Saved | null;
    if (!s || !journeyById(s.answers?.journey) || (asked && asked.id !== s.answers.journey)) return fresh;
    return { ...fresh, ...s, answers: { ...emptyAnswers(), ...s.answers } };
  } catch { return fresh; }
}

export function Review() {
  const { t, lang: uiLang, setLang: setUiLang } = useI18n();
  const [first] = useState(() => restore(uiLang));
  const [step, setStep] = useState<Step>(first.step);
  const [a, setA] = useState(first.answers);
  const [lang, setLang] = useState(first.lang);
  const [length, setLength] = useState(first.length);
  const [text, setText] = useState(first.text);
  const [assisted, setAssisted] = useState(first.assisted);
  const [older, setOlder] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [needMore, setNeedMore] = useState(false);
  const job = useRef<AbortController | null>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const at = useRef<Step>(first.step);
  useEffect(() => { at.current = step; }, [step]);
  const j = journeyById(a.journey);

  useEffect(() => {
    try { sessionStorage.setItem(KEY, JSON.stringify({ step, answers: a, lang, length, text, assisted } satisfies Saved)); } catch { /* storage blocked */ }
  }, [step, a, lang, length, text, assisted]);

  /* The phone's own Back button walks back through the steps. */
  useEffect(() => {
    history.replaceState({ step: first.step }, '');
    const onPop = (e: PopStateEvent) => {
      const s = (e.state as { step?: Step } | null)?.step;
      const from = STEPS.indexOf(at.current);
      if (location.pathname !== '/review' || !s) return;
      stopJob();
      moved.current = true;
      withTransition(() => setStep(s), STEPS.indexOf(s) < from ? 'back' : 'on');
    };
    window.addEventListener('popstate', onPop);
    return () => { window.removeEventListener('popstate', onPop); job.current?.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!moved.current) return;
    scrollTo(0, 0);
    title.current?.focus({ preventScroll: true });
  }, [step]);

  const stopJob = () => { job.current?.abort(); job.current = null; setBusy(false); };
  const show = useCallback((s: Step) => {
    moved.current = true;
    history.pushState({ step: s }, '', '/review');
    withTransition(() => setStep(s), STEPS.indexOf(s) < STEPS.indexOf(at.current) ? 'back' : 'on');
  }, []);
  const back = () => { stopJob(); show(STEPS[Math.max(0, STEPS.indexOf(step) - 1)]); };
  const patch = (p: Partial<Answers>) => { setA((x) => ({ ...x, ...p })); setNeedMore(false); };

  async function write(opt: { lang?: Lang; length?: Length; fresh?: boolean } = {}) {
    if (!enoughDetail(a)) { setNeedMore(true); if (step !== 'words') show('words'); return; }
    const before = text;
    stopJob();
    const mine = new AbortController();
    job.current = mine;
    setProblem(null);
    setBusy(true);
    if (step !== 'draft') show('draft');
    const r = await requestDraft(a, opt.lang ?? lang, opt.length ?? length, opt.fresh ? '' : before, mine.signal);
    if (mine.signal.aborted) return;
    setBusy(false);
    if (r.kind === 'ok') {
      if (before.trim()) setOlder((o) => [...o, before]);
      setText(r.review);
      setAssisted(true);
    } else if (r.kind === 'needs_detail') {
      setNeedMore(true);
      show('words');
    } else {
      setProblem(r.why);
      if (!before.trim()) { setText(a.note); setAssisted(false); }
    }
  }

  const writeSelf = () => { stopJob(); setProblem(null); setAssisted(false); if (!text.trim()) setText(a.note); if (step !== 'draft') show('draft'); };
  const reset = () => { stopJob(); setA(emptyAnswers()); setText(''); setOlder([]); setProblem(null); setAssisted(false); setNeedMore(false); show('pick'); };

  const n = STEPS.indexOf(step);
  const heading: Record<Step, string> = {
    pick: t(S.pickTitle), what: j ? t(j.ask) : '', how: t(S.howTitle), words: t(S.wordsTitle),
    draft: busy ? t(S.writing) : t(assisted ? S.draftTitle : S.ownTitle),
  };

  return (
    <div className="review">
      <header className="mat side">
        <div className="bar">
          {n > 0
            ? <button type="button" className="round" onClick={back} aria-label={t(S.back)}><Arrow back /></button>
            : <Link className="mark" href="/" aria-label={`DMP, ${t(S.home)}`}>DMP</Link>}
          <LangSwitchFor onPick={(l) => { setUiLang(l); if (step !== 'draft') setLang(l); }} />
        </div>
        <div className="side-in">
          <div>
            <p className="count">{t(S.step).replace('{n}', String(n + 1))}</p>
            <h1 ref={title} tabIndex={-1} id="main">{heading[step]}</h1>
          </div>
          <PhoneStack spread={n === 4 ? 11 : 34} built={Math.min(4, n + 1)} lit={n === 4 && !busy} className={busy ? 'working' : n === 4 ? 'done' : ''} />
        </div>
      </header>

      <main className="sheet">
        {step === 'pick' && (
          <ul className="rows">
            {JOURNEYS.map((x) => (
              <li key={x.id}><button type="button" aria-pressed={a.journey === x.id}
                onClick={() => { if (a.journey !== x.id) { setA({ ...emptyAnswers(x.id), note: a.note }); setText(''); setOlder([]); } show('what'); }}>{t(x.label)}<Arrow /></button></li>
            ))}
          </ul>
        )}

        {step === 'what' && j && (
          <>
            <p className="soft">{t(S.chooseAny)}</p>
            <div className="chips">
              {j.options.map((x) => {
                const on = a.options.includes(x.id);
                return <button key={x.id} type="button" aria-pressed={on} onClick={() => { tick(); patch({ options: on ? a.options.filter((i) => i !== x.id) : [...a.options, x.id] }); }}>{on && <Tick />}{t(x.label)}</button>;
              })}
            </div>
            <label className="field" htmlFor="detail"><span>{t(j.detail)} <i>({t(S.optional)})</i></span>
              <input id="detail" value={a.detail} maxLength={MAX.detail} autoComplete="off" onChange={(e) => patch({ detail: e.target.value })} /></label>
            <Actions><button type="button" className={`btn big ${a.options.length || a.detail.trim() ? '' : 'ghost'}`} onClick={() => show('how')}>{t(a.options.length || a.detail.trim() ? S.next : S.skipStep)}<Arrow /></button></Actions>
          </>
        )}

        {step === 'how' && j && (
          <>
            <Group title={t(S.overall)}>
              <Segmented label={t(S.overall)} value={a.overall} options={OVERALL.map((x) => ({ id: x.id, label: t(x.label) }))} onChange={(v) => patch({ overall: a.overall === v ? null : v })} />
            </Group>
            <Group title={t(j.outcome.ask)}>
              <Segmented label={t(j.outcome.ask)} value={a.outcome} options={j.outcome.options.map((x) => ({ id: x.id, label: t(x.label) }))} onChange={(v) => patch({ outcome: a.outcome === v ? null : v })} />
            </Group>
            <Group title={t(S.aspects)}>
              <ul className="aspects">
                {j.aspects.map((x) => (
                  <li key={x.id}>
                    <span>{t(x.label)}</span>
                    <div role="group" aria-label={t(x.label)}>
                      {(['good', 'bad'] as const).map((v) => (
                        <button key={v} type="button" className={v} aria-pressed={a.aspects[x.id] === v} onClick={() => {
                          tick();
                          const next = { ...a.aspects };
                          if (next[x.id] === v) delete next[x.id]; else next[x.id] = v;
                          patch({ aspects: next });
                        }}>{t(v === 'good' ? S.good : S.better)}</button>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </Group>
            <Actions><button type="button" className={`btn big ${a.overall || a.outcome || Object.keys(a.aspects).length ? '' : 'ghost'}`} onClick={() => show('words')}>{t(a.overall || a.outcome || Object.keys(a.aspects).length ? S.next : S.skipStep)}<Arrow /></button></Actions>
          </>
        )}

        {step === 'words' && j && (
          <>
            {needMore && <div className="note warn" role="alert"><b>{t(S.needTitle)}</b><p>{t(S.needBody)}</p></div>}
            <label className="field" htmlFor="note"><span>{t(j.prompt)}</span>
              <textarea id="note" rows={4} value={a.note} maxLength={MAX.note} aria-describedby="note-hint" onChange={(e) => patch({ note: e.target.value })} /></label>
            <p className="soft" id="note-hint">{t(S.wordsHint)}</p>
            <div className="prefs">
              <Group title={t(S.reviewIn)}><Segmented label={t(S.reviewIn)} value={lang} options={LANGS.map((x) => ({ id: x.id, label: x.label, lang: x.html }))} onChange={setLang} /></Group>
              <Group title={t(S.length)}><Segmented label={t(S.length)} value={length} options={(['short', 'medium', 'long'] as const).map((x) => ({ id: x, label: t(S[x]) }))} onChange={setLength} /></Group>
            </div>
            <Actions>
              <button type="button" className="btn big" onClick={() => void write({ fresh: true })}>{t(S.makeDraft)}<Arrow /></button>
              <button type="button" className="plain-btn" onClick={writeSelf}>{t(S.writeSelf)}</button>
            </Actions>
            <p className="soft small">{t(S.aiNote)} <Link href="/privacy">{t(S.privacy)}</Link></p>
          </>
        )}

        {step === 'draft' && (busy
          ? <Waiting onSelf={writeSelf} />
          : <Draft {...{ a, text, setText, assisted, problem, lang, length }} canUndo={older.length > 0}
              onUndo={() => { setText(older[older.length - 1]); setOlder(older.slice(0, -1)); }}
              onAgain={() => void write()}
              onLang={(l) => { if (l !== lang) { setLang(l); if (assisted) void write({ lang: l }); } }}
              onLength={(x) => { if (x !== length) { setLength(x); if (assisted) void write({ length: x }); } }}
              onEdit={() => show('how')} onReset={reset} />
        )}

        {step !== 'draft' && <GoogleDirect />}
      </main>
    </div>
  );
}

const LangSwitchFor = ({ onPick }: { onPick: (l: Lang) => void }) => {
  const { lang } = useI18n();
  const last = useRef(lang);
  useEffect(() => { if (last.current !== lang) { last.current = lang; onPick(lang); } });
  return <LangSwitch />;
};

const Group = ({ title, children }: { title: string; children: ReactNode }) => <section className="group"><h2>{title}</h2>{children}</section>;
const Actions = ({ children }: { children: ReactNode }) => <div className="actions">{children}</div>;

function Waiting({ onSelf }: { onSelf: () => void }) {
  const { t } = useI18n();
  const [slow, setSlow] = useState(false);
  useEffect(() => { const id = setTimeout(() => setSlow(true), 6000); return () => clearTimeout(id); }, []);
  return (
    <div className="waiting" aria-busy="true">
      <div className="glass" aria-hidden="true"><div><i /><i /><i /><i /></div></div>
      <p className="soft" role="status">{t(slow ? S.slow : S.writing)}</p>
      <button type="button" className="plain-btn" onClick={onSelf}>{t(S.writeSelf)}</button>
    </div>
  );
}

/** Offered on every step to everyone, whatever they have answered. */
function GoogleDirect() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  if (googleUrl) return <p className="direct"><a href={googleUrl} target="_blank" rel="noopener noreferrer">{t(S.direct)}</a></p>;
  return (
    <div className="direct">
      <button type="button" className="plain-btn" aria-expanded={open} onClick={() => setOpen(!open)}>{t(S.direct)}</button>
      {open && <NoLink />}
    </div>
  );
}
function NoLink() {
  const { t } = useI18n();
  return <div className="note" role="status"><b>{t(S.noLink)}</b><p>{t(S.noLinkBody)}</p></div>;
}

function Draft(p: {
  a: Answers; text: string; setText: (s: string) => void; assisted: boolean; problem: Problem | null; lang: Lang; length: Length; canUndo: boolean;
  onUndo: () => void; onAgain: () => void; onLang: (l: Lang) => void; onLength: (l: Length) => void; onEdit: () => void; onReset: () => void;
}) {
  const { t } = useI18n();
  const box = useRef<HTMLTextAreaElement>(null);
  const [copied, setCopied] = useState<'no' | 'yes' | 'failed'>('no');
  const has = p.text.trim().length > 0;

  useEffect(() => { setCopied('no'); }, [p.text]);
  /* Grow with the text, so the whole review is always visible. */
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [p.text]);

  /* copyText does its work before its first await, so the text is on the clipboard before Google opens. */
  const copy = () => void copyText(p.text.trim()).then((ok) => {
    setCopied(ok ? 'yes' : 'failed');
    if (ok) tick(18);
    if (!ok) box.current?.select();
  });
  const j = journeyById(p.a.journey);
  const err = p.problem && { setup: S.errSetup, busy: S.errBusy, draft: S.errDraft, net: S.errNet }[p.problem];
  const points = j ? [
    ...j.options.filter((x) => p.a.options.includes(x.id) && x.id !== 'other').map((x) => t(x.label)),
    ...(p.a.detail ? [p.a.detail] : []),
    ...OVERALL.filter((x) => x.id === p.a.overall).map((x) => `${t(S.overall)}: ${t(x.label)}`),
    ...j.outcome.options.filter((x) => x.id === p.a.outcome).map((x) => `${t(j.outcome.ask)} ${t(x.label)}`),
    ...j.aspects.filter((x) => p.a.aspects[x.id]).map((x) => `${t(x.label)}: ${t(p.a.aspects[x.id] === 'good' ? S.good : S.better)}`),
  ] : [];

  return (
    <>
      {err && <div className="note warn" role="alert"><p>{t(err)}</p></div>}
      <div className={`glass ${p.assisted ? 'fresh' : ''}`}>
        <label className="sr" htmlFor="review">{t(S.draftLabel)}</label>
        <textarea id="review" ref={box} rows={5} lang={LANGS.find((x) => x.id === p.lang)!.html} value={p.text} maxLength={3000} aria-describedby={p.assisted ? 'draft-hint' : undefined} onChange={(e) => p.setText(e.target.value)} />
      </div>
      {p.assisted && <p className="soft" id="draft-hint">{t(S.draftHint)}</p>}

      <Actions>
        {googleUrl
          ? <>
              <a className="btn big" href={googleUrl} target="_blank" rel="noopener noreferrer" onClick={() => { if (has) copy(); }}>{t(has ? S.copyOpen : S.openGoogle)}<Arrow /></a>
              <button type="button" className="btn ghost" disabled={!has} onClick={copy}>{copied === 'yes' && <Tick />}{t(copied === 'yes' ? S.copied : S.copy)}</button>
            </>
          : <button type="button" className="btn big" disabled={!has} onClick={copy}>{copied === 'yes' && <Tick />}{t(copied === 'yes' ? S.copied : S.copy)}</button>}
      </Actions>
      <p className="sr" role="status">{copied === 'yes' ? t(S.copied) : ''}</p>
      {copied === 'failed' && <div className="note warn" role="alert"><p>{t(S.copyFail)}</p></div>}

      {googleUrl
        ? <Group title={t(S.thenTitle)}><ol className="then"><li>{t(S.then1)}</li><li>{t(S.then2)}</li><li>{t(S.then3)}</li></ol></Group>
        : <NoLink />}

      <div className="tools">
        <div className="tool-row">
          <button type="button" className="btn ghost" onClick={p.onAgain}>{t(p.problem || !p.assisted ? S.retry : S.again)}</button>
          {p.canUndo && <button type="button" className="plain-btn" onClick={p.onUndo}>{t(S.undo)}</button>}
        </div>
        {p.assisted && (
          <div className="prefs">
            <Group title={t(S.reviewIn)}><Segmented label={t(S.reviewIn)} value={p.lang} options={LANGS.map((x) => ({ id: x.id, label: x.label, lang: x.html }))} onChange={p.onLang} /></Group>
            <Group title={t(S.length)}><Segmented label={t(S.length)} value={p.length} options={(['short', 'medium', 'long'] as const).map((x) => ({ id: x, label: t(S[x]) }))} onChange={p.onLength} /></Group>
          </div>
        )}
        {points.length > 0 && <Group title={t(S.points)}><ul className="points">{points.map((x) => <li key={x}>{x}</li>)}</ul></Group>}
        <div className="tool-row"><button type="button" className="plain-btn" onClick={p.onEdit}>{t(S.edit)}</button><button type="button" className="plain-btn" onClick={p.onReset}>{t(S.startOver)}</button></div>
      </div>
    </>
  );
}
