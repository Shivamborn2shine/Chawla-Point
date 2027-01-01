import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { googleUrl } from '../../config/business';
import { LANGS, type Lang } from '../../i18n/lang';
import { useI18n } from '../../i18n/I18n';
import { S } from '../../i18n/strings';
import { Link, withTransition } from '../../router';
import { Arrow, LangSwitch, Segmented, Tick } from '../../components/bits';
import { tick } from '../../components/haptic';
import { PhoneStack } from '../../components/PhoneStack';
import { Icon } from '../../components/icons';
import { Sheet } from '../../components/Sheet';
import { copyText } from './copy';
import { STEPS, restore, save, type Step } from './saved';
import { compose } from './compose';
import { requestDraft } from './draftApi';
import { JOURNEYS, LENGTHS, MAX, OVERALL, emptyAnswers, enoughDetail, journeyById, type Answers, type Length } from './journey';

/** How much of the phone is rebuilt at each step. */
const BUILT = [1, 3, 4];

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
  const turn = useRef(0);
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

  const stopJob = () => { job.current?.abort(); job.current = null; setBusy(false); };
  const show = useCallback((s: Step) => {
    moved.current = true;
    history.pushState({ step: s }, '', '/review');
    withTransition(() => setStep(s), STEPS.indexOf(s) < STEPS.indexOf(at.current) ? 'back' : 'on');
  }, []);
  const back = () => { stopJob(); show(STEPS[Math.max(0, STEPS.indexOf(step) - 1)]); };
  const patch = (p: Partial<Answers>) => { setA((x) => ({ ...x, ...p })); setNeedMore(false); };

  /* `change` is what the customer just altered on the draft screen: the draft is rewritten with it. */
  async function write(change: { lang?: Lang; length?: Length; answers?: Partial<Answers> } = {}) {
    const answers = { ...a, ...change.answers };
    const inLang = change.lang ?? lang, size = change.length ?? length;
    if (!enoughDetail(answers)) { setNeedMore(true); if (step !== 'what') show('what'); return; }
    if (change.answers) setA(answers);
    setLang(inLang);
    setLength(size);
    const before = text;
    stopJob();
    const mine = new AbortController();
    job.current = mine;
    setBusy(true);
    if (step !== 'draft') show('draft');
    let draft = await requestDraft(answers, inLang, size, before, mine.signal);
    if (mine.signal.aborted) return;
    for (let i = 0; i < 4 && (!draft || draft === before); i++) draft = compose(answers, inLang, size, turn.current++);
    setBusy(false);
    if (before.trim()) setOlder((o) => [...o, before]);
    setText(draft!);
    setAssisted(true);
  }

  const writeSelf = () => { stopJob(); setAssisted(false); if (step !== 'draft') show('draft'); };
  const reset = () => { stopJob(); setA(emptyAnswers()); setText(''); setOlder([]); setAssisted(false); setNeedMore(false); show('pick'); };

  const n = STEPS.indexOf(step);
  const heading: Record<Step, string> = {
    pick: t(S.pickTitle), what: j ? t(j.ask) : '',
    draft: busy ? t(S.writing) : t(assisted ? S.draftTitle : S.ownTitle),
  };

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
          <PhoneStack spread={n === 2 ? 11 : 34} built={BUILT[n]} lit={n === 2 && !busy} className={busy ? 'working' : n === 2 ? 'done' : ''} />
        </div>
      </header>

      <main className="sheet">
        {step === 'pick' && (
          <>
            <ul className="tiles">
              {JOURNEYS.map((x) => (
                <li key={x.id}><button type="button" aria-pressed={a.journey === x.id}
                  onClick={() => {
                    if (a.journey !== x.id) { setText(''); setOlder([]); }
                    choose(a.journey === x.id ? {} : emptyAnswers(x.id), 'what');
                  }}><Icon name={x.id} /><span>{t(x.label)}</span></button></li>
              ))}
            </ul>
            <GoogleDirect />
          </>
        )}

        {step === 'what' && j && (
          <>
            {needMore && <div className="note warn" role="alert"><b>{t(S.needTitle)}</b><p>{t(S.needBody)}</p></div>}
            <p className="soft">{t(S.chooseAny)}</p>
            <div className="chips">
              {j.options.map((x) => {
                const on = a.options.includes(x.id);
                return <button key={x.id} type="button" aria-pressed={on} onClick={() => { tick(); patch({ options: on ? a.options.filter((i) => i !== x.id) : [...a.options, x.id] }); }}>{on && <Tick />}{t(x.label)}</button>;
              })}
            </div>
            <label className="field" htmlFor="detail"><span>{t(j.detail)} <i>({t(S.optional)})</i></span>
              <input id="detail" value={a.detail} maxLength={MAX.detail} autoComplete="off" onChange={(e) => patch({ detail: e.target.value })} /></label>
            <p className="soft small">{t(S.aiNote)} <Link href="/privacy">{t(S.privacy)}</Link></p>
            <GoogleDirect />
            <Actions>
              <button type="button" className="btn big" onClick={() => void write()}>{t(S.makeDraft)}<Arrow /></button>
              <button type="button" className="plain-btn" onClick={writeSelf}>{t(S.writeSelf)}</button>
            </Actions>
          </>
        )}

        {step === 'draft' && (busy
          ? <Waiting onSelf={writeSelf} />
          : <Draft {...{ a, text, setText, assisted, lang, length }} canUndo={older.length > 0}
              onUndo={() => { setText(older[older.length - 1]); setOlder(older.slice(0, -1)); }}
              onWrite={(x) => void write(x)} onEdit={() => show('what')} onReset={reset} />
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

const Group = ({ title, children }: { title: ReactNode; children: ReactNode }) => <section className="group"><h2>{title}</h2>{children}</section>;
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
  a: Answers; text: string; setText: (s: string) => void; assisted: boolean; lang: Lang; length: Length; canUndo: boolean;
  onUndo: () => void; onWrite: (change?: { lang?: Lang; length?: Length; answers?: Partial<Answers> }) => void; onEdit: () => void; onReset: () => void;
}) {
  const { t } = useI18n();
  const box = useRef<HTMLTextAreaElement>(null);
  const [copied, setCopied] = useState<'no' | 'yes' | 'failed'>('no');
  const [then, setThen] = useState(false);
  const [note, setNote] = useState(p.a.note);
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

  return (
    <>
      <div className={`glass ${p.assisted ? 'fresh' : ''}`}>
        <label className="sr" htmlFor="review">{t(S.draftLabel)}</label>
        <textarea id="review" ref={box} rows={5} lang={LANGS.find((x) => x.id === p.lang)!.html} value={p.text} maxLength={3000} aria-describedby={p.assisted ? 'draft-hint' : undefined} onChange={(e) => p.setText(e.target.value)} />
      </div>
      {p.assisted && <p className="soft" id="draft-hint">{t(S.draftHint)}</p>}

      <p className="sr" role="status">{copied === 'yes' ? t(S.copied) : ''}</p>
      {copied === 'failed' && <div className="note warn" role="alert"><p>{t(S.copyFail)}</p></div>}

      <div className="tools">
        <div className="tool-row">
          <button type="button" className="btn ghost" onClick={() => p.onWrite()}><Icon name="again" />{t(p.assisted ? S.again : S.makeDraft)}</button>
          {p.canUndo && <button type="button" className="plain-btn" onClick={p.onUndo}>{t(S.undo)}</button>}
        </div>
        <Group title={t(S.length)}><Segmented label={t(S.length)} value={p.length} options={LENGTHS.map((x) => ({ id: x, label: t(S[x]) }))} onChange={(x) => { if (x !== p.length) p.onWrite({ length: x }); }} /></Group>
        <Group title={t(S.reviewIn)}><Segmented label={t(S.reviewIn)} value={p.lang} options={LANGS.map((x) => ({ id: x.id, label: x.label, lang: x.html }))} onChange={(x) => { if (x !== p.lang) p.onWrite({ lang: x }); }} /></Group>
        <Group title={<>{t(S.feel)} <i>({t(S.optional)})</i></>}><Segmented label={t(S.feel)} value={p.a.overall} options={OVERALL.map((x) => ({ id: x.id, label: t(x.label) }))} onChange={(x) => p.onWrite({ answers: { overall: x === p.a.overall ? null : x } })} /></Group>
        <label className="field" htmlFor="note"><span>{t(S.addWords)} <i>({t(S.optional)})</i></span>
          <textarea id="note" rows={2} value={note} maxLength={MAX.note} onChange={(e) => setNote(e.target.value)} /></label>
        {note.trim() !== p.a.note && <button type="button" className="btn ghost add" onClick={() => p.onWrite({ answers: { note: note.trim() } })}>{t(S.addBtn)}</button>}
        <div className="tool-row"><button type="button" className="plain-btn" onClick={p.onEdit}>{t(S.edit)}</button><button type="button" className="plain-btn" onClick={p.onReset}>{t(S.startOver)}</button></div>
      </div>
      {!googleUrl && <NoLink />}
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
