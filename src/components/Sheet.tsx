import { useEffect, useRef, type ReactNode } from 'react';
import { useI18n } from '../i18n/I18n';
import { S } from '../i18n/strings';
import { Icon } from './icons';

/** A pop-up that rises from the bottom on phones and sits in the middle on larger screens. Escape, Back, the cross and a tap outside all close it. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const { t } = useI18n();
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = box.current!;
    if (!el.open) el.showModal();
    el.querySelector<HTMLElement>('#pop-title')?.focus();
    return () => el.close();
  }, []);
  return (
    <dialog ref={box} className="pop" aria-labelledby="pop-title" onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="pop-in">
        <button type="button" className="close" aria-label={t(S.close)} onClick={onClose}><Icon name="close" /></button>
        <h2 id="pop-title" tabIndex={-1}>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
