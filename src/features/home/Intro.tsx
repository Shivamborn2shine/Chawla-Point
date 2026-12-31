import { useEffect } from 'react';
import { PhoneStack } from '../../components/PhoneStack';
import { business } from '../../config/business';
import { useI18n } from '../../i18n/I18n';
import { S } from '../../i18n/strings';

const KEY = 'dmp-intro';
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Once per visit, home page only: someone who scanned the QR code goes straight to the review. */
export function wantsIntro() {
  if (location.pathname !== '/' || calm()) return false;
  try { return !sessionStorage.getItem(KEY); } catch { return false; }
}

/**
 * Two seconds: the parts drop onto the bench, the screen lights, the name lands.
 * Then the same phone flies to its place on the home page and springs open. A tap, Skip or Escape ends it early.
 */
export function Intro({ onDone }: { onDone: () => void }) {
  const { t } = useI18n();
  useEffect(() => {
    try { sessionStorage.setItem(KEY, '1'); } catch { /* storage blocked */ }
    const id = setTimeout(onDone, 2250);
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onDone(); };
    addEventListener('keydown', key);
    return () => { clearTimeout(id); removeEventListener('keydown', key); };
  }, [onDone]);
  return (
    <div className="intro" onClick={onDone}>
      <i className="flood" aria-hidden="true" />
      <div className="intro-phone"><PhoneStack spread={11} /></div>
      <p lang="en" aria-hidden="true">{business.name.split(' ').map((w, i) => <span key={w} style={{ animationDelay: `${1180 + i * 95}ms` }}>{w} </span>)}</p>
      <button type="button" onClick={(e) => { e.stopPropagation(); onDone(); }}>{t(S.skipStep)}</button>
    </div>
  );
}
