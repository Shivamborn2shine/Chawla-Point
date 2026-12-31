import { useCallback, useEffect, useState } from 'react';
import { business } from './config/business';
import { useI18n } from './i18n/I18n';
import { PRIVACY, S } from './i18n/strings';
import { Link, usePath, withTransition } from './router';
import { Intro, wantsIntro } from './features/home/Intro';
import { Footer, Home } from './features/home/Home';
import { Review } from './features/review/Review';
import { Arrow, LangSwitch } from './components/bits';

export function App() {
  const path = usePath();
  const { t, lang } = useI18n();
  const [intro, setIntro] = useState(wantsIntro);
  const endIntro = useCallback(() => withTransition(() => setIntro(false)), []);
  useEffect(() => {
    const page = path === '/review' ? t(S.writeReview) : path === '/privacy' ? t(S.privacy) : '';
    document.title = page ? `${page} · ${business.name}` : business.name;
  }, [path, lang, t]);
  return (
    <>
      <a className="skip" href="#main">{t(S.skip)}</a>
      {intro && <Intro onDone={endIntro} />}
      {path === '/' ? <div className={intro ? 'behind' : undefined} inert={intro}><Home ready={!intro} /></div> : path === '/review' ? <Review /> : <Plain title={t(path === '/privacy' ? S.privacyTitle : S.notFound)} lines={path === '/privacy' ? PRIVACY.map(t) : []} />}
    </>
  );
}

function Plain({ title, lines }: { title: string; lines: string[] }) {
  const { t } = useI18n();
  return (
    <>
      <header className="mat plain">
        <div className="wrap bar"><Link className="mark" href="/" aria-label={`DMP, ${t(S.home)}`}>DMP</Link><LangSwitch /></div>
        <h1 className="wrap">{title}</h1>
      </header>
      <main id="main" className="wrap prose">
        {lines.map((x) => <p key={x}>{x}</p>)}
        <p><Link className="btn" href="/review">{t(S.writeReview)}<Arrow /></Link></p>
      </main>
      <Footer />
    </>
  );
}
