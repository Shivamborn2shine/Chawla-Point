import { useCallback, useEffect, useState } from 'react';
import { business } from './config/business';
import { useI18n } from './i18n/I18n';
import { PRIVACY, S } from './i18n/strings';
import { Link, usePath, withTransition } from './router';
import { Intro, wantsIntro } from './features/home/Intro';
import { Home } from './features/home/Home';
import { Next } from './features/pages/Next';
import { Shop } from './features/pages/Shop';
import { Review } from './features/review/Review';
import { Arrow } from './components/bits';
import { Screen } from './components/Shell';

const TITLES: Record<string, keyof typeof S> = { '/review': 'writeReview', '/next': 'soon', '/shop': 'tabShop', '/privacy': 'privacy' };

export function App() {
  const path = usePath();
  const { t, lang } = useI18n();
  const [intro, setIntro] = useState(wantsIntro);
  const endIntro = useCallback(() => withTransition(() => setIntro(false)), []);
  useEffect(() => {
    document.title = TITLES[path] ? `${t(S[TITLES[path]])} · ${business.name}` : business.name;
  }, [path, lang, t]);
  return (
    <>
      <a className="skip" href="#main">{t(S.skip)}</a>
      {intro && <Intro onDone={endIntro} />}
      {path === '/' ? <div className={intro ? 'behind' : undefined} inert={intro}><Home ready={!intro} /></div>
        : path === '/review' ? <Review />
        : path === '/next' ? <Next />
        : path === '/shop' ? <Shop />
        : <Screen title={t(path === '/privacy' ? S.privacyTitle : S.notFound)}>
            <div className="prose">
              {path === '/privacy' && PRIVACY.map((x) => <p key={x.en}>{t(x)}</p>)}
              <p><Link className="btn" href="/review">{t(S.writeReview)}<Arrow /></Link></p>
            </div>
          </Screen>}
    </>
  );
}
