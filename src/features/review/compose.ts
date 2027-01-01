/**
 * The built-in writer. It is used when the AI is not set up, busy, slow or wrong, so a customer always gets a draft.
 * It only joins up what the customer chose or typed. It has no opinions of its own: how the visit went is mentioned
 * only if the customer said so. {s} is the shop, {x} is what they chose.
 */
import { business } from '../../config/business';
import type { Lang } from '../../i18n/lang';
import { journeyById, type Answers, type JourneyId, type Length } from './journey';

type Lines = Record<Lang, string[]>;
const buy: Lines = {
  en: ['I bought {x} from {s}.', 'Picked up {x} at {s}.', 'Went to {s} and bought {x}.', '{s} is where I bought {x}.'],
  hi: ['{s} से {x} की ख़रीदारी की।', '{x} के लिए {s} गए थे और ख़रीदारी वहीं से की।', '{x} की ख़रीदारी {s} से हुई।', 'ख़रीदारी {s} से की: {x}।'],
  hl: ['{s} se {x} ki shopping ki.', '{x} ke liye {s} gaye the aur wahin se kharida.', '{x} {s} se hi kharida.', 'Shopping {s} se ki: {x}.'],
};
const OPEN: Record<JourneyId, Lines> = {
  phone: buy,
  accessory: buy,
  custom: {
    en: ['I got {x} made at {s}.', 'Went to {s} to get my phone customized: {x}.', 'Got my phone customized at {s}. I chose {x}.', 'Had {x} done at {s}.'],
    hi: ['{s} में फ़ोन कस्टमाइज़ कराया: {x}।', '{x} का काम {s} से कराया।', '{x} के लिए {s} गए थे और काम वहीं कराया।', 'फ़ोन का कस्टमाइज़ेशन {s} में कराया। काम था: {x}।'],
    hl: ['{s} mein phone customize karaya: {x}.', '{x} ka kaam {s} se karaya.', '{x} ke liye {s} gaye the aur kaam wahin karaya.', 'Phone ka customization {s} mein karaya. Kaam tha: {x}.'],
  },
  repair: {
    en: ['I got my phone repaired at {s}. It was for {x}.', 'Took my phone to {s} for a repair. The issue was {x}.', 'Went to {s} for a phone repair, for {x}.', 'Had a phone repair done at {s}. What needed fixing: {x}.'],
    hi: ['{s} में फ़ोन ठीक कराया। दिक़्क़त थी: {x}।', 'फ़ोन की रिपेयर {s} से कराई। काम था: {x}।', '{x} की वजह से फ़ोन {s} में दिखाया और ठीक कराया।', 'फ़ोन रिपेयर के लिए {s} गए थे। ठीक कराना था: {x}।'],
    hl: ['{s} mein phone repair karaya. Problem thi: {x}.', 'Phone ki repair {s} se karayi. Kaam tha: {x}.', '{x} ki wajah se phone {s} mein dikhaya aur repair karaya.', 'Phone repair ke liye {s} gaye the. Theek karana tha: {x}.'],
  },
  enquiry: {
    en: ['I went to {s} to ask about {x}.', 'Stopped at {s} with a question about {x}.', 'Visited {s} and asked about {x}.', 'Asked about {x} at {s}.'],
    hi: ['{x} के बारे में पूछने {s} गए थे।', '{s} में {x} के बारे में पूछा।', '{s} जाकर {x} के बारे में बात की।', 'सवाल {x} के बारे में था, इसलिए {s} गए थे।'],
    hl: ['{x} ke baare mein poochne {s} gaye the.', '{s} mein {x} ke baare mein poocha.', '{s} jaakar {x} ke baare mein baat ki.', 'Sawaal {x} ke baare mein tha, isliye {s} gaye the.'],
  },
  visit: {
    en: ['I visited {s} {x}.', 'Went to {s} {x}.', 'Stopped by {s} {x}.', 'Was at {s} {x}.'],
    hi: ['{s} गए थे, {x}।', '{x} {s} जाना हुआ।', '{s} जाना हुआ, {x}।', '{x} {s} गए थे।'],
    hl: ['{s} gaye the, {x}.', '{x} {s} jaana hua.', '{s} jaana hua, {x}.', '{x} {s} gaye the.'],
  },
};
/** Said when only "Something else" was chosen. The customer's own detail follows it. */
const PLAIN: Record<JourneyId, Record<Lang, string>> = {
  phone: { en: 'a phone', hi: 'फ़ोन', hl: 'phone' },
  accessory: { en: 'a mobile accessory', hi: 'मोबाइल एक्सेसरी', hl: 'mobile accessory' },
  custom: { en: 'a custom design', hi: 'कस्टम डिज़ाइन', hl: 'custom design' },
  repair: { en: 'a problem with the phone', hi: 'फ़ोन की ख़राबी', hl: 'phone ki kharabi' },
  enquiry: { en: 'something I needed', hi: 'अपने काम की चीज़', hl: 'apne kaam ki cheez' },
  visit: { en: 'for some work', hi: 'काम से', hl: 'kaam se' },
};
const FEEL: Record<string, Lines> = {
  good: {
    en: ['It was a good experience.', 'It went well.', 'Overall, my experience was good.'],
    hi: ['अनुभव अच्छा रहा।', 'कुल मिलाकर अच्छा रहा।', 'मेरा अनुभव अच्छा था।'],
    hl: ['Experience achha raha.', 'Overall achha raha.', 'Mera experience achha tha.'],
  },
  mixed: {
    en: ['It was a mixed experience.', 'Some of it was good and some of it was not.', 'Overall, my experience was mixed.'],
    hi: ['अनुभव मिला-जुला रहा।', 'कुछ बातें अच्छी रहीं, कुछ नहीं।', 'कुल मिलाकर अनुभव मिला-जुला था।'],
    hl: ['Experience mixed raha.', 'Kuch baatein achhi rahi, kuch nahi.', 'Overall experience mixed tha.'],
  },
  bad: {
    en: ['It was not a good experience.', 'It did not go well.', 'Overall, my experience was not good.'],
    hi: ['अनुभव अच्छा नहीं रहा।', 'कुल मिलाकर अच्छा नहीं रहा।', 'मेरा अनुभव अच्छा नहीं था।'],
    hl: ['Experience achha nahi raha.', 'Overall achha nahi raha.', 'Mera experience achha nahi tha.'],
  },
};
const CLOSE: Lines = {
  en: ['Sharing this for anyone planning a visit.', 'Posting this in case it helps someone else.'],
  hi: ['जो लोग जाने की सोच रहे हैं, उनके लिए यह लिखा है।', 'शायद किसी और के काम आए, इसलिए लिखा है।'],
  hl: ['Jo log jaane ka soch rahe hain, unke liye likha hai.', 'Shayad kisi aur ke kaam aaye, isliye likha hai.'],
};
const AND: Record<Lang, string> = { en: ' and ', hi: ' और ', hl: ' aur ' };
const join = (x: string[], lang: Lang) => (x.length < 2 ? x.join('') : x.slice(0, -1).join(', ') + AND[lang] + x[x.length - 1]);
const sentence = (s: string, lang: Lang) => {
  const x = s.trim().replace(/^\p{Ll}/u, (c) => c.toUpperCase());
  return !x || /[.!?।]$/.test(x) ? x : x + (lang === 'hi' ? '।' : '.');
};

