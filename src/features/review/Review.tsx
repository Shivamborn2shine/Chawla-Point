import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { googleUrl } from '../../config/business';
import { LANGS, type Lang } from '../../i18n/lang';
import { useI18n } from '../../i18n/I18n';
import { S } from '../../i18n/strings';
import { Link, withTransition } from '../../router';
import { Arrow, LangSwitch, Segmented, Tick } from '../../components/bits';
import { tick } from '../../components/haptic';
import { PhoneStack } from '../../components/PhoneStack';
import { Face, Icon } from '../../components/icons';
import { Sheet } from '../../components/Sheet';
import { copyText } from './copy';
import { STEPS, restore, save, type Step } from './saved';
import { requestDraft } from './draftApi';
import { JOURNEYS, MAX, OVERALL, emptyAnswers, enoughDetail, journeyById, type Answers, type Length } from './journey';

type Problem = 'setup' | 'busy' | 'draft' | 'net';

/** How much of the phone is rebuilt at each step. */
const BUILT = [1, 1, 2, 3, 3, 4, 4];
const ACK: Record<string, typeof S.ackGood> = { good: S.ackGood, mixed: S.ackMixed, bad: S.ackBad };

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
    save({ step, answers: a, lang, length, text, assisted });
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

  /* One-tap questions show the choice for a moment, then move on by themselves. */
  const hop = useRef<number | undefined>(undefined);
  useEffect(() => () => clearTimeout(hop.current), [step]);
  const choose = (p: Partial<Answers>, to: Step) => {
    tick(12);
    patch(p);
    clearTimeout(hop.current);
    hop.current = window.setTimeout(() => show(to), 260);
  };
  const [ack, setAck] = useState<Step | null>(first.step === 'pick' ? 'pick' : null);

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
  const reset = () => { stopJob(); setA(emptyAnswers()); setText(''); setOlder([]); setProblem(null); setAssisted(false); setNeedMore(false); setAck(null); show('mood'); };

  const n = STEPS.indexOf(step);
  const heading: Record<Step, string> = {
    mood: t(S.moodTitle), pick: t(S.pickTitle), what: j ? t(j.ask) : '', outcome: j ? t(j.outcome.ask) : '', points: t(S.aspects), words: j ? t(j.prompt) : '',
    draft: busy ? t(S.writing) : t(assisted ? S.draftTitle : S.ownTitle),
  };
  const nextBtn = (done: boolean, to: Step) => <Actions><button type="button" className={`btn big ${done ? '' : 'ghost'}`} onClick={() => show(to)}>{t(done ? S.next : S.skipStep)}<Arrow /></button></Actions>;

  return (
    <div className="review">
      <header className="mat side">
        <div className="bar">
          {n > 0
            ? <button type="button" className="round" onClick={back} aria-label={t(S.back)}><Arrow back /></button>
            : <Link className="round" href="/" aria-label={t(S.close)}><Icon name="close" /></Link>}
          <LangSwitchFor onPick={(l) => { setUiLang(l); if (step !== 'draft') setLang(l); }} />
        </div>
        <div className="progress" aria-hidden="true">{STEPS.map((x, i) => <i key={x} className={i <= n ? 'on' : undefined} />)}</div>
        <div className="side-in">
          <div>
            <p className="count">{t(S.step).replace('{n}', String(n + 1)).replace('{m}', String(STEPS.length))}</p>
            <h1 ref={title} tabIndex={-1} id="main">{heading[step]}</h1>
          </div>
          <PhoneStack spread={n === 6 ? 11 : 34} built={BUILT[n]} lit={n === 6 && !busy} className={busy ? 'working' : n === 6 ? 'done' : ''} />
        </div>
      </header>

      <main className="sheet">
        {ack === step && a.overall && <p className="ack" role="status">{t(ACK[a.overall])}</p>}

        {step === 'mood' && (
          <>
            <ul className="moods">
              {OVERALL.map((x) => <li key={x.id}><button type="button" aria-pressed={a.overall === x.id} onClick={() => { const to = a.journey ? 'what' : 'pick'; setAck(to); choose({ overall: x.id }, to); }}><Face mood={x.id} />{t(x.label)}</button></li>)}
            </ul>
            <p className="soft">{t(S.askBody)}</p>
            <GoogleDirect />
            {nextBtn(!!a.overall, a.journey ? 'what' : 'pick')}
          </>
        )}

        {step === 'pick' && (
          <>
            <ul className="tiles">
              {JOURNEYS.map((x) => (
                <li key={x.id}><button type="button" aria-pressed={a.journey === x.id}
                  onClick={() => {
                    if (a.journey !== x.id) { setText(''); setOlder([]); }
                    choose(a.journey === x.id ? {} : { ...emptyAnswers(x.id), overall: a.overall, note: a.note }, 'what');
                  }}><Icon name={x.id} /><span>{t(x.label)}</span></button></li>
              ))}
            </ul>
            <GoogleDirect />
          </>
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
            <GoogleDirect />
            {nextBtn(!!(a.options.length || a.detail.trim()), 'outcome')}
          </>
        )}

        {step === 'outcome' && j && (
          <>
            <ul className="answers">
              {j.outcome.options.map((x) => <li key={x.id}><button type="button" aria-pressed={a.outcome === x.id} onClick={() => choose({ outcome: x.id }, 'points')}>{t(x.label)}<Tick /></button></li>)}
            </ul>
            <GoogleDirect />
            {nextBtn(!!a.outcome, 'points')}
          </>
        )}

        {step === 'points' && j && (
          <>
            <p className="soft">{t(S.aspectsHint)}</p>
            <ul className="aspects">
              <li className="heads" aria-hidden="true"><span /><div><b>{t(S.good)}</b><b>{t(S.better)}</b></div></li>
              {j.aspects.map((x) => (
                <li key={x.id}>
                  <span>{t(x.label)}</span>
                  <div role="group" aria-label={t(x.label)}>
                    {(['good', 'bad'] as const).map((v) => (
                      <button key={v} type="button" className={v} aria-label={t(v === 'good' ? S.good : S.better)} aria-pressed={a.aspects[x.id] === v} onClick={() => {
                        tick();
                        const next = { ...a.aspects };
                        if (next[x.id] === v) delete next[x.id]; else next[x.id] = v;
                        patch({ aspects: next });
                      }}><Icon name={v === 'good' ? 'up' : 'down'} /></button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
            <GoogleDirect />
            {nextBtn(Object.keys(a.aspects).length > 0, 'words')}
          </>
        )}

        {step === 'words' && j && (
          <>
            {needMore && <div className="note warn" role="alert"><b>{t(S.needTitle)}</b><p>{t(S.needBody)}</p></div>}
            <label className="field" htmlFor="note"><span>{t(S.wordsTitle)} {enoughDetail({ ...a, note: '' }) && <i>({t(S.optional)})</i>}</span>
              <textarea id="note" rows={4} value={a.note} maxLength={MAX.note} aria-describedby="note-hint" onChange={(e) => patch({ note: e.target.value })} /></label>
            <p className="soft" id="note-hint">{t(S.wordsHint)}</p>
            <p className="soft small">{t(S.aiNote)} <Link href="/privacy">{t(S.privacy)}</Link></p>
            <GoogleDirect />
            <Actions>
              <button type="button" className="btn big" onClick={() => void write({ fresh: true })}>{t(S.makeDraft)}<Arrow /></button>
              <button type="button" className="plain-btn" onClick={writeSelf}>{t(S.writeSelf)}</button>
            </Actions>
          </>
        )}

        {step === 'draft' && (busy
          ? <Waiting onSelf={writeSelf} />
          : <Draft {...{ a, text, setText, assisted, problem, lang, length }} canUndo={older.length > 0}
              onUndo={() => { setText(older[older.length - 1]); setOlder(older.slice(0, -1)); }}
              onAgain={() => void write()}
              onLang={(l) => { if (l !== lang) { setLang(l); if (assisted) void write({ lang: l }); } }}
              onLength={(x) => { if (x !== length) { setLength(x); if (assisted) void write({ length: x }); } }}
              onEdit={() => show('what')} onReset={reset} />
        )}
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
  const [then, setThen] = useState(false);
  const has = p.text.trim().length > 0;

  useEffect(() => { setCopied('no'); }, [p.text]);
  /* Grow with the text, so the whole review is always visible. */
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [p.text]);

  const copy = () => void copyText(p.text.trim()).then((ok) => {
    setCopied(ok ? 'yes' : 'failed');
    if (ok) { tick(18); setThen(!!googleUrl); }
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

      <p className="sr" role="status">{copied === 'yes' ? t(S.copied) : ''}</p>
      {copied === 'failed' && <div className="note warn" role="alert"><p>{t(S.copyFail)}</p></div>}
      {!googleUrl && <NoLink />}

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
        {points.length > 0 && <details open={!!p.problem}><summary>{t(S.points)}</summary><ul className="points">{points.map((x) => <li key={x}>{x}</li>)}</ul>
          {!p.assisted && <button type="button" className="btn ghost" onClick={() => { p.setText([p.text.trim(), ...points].filter(Boolean).join('\n')); box.current?.focus(); }}>{t(S.usePoints)}</button>}</details>}
        <div className="tool-row"><button type="button" className="plain-btn" onClick={p.onEdit}>{t(S.edit)}</button><button type="button" className="plain-btn" onClick={p.onReset}>{t(S.startOver)}</button></div>
      </div>
      {googleUrl && <GoogleDirect />}
      <Actions>
        <button type="button" className="btn big" disabled={!has} onClick={copy}>{copied === 'yes' && <Tick />}{t(copied === 'yes' ? S.copied : googleUrl ? S.copyNext : S.copy)}</button>
      </Actions>

      {then && (
        <Sheet title={t(S.copiedTitle)} onClose={() => setThen(false)}>
          <ol className="then"><li>{t(S.then1)}</li><li>{t(S.then2)}</li><li>{t(S.then3)}</li></ol>
          <a className="btn big" href={googleUrl} target="_blank" rel="noopener noreferrer" onClick={() => setThen(false)}>{t(S.openGoogle)}<Arrow /></a>
        </Sheet>
      )}
    </>
  );
}
