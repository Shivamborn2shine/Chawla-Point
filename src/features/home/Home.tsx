import { useEffect, useRef, useState } from 'react';
import { business } from '../../config/business';
import { modules } from '../../config/modules';
import { useI18n } from '../../i18n/I18n';
import { S } from '../../i18n/strings';
import { Link } from '../../router';
import { Arrow, LangSwitch } from '../../components/bits';
import { ModuleArt } from '../../components/ModuleArt';
import { PhoneStack } from '../../components/PhoneStack';
import { JOURNEYS } from '../review/journey';

/** Top to bottom, as they appear in the drawing. `i` is the layer's index in PhoneStack. */
const LAYERS = [
  { i: 3, to: 'accessory', name: S.layerAccessory },
  { i: 2, to: 'phone', name: S.layerPhone },
  { i: 1, to: 'repair', name: S.layerRepair },
  { i: 0, to: 'custom', name: S.layerCustom },
];

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Home() {
  const { t } = useI18n();
  const [lift, setLift] = useState<number | null>(null);
  const [open, setOpen] = useState(calm);
  const art = useRef<HTMLDivElement>(null);
  const trays = useRef<HTMLUListElement>(null);

  /* The phone lands closed, then springs apart. */
  useEffect(() => { const id = setTimeout(() => setOpen(true), 420); return () => clearTimeout(id); }, []);

  /* Scrolling away puts the phone back together. */
  useEffect(() => {
    if (calm()) return;
    let frame = 0;
    const draw = () => {
      frame = 0;
      const el = art.current;
      if (!el) return;
      const top = el.offsetTop + el.offsetHeight * 0.55 - innerHeight * 0.5;
      const p = Math.min(1, Math.max(0, (scrollY - Math.max(0, top)) / (el.offsetHeight * 0.6)));
      el.style.setProperty('--closed', p.toFixed(3));
    };
    const onScroll = () => { frame ||= requestAnimationFrame(draw); };
    addEventListener('scroll', onScroll, { passive: true });
    return () => { removeEventListener('scroll', onScroll); cancelAnimationFrame(frame); };
  }, []);

  /* Each tray plays its small scene when it comes into view. */
  useEffect(() => {
    const io = new IntersectionObserver((all) => {
      for (const x of all) if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); }
    }, { threshold: 0.25 });
    for (const li of trays.current?.children ?? []) io.observe(li);
    return () => io.disconnect();
  }, []);
  return (
    <>
      <header className="mat hero">
        <div className="wrap bar"><span className="mark">DMP</span><LangSwitch /></div>
        <div className="wrap hero-in" id="main">
          <div className="hero-txt">
            <h1 lang="en" aria-label={business.name}>{business.name.split(' ').map((w, i) => <span key={w} aria-hidden="true" style={{ animationDelay: `${i * 90}ms` }}>{w} </span>)}</h1>
            <p>{t(S.heroSub)}</p>
            <Link className="btn big" href="/review">{t(S.writeReview)}<Arrow /></Link>
          </div>
          <div className={`hero-art ${open ? 'open' : ''}`} ref={art}>
            <div onClick={() => setOpen(!open)}><PhoneStack spread={open ? 92 : 11} lift={lift} /></div>
            <ul className="tags">
              {LAYERS.map((x, n) => (
                <li key={x.to} style={{ top: `${((75 + n * 92 + 20) / 550) * 100}%` }}>
                  <Link href={`/review?for=${x.to}`} onMouseEnter={() => setLift(x.i)} onMouseLeave={() => setLift(null)} onFocus={() => setLift(x.i)} onBlur={() => setLift(null)}>{t(x.name)}</Link>
                </li>
              ))}
            </ul>
            <p className="hint">{t(S.heroTap)}</p>
          </div>
        </div>
      </header>

      <main>
        <section className="wrap pick">
          <div>
            <h2>{t(S.pickTitle)}</h2>
            <p>{t(S.pickSub)}</p>
          </div>
          <ul className="rows">
            {JOURNEYS.map((j) => <li key={j.id}><Link href={`/review?for=${j.id}`}>{t(j.label)}<Arrow /></Link></li>)}
          </ul>
        </section>

        <section className="promise">
          <div className="wrap">
            {([[S.promise1, S.promise1b], [S.promise2, S.promise2b], [S.promise3, S.promise3b]] as const).map(([h, b]) => (
              <div key={h.en}><h3>{t(h)}</h3><p>{t(b)}</p></div>
            ))}
          </div>
        </section>

        {business.photos.length > 0 && (
          <section className="wrap photos">
            <h2>{t(S.shopTitle)}</h2>
            <div>{business.photos.map((p) => <img key={p.src} src={p.src} alt={p.alt} loading="lazy" />)}</div>
          </section>
        )}

        <section className="mat soon">
          <div className="wrap">
            <h2>{t(S.soonTitle)}</h2>
            <p className="lead">{t(S.soonSub)}</p>
            <ul className="trays" ref={trays}>
              {modules.map((m) => (
                <li key={m.id} className={`tray t-${m.id}`}>
                  <ModuleArt art={m.art} />
                  <div><span className="tape">{t(S.soon)}</span><h3>{t(m.name)}</h3><p>{t(m.about)}</p></div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

export function Footer() {
  const { t } = useI18n();
  const b = business;
  return (
    <footer>
      <div className="wrap">
        <p className="foot-name" lang="en">{b.name}</p>
        {(b.address || b.hours) && <address>{b.address}{b.address && b.hours && <br />}{b.hours}</address>}
        <nav>
          {b.phone && <a href={`tel:${b.phone.replace(/[^\d+]/g, '')}`}>{t(S.call)} {b.phone}</a>}
          {b.whatsapp && <a href={`https://wa.me/${b.whatsapp}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
          {b.mapsUrl && <a href={b.mapsUrl} target="_blank" rel="noopener noreferrer">{t(S.directions)}</a>}
          {b.instagram && <a href={b.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>}
          <Link href="/review">{t(S.writeReview)}</Link>
          <Link href="/privacy">{t(S.privacy)}</Link>
        </nav>
        {b.credit && <p className="credit">{t(S.partOf)} {b.credit}</p>}
      </div>
    </footer>
  );
}