/** `turn` picks the wording, so each press of Regenerate reads differently. */
export function compose(a: Answers, lang: Lang, length: Length, turn: number): string {
  const j = journeyById(a.journey)!;
  const picked = j.options.filter((x) => a.options.includes(x.id) && x.id !== 'other');
  const spoken = (s: string) => (lang === 'hl' ? s.toLowerCase() : s);
  const names = picked.map((x) => (lang === 'en' ? x.fact : spoken(x.label[lang])));
  const at = <T,>(list: T[], shift = 0) => list[(turn + shift) % list.length];
  const detail = a.detail.trim();
  const what = (names.length ? join(names, lang) : PLAIN[j.id][lang]) + (detail ? ` (${detail})` : '');
  const open = sentence(at(OPEN[j.id][lang]).replace('{x}', () => what).replace('{s}', () => business.name), lang);
  const feel = a.overall ? at(FEEL[a.overall][lang]) : '';
  const own = sentence(a.note, lang);
  const parts = length === 'short' ? [open, own || feel] : [open, feel, own, length === 'long' ? at(CLOSE[lang]) : ''];
  /* A chosen "mixed" or "not good" is never dropped to save space. */
  if (length === 'short' && own && feel && a.overall !== 'good') parts.splice(1, 0, feel);
  return parts.filter(Boolean).join(' ');
}
