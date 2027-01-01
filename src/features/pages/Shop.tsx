import { useState } from 'react';
import { Arrow } from '../../components/bits';
import { Icon, type IconName } from '../../components/icons';
import { Screen } from '../../components/Shell';
import { business as b } from '../../config/business';
import { useI18n } from '../../i18n/I18n';
import { S } from '../../i18n/strings';
import { Link } from '../../router';
import { copyText } from '../review/copy';

/** Shop details, each shown only once it is filled in src/config/business.ts. */
export function Shop() {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const share = async () => {
    if (navigator.share) return void navigator.share({ title: b.name, url: location.origin }).catch(() => { /* closed by the person */ });
    if (await copyText(location.origin)) { setCopied(true); setTimeout(() => setCopied(false), 2500); }
  };
  const contact: [IconName, string, string][] = [
    ...(b.phone ? [['call', t(S.call), `tel:${b.phone.replace(/[^\d+]/g, '')}`] as [IconName, string, string]] : []),
    ...(b.whatsapp ? [['enquiry', 'WhatsApp', `https://wa.me/${b.whatsapp}`] as [IconName, string, string]] : []),
    ...(b.mapsUrl ? [['pin', t(S.directions), b.mapsUrl] as [IconName, string, string]] : []),
    ...(b.instagram ? [['camera', 'Instagram', b.instagram] as [IconName, string, string]] : []),
  ];
  return (
    <Screen title={b.name} lead={t(S.shopSub)}>
      {(b.address || b.hours) && <address>{b.address}{b.address && b.hours && <br />}{b.hours}</address>}
      {contact.length > 0
        ? <ul className="tiles contact">{contact.map(([icon, name, href]) => <li key={href}><a href={href} {...(href.startsWith('tel:') ? {} : { target: '_blank', rel: 'noopener noreferrer' })}><Icon name={icon} /><span>{name}</span></a></li>)}</ul>
        : <p className="note">{t(S.noContact)}</p>}
      {b.photos.length > 0 && <div className="photos">{b.photos.map((p) => <img key={p.src} src={p.src} alt={p.alt} loading="lazy" />)}</div>}
      <h2>{t(S.howReviews)}</h2>
      <ul className="facts">
        {([['up', S.promise1, S.promise1b], ['custom', S.promise2, S.promise2b], ['star', S.promise3, S.promise3b]] as const).map(([icon, h, x]) => (
          <li key={h.en}><Icon name={icon} /><div><h3>{t(h)}</h3><p>{t(x)}</p></div></li>
        ))}
      </ul>
      <ul className="menu">
        <li><button type="button" onClick={() => void share()}><Icon name="share" /><span role="status">{t(copied ? S.linkCopied : S.share)}</span><Arrow /></button></li>
        <li><Link href="/privacy"><Icon name="lock" /><span>{t(S.privacy)}</span><Arrow /></Link></li>
      </ul>
      {b.credit && <p className="credit">{t(S.partOf)} {b.credit}</p>}
    </Screen>
  );
}
