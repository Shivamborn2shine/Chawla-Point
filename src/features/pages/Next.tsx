import { useEffect, useRef } from 'react';
import { ModuleArt } from '../../components/ModuleArt';
import { Screen } from '../../components/Shell';
import { modules } from '../../config/modules';
import { useI18n } from '../../i18n/I18n';
import { S } from '../../i18n/strings';

/** What the shop adds next. Announcements only: nothing here can be opened yet. */
export function Next() {
  const { t } = useI18n();
  const trays = useRef<HTMLUListElement>(null);
  /* Each tray plays its small scene when it comes into view. */
  useEffect(() => {
    const io = new IntersectionObserver((all) => {
      for (const x of all) if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); }
    }, { threshold: 0.25 });
    for (const li of trays.current?.children ?? []) io.observe(li);
    return () => io.disconnect();
  }, []);
  return (
    <Screen title={t(S.soonTitle)} lead={t(S.soonSub)}>
      <ul className="trays" ref={trays}>
        {modules.map((m) => (
          <li key={m.id} className={`tray t-${m.id}`}>
            <ModuleArt art={m.art} />
            <div><span className="tape">{t(S.soon)}</span><h2>{t(m.name)}</h2><p>{t(m.about)}</p></div>
          </li>
        ))}
      </ul>
    </Screen>
  );
}
