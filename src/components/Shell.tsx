import type { ReactNode } from 'react';
import { useI18n } from '../i18n/I18n';
import { S } from '../i18n/strings';
import { Link, usePath } from '../router';
import { LangSwitch } from './bits';
import { Icon } from './icons';

const TABS = [
  { href: '/', icon: 'home', name: S.home },
  { href: '/review', icon: 'star', name: S.tabReview },
  { href: '/next', icon: 'soon', name: S.soon },
  { href: '/shop', icon: 'visit', name: S.tabShop },
] as const;

/** The four main screens. At the bottom under the thumb on phones, in the top bar on wide screens. The review hides it, to keep one thing on screen. */
export function Tabs() {
  const { t } = useI18n();
  const path = usePath();
  return (
    <nav className="tabs" aria-label={t(S.menu)}>
      {TABS.map((x) => <Link key={x.href} href={x.href} className={x.icon === 'star' ? 'main-tab' : undefined} aria-current={path === x.href ? 'page' : undefined}><Icon name={x.icon} /><span>{t(x.name)}</span></Link>)}
    </nav>
  );
}

export const TopBar = () => {
  const { t } = useI18n();
  return <div className="wrap bar"><Link className="mark" href="/" aria-label={`DMP, ${t(S.home)}`}>DMP</Link><LangSwitch /></div>;
};

/** Every screen other than home and the review: blue title bar, white sheet. */
export function Screen({ title, lead, children }: { title: string; lead?: string; children: ReactNode }) {
  return (
    <div className="screen mat">
      <header><TopBar /><div className="wrap title"><h1>{title}</h1>{lead && <p>{lead}</p>}</div></header>
      <main id="main" className="panel"><div className="wrap">{children}</div></main>
      <Tabs />
    </div>
  );
}
