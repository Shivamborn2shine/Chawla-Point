import { LANGS, type Lang } from '../i18n/lang';
import { useI18n } from '../i18n/I18n';
import { S } from '../i18n/strings';

export const Arrow = ({ back = false }: { back?: boolean }) => (
  <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d={back ? 'M20 12H5m7-7-7 7 7 7' : 'M4 12h15m-7-7 7 7-7 7'} /></svg>
);
export const Tick = () => <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m4 13 5 5L20 6" /></svg>;

export function Segmented<T extends string>({ label, value, options, onChange }: {
  label: string; value: T | null; options: { id: T; label: string; lang?: string }[]; onChange: (v: T) => void;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((x) => <button key={x.id} type="button" lang={x.lang} aria-pressed={value === x.id} onClick={() => onChange(x.id)}>{x.label}</button>)}
    </div>
  );
}

export function LangSwitch() {
  const { lang, setLang, t } = useI18n();
  return (
    <div className="langs" role="group" aria-label={t(S.language)}>
      {LANGS.map((x) => <button key={x.id} type="button" lang={x.html} aria-label={x.short === x.label ? undefined : `${x.short}, ${x.label}`} aria-pressed={lang === x.id} onClick={() => setLang(x.id as Lang)}>{x.short}</button>)}
    </div>
  );
}
