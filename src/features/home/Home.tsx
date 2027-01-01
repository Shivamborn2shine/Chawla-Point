import { useEffect, useRef, useState } from 'react';
import { business } from '../../config/business';
import { useI18n } from '../../i18n/I18n';
import { S } from '../../i18n/strings';
import { Link } from '../../router';
import { Arrow } from '../../components/bits';
import { Icon } from '../../components/icons';
import { Tabs, TopBar } from '../../components/Shell';
import { PhoneStack } from '../../components/PhoneStack';
import { tick } from '../../components/haptic';
import { savedStep } from '../review/saved';
import { Ask } from './Ask';
import { calm } from './Intro';
import { JOURNEYS } from '../review/journey';

/** Top to bottom, as they appear in the drawing. `i` is the layer's index in PhoneStack. */
const LAYERS = [
  { i: 3, to: 'accessory', name: S.layerAccessory },
  { i: 2, to: 'phone', name: S.layerPhone },
  { i: 1, to: 'repair', name: S.layerRepair },
  { i: 0, to: 'custom', name: S.layerCustom },
];

/** Loose parts that fly out when the phone opens: [x, y, turn, kind]. Kept clear of the layer names. */
const PARTS = [[-238, 96, 40, 'screw'], [-196, 24, -30, 'sim'], [-120, -4, 15, 'screw'], [128, 8, 80, 'chip'], [-226, 420, -20, 'screw'], [-60, 500, 60, 'screw'], [96, 470, 25, 'sim']] as const;
const Part = ({ kind }: { kind: 'screw' | 'sim' | 'chip' }) =>
  kind === 'screw' ? <><circle r="8" fill="#dbe7f5" /><path d="M-4 0h8M0-4v8" stroke="#50627a" strokeWidth="2.500" /></>
  : kind === 'sim' ? <><path d="M-13-17H6l8 8v26h-27z" fill="#fff" /><rect x="-7" y="-4" width="14" height="14" rx="3" fill="#ff6a26" /></>
  : <><rect x="-13" y="-13" width="26" height="26" rx="4" fill="#0b1c33" /><path d="M-6-6H6V6H-6z" fill="#3b8bec" /></>;

export function Home({ ready }: { ready: boolean }) {
  const { t } = useI18n();
  const [lift, setLift] = useState<number | null>(null);
  const [open, setOpen] = useState(calm);
  const art = useRef<HTMLDivElement>(null);
  const [unfinished] = useState(savedStep);

  /* The phone lands closed, then springs apart. */
  useEffect(() => {
    if (!ready) return;
    const id = setTimeout(() => setOpen(true), 420);
    return () => clearTimeout(id);
  }, [ready]);

  /* With a mouse, the layers lean towards the pointer, the top one most. */
  const lean = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse' || calm()) return;
    const r = e.currentTarget.getBoundingClientRect();
    art.current?.style.setProperty('--mx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    art.current?.style.setProperty('--my', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };

  return (
    <div className="home mat" onPointerMove={lean}>
      <header><TopBar /></header>
      <main id="main">
        <div className="wrap hero-in">
          <div className="hero-txt">
            <h1 lang="en" aria-label={business.name}>{business.name.split(' ').map((w, i) => <span key={w} aria-hidden="true" style={{ animationDelay: `${i * 90}ms` }}>{w} </span>)}</h1>
            <p>{t(S.shopSub)}</p>
            <Link className="btn big" href="/review">{t(S.writeReview)}<Arrow /></Link>
          </div>
          <div className={`hero-art ${open ? 'open' : ''}`} ref={art}>
            <svg className="parts" viewBox="-265 -20 560 550" aria-hidden="true">
              {PARTS.map(([x, y, r, kind], i) => <g key={i} style={{ '--x': x, '--y': y, '--r': r, '--n': i } as React.CSSProperties}><g><Part kind={kind} /></g></g>)}
            </svg>
            <div onClick={() => { tick(14); setOpen(!open); }}><PhoneStack spread={open ? 92 : 11} lift={lift} /></div>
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
        <section className="panel">
          <div className="wrap">
            {unfinished && <Link className="btn big resume" href="/review">{t(S.resume)}<Arrow /></Link>}
            <h2>{t(S.pickTitle)}</h2>
            <ul className="tiles">
              {JOURNEYS.map((j) => <li key={j.id}><Link href={`/review?for=${j.id}`}><Icon name={j.id} /><span>{t(j.label)}</span></Link></li>)}
            </ul>
          </div>
        </section>
      </main>
      <Tabs />
      <Ask ready={ready} />
    </div>
  );
}
