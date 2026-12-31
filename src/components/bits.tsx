import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { tick } from './haptic';
import { LANGS, type Lang } from '../i18n/lang';
import { useI18n } from '../i18n/I18n';
import { S } from '../i18n/strings';

export const Arrow = ({ back = false }: { back?: boolean }) => (
  <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d={back ? 'M20 12H5m7-7-7 7 7 7' : 'M4 12h15m-7-7 7 7-7 7'} /></svg>
);
export const Tick = () => <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m4 13 5 5L20 6" /></svg>;

type Box = { left: number; top: number; width: number; height: number };
/** Measures the chosen button, so one pill can slide between the options instead of blinking on and off. */
function useThumb(ref: RefObject<HTMLDivElement | null>, value: unknown) {
  const [box, setBox] = useState<Box | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const b = el.querySelector<HTMLElement>('[aria-pressed=true]');
      setBox(b && { left: b.offsetLeft, top: b.offsetTop, width: b.offsetWidth, height: b.offsetHeight });
    };
    measure();
    const ro = new ResizeObserver(measure);
    for (const b of el.querySelectorAll('button')) ro.observe(b);
    return () => ro.disconnect();
  }, [ref, value]);
  return box && <i className="thumb" aria-hidden="true" style={box} />;
}

export function Segmented<T extends string>({ label, value, options, onChange }: {
  label: string; value: T | null; options: { id: T; label: string; lang?: string }[]; onChange: (v: T) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const thumb = useThumb(ref, value);
  return (
    <div className="seg" role="group" aria-label={label} ref={ref}>
      {thumb}
      {options.map((x) => <button key={x.id} type="button" lang={x.lang} aria-pressed={value === x.id} onClick={() => { tick(); onChange(x.id); }}>{x.label}</button>)}
    </div>
  );
}

export function LangSwitch() {
  const { lang, setLang, t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const thumb = useThumb(ref, lang);
  return (
    <div className="langs" role="group" aria-label={t(S.language)} ref={ref}>
      {thumb}
      {LANGS.map((x) => <button key={x.id} type="button" lang={x.html} aria-label={x.short === x.label ? undefined : `${x.short}, ${x.label}`} aria-pressed={lang === x.id} onClick={() => setLang(x.id as Lang)}>{x.short}</button>)}
    </div>
  );
}
