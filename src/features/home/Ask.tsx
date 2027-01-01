import { useEffect, useState } from 'react';
import { Face } from '../../components/icons';
import { tick } from '../../components/haptic';
import { Sheet } from '../../components/Sheet';
import { useI18n } from '../../i18n/I18n';
import { S } from '../../i18n/strings';
import { go } from '../../router';
import { OVERALL } from '../review/journey';
import { savedStep } from '../review/saved';

const KEY = 'dmp-ask';

/**
 * Asks for a review with one easy question, once per visit, on the home screen only.
 * The answer is the first step of the review, already done. Every answer leads to the same steps and the same Google link.
 */
export function Ask({ ready }: { ready: boolean }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!ready || savedStep()) return;
    try { if (sessionStorage.getItem(KEY)) return; } catch { return; }
    const id = setTimeout(() => {
      try { sessionStorage.setItem(KEY, '1'); } catch { /* storage blocked */ }
      setOpen(true);
    }, 1800);
    return () => clearTimeout(id);
  }, [ready]);
  if (!open) return null;
  return (
    <Sheet title={t(S.moodTitle)} onClose={() => setOpen(false)}>
      <p>{t(S.askBody)}</p>
      <ul className="moods">
        {OVERALL.map((x) => <li key={x.id}><button type="button" onClick={() => { tick(14); setOpen(false); go(`/review?mood=${x.id}`); }}><Face mood={x.id} />{t(x.label)}</button></li>)}
      </ul>
      <p className="soft small">{t(S.askEase)}</p>
      <button type="button" className="plain-btn" onClick={() => setOpen(false)}>{t(S.notNow)}</button>
    </Sheet>
  );
}
