import { useSyncExternalStore, type AnchorHTMLAttributes } from 'react';
import { flushSync } from 'react-dom';

const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
/* The review walks its own steps on Back, so only a change of page is announced here. */
let page = location.pathname;
window.addEventListener('popstate', () => {
  if (location.pathname === page) return;
  page = location.pathname;
  withTransition(emit, 'back');
});
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

/** Runs a change inside a view transition where the browser has them and the person has not asked for less motion. */
export function withTransition(change: () => void, way: 'on' | 'back' = 'on') {
  document.documentElement.dataset.way = way;
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return change();
  document.startViewTransition(() => flushSync(change)).finished.catch(() => {});
}

export const usePath = () => useSyncExternalStore(subscribe, () => location.pathname.replace(/(.)\/$/, '$1'));
export function go(href: string) {
  withTransition(() => { history.pushState(null, '', href); page = location.pathname; emit(); scrollTo(0, 0); });
}
export function Link({ href, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return <a href={href} {...rest} onClick={(e) => {
    onClick?.(e);
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    go(href);
  }} />;
}
