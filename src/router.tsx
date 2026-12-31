import { useSyncExternalStore, type AnchorHTMLAttributes } from 'react';
import { flushSync } from 'react-dom';

const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
window.addEventListener('popstate', emit);
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

/** Runs a change inside a view transition where the browser has them and the person has not asked for less motion. */
export function withTransition(change: () => void) {
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return change();
  document.startViewTransition(() => flushSync(change)).finished.catch(() => {});
}

export const usePath = () => useSyncExternalStore(subscribe, () => location.pathname.replace(/(.)\/$/, '$1'));
export function go(href: string) {
  withTransition(() => { history.pushState(null, '', href); emit(); scrollTo(0, 0); });
}
export function Link({ href, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return <a href={href} {...rest} onClick={(e) => {
    onClick?.(e);
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    go(href);
  }} />;
}
