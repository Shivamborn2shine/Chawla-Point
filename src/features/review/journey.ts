/**
 * The review journeys. Each visit type has its own subcategories, one outcome question and its own feedback points,
 * so nobody is asked something that does not apply to them. To change the options, edit this file only.
 *
 * `outcome`, `aspects` and `prompt` are not asked at present: the shop wanted a shorter review. The writer still understands them.
 *
 * `fact` is the plain-English statement handed to the AI. It must say exactly what the option says and nothing more.
 */
import { l, type Text } from '../../i18n/lang.js';

export type Option = { id: string; label: Text; fact: string };
export type Aspect = { id: string; label: Text; fact: string };
export type Journey = {
  id: JourneyId;
  label: Text;
  fact: string;
  ask: Text;
  options: Option[];
  detail: Text;
  outcome: { ask: Text; options: Option[] };
  aspects: Aspect[];
  prompt: Text;
};
export type JourneyId = 'phone' | 'accessory' | 'custom' | 'repair' | 'enquiry' | 'visit';

const o = (id: string, fact: string, label: Text): Option => ({ id, label, fact });
const other = o('other', 'something else', l('Something else', 'कुछ और', 'Kuch aur'));

const staff = o('staff', 'staff behaviour', l('Staff', 'स्टाफ़ का व्यवहार', 'Staff ka behaviour'));
const wait = o('wait', 'waiting time', l('Waiting time', 'इंतज़ार का समय', 'Waiting time'));
const price = o('price', 'price', l('Price', 'कीमत', 'Price'));

export const OVERALL: Option[] = [
  o('good', 'good', l('Good', 'अच्छा', 'Achha')),
  o('mixed', 'mixed', l('Mixed', 'मिला-जुला', 'Mixed')),
  o('bad', 'not good', l('Not good', 'अच्छा नहीं', 'Achha nahi')),
];

export const JOURNEYS: Journey[] = [
  {
    id: 'phone',
    label: l('Bought a phone', 'फ़ोन ख़रीदा', 'Phone kharida'),
    fact: 'bought a mobile phone',
    ask: l('What kind of phone?', 'कौन सा फ़ोन?', 'Kaunsa phone?'),
    options: [
      o('smartphone', 'a smartphone', l('Smartphone', 'स्मार्टफ़ोन', 'Smartphone')),
      o('keypad', 'a keypad phone', l('Keypad phone', 'कीपैड फ़ोन', 'Keypad phone')),
      other,
    ],
    detail: l('Brand or model', 'ब्रांड या मॉडल', 'Brand ya model'),
    outcome: {
      ask: l('Was it the phone you wanted?', 'क्या यह वही फ़ोन था जो आप चाहते थे?', 'Kya yeh wahi phone tha jo aap chahte the?'),
      options: [
        o('yes', 'it was the phone they wanted', l('Yes', 'हाँ', 'Haan')),
        o('partly', 'it was close to the phone they wanted, but not exactly', l('Close to it', 'लगभग', 'Lagbhag')),
        o('no', 'it was not the phone they wanted', l('No', 'नहीं', 'Nahi')),
      ],
    },
    aspects: [
      o('range', 'range of phones', l('Range of phones', 'फ़ोन के विकल्प', 'Phones ki range')),
      o('guidance', 'how the options were explained', l('Explaining options', 'विकल्प समझाना', 'Options samjhana')),
      price,
      o('setup', 'setup and billing', l('Setup and billing', 'सेटअप और बिलिंग', 'Setup aur billing')),
      staff, wait,
    ],
    prompt: l('What do you remember about buying it?', 'ख़रीदते समय की कौन सी बात याद है?', 'Kharidte waqt ki kaunsi baat yaad hai?'),
  },
  {
    id: 'accessory',
    label: l('Bought an accessory', 'एक्सेसरी ख़रीदी', 'Accessory kharidi'),
    fact: 'bought a mobile accessory',
    ask: l('What did you buy?', 'आपने क्या ख़रीदा?', 'Kya kharida?'),
    options: [
      o('cover', 'a phone cover', l('Phone cover', 'फ़ोन कवर', 'Phone cover')),
      o('guard', 'a screen guard', l('Screen guard', 'स्क्रीन गार्ड', 'Screen guard')),
      o('charger', 'a charger or cable', l('Charger or cable', 'चार्जर या केबल', 'Charger ya cable')),
      o('audio', 'earphones or a speaker', l('Earphones or speaker', 'ईयरफ़ोन या स्पीकर', 'Earphones ya speaker')),
      o('power', 'a power bank', l('Power bank', 'पावर बैंक', 'Power bank')),
      o('holder', 'a holder or stand', l('Holder or stand', 'होल्डर या स्टैंड', 'Holder ya stand')),
      other,
    ],
    detail: l('Brand, or the phone it is for', 'ब्रांड, या किस फ़ोन के लिए', 'Brand, ya kis phone ke liye'),
    outcome: {
      ask: l('Does it fit or work as it should?', 'क्या यह ठीक से फ़िट है या काम कर रहा है?', 'Kya yeh theek se fit hai ya kaam kar raha hai?'),
      options: [
        o('yes', 'it fits or works as it should', l('Yes', 'हाँ', 'Haan')),
        o('partly', 'it only partly fits or works as it should', l('Partly', 'थोड़ा-बहुत', 'Thoda-bahut')),
        o('no', 'it does not fit or work as it should', l('No', 'नहीं', 'Nahi')),
        o('untested', 'they have not used it yet', l('Not used yet', 'अभी इस्तेमाल नहीं किया', 'Abhi use nahi kiya')),
      ],
    },
    aspects: [
      o('range', 'choice of accessories', l('Choice', 'विकल्प', 'Options')),
      o('quality', 'product quality', l('Product quality', 'प्रोडक्ट की क्वालिटी', 'Product quality')),
      price,
      o('guidance', 'help choosing', l('Help choosing', 'चुनने में मदद', 'Choose karne mein help')),
      staff, wait,
    ],
    prompt: l('How has it been so far?', 'अब तक कैसा रहा?', 'Ab tak kaisa raha?'),
  },
  {
    id: 'custom',
    label: l('Customized my phone', 'फ़ोन कस्टमाइज़ कराया', 'Phone customize karaya'),
    fact: 'had phone customization done',
    ask: l('What did you get made?', 'क्या बनवाया?', 'Kya banwaya?'),
    options: [
      o('printed', 'a printed cover', l('Printed cover', 'प्रिंटेड कवर', 'Printed cover')),
      o('skin', 'a skin or wrap', l('Skin or wrap', 'स्किन या रैप', 'Skin ya wrap')),
      o('photo', 'a design with a name or photo', l('Name or photo design', 'नाम या फ़ोटो वाला डिज़ाइन', 'Naam ya photo wala design')),
      other,
    ],
    detail: l('Phone model or design', 'फ़ोन मॉडल या डिज़ाइन', 'Phone model ya design'),
    outcome: {
      ask: l('Did it match what you asked for?', 'क्या यह वैसा ही बना जैसा आपने कहा था?', 'Kya waisa hi bana jaisa aapne bola tha?'),
      options: [
        o('yes', 'the result matched what they asked for', l('Yes', 'हाँ', 'Haan')),
        o('partly', 'the result only partly matched what they asked for', l('Partly', 'थोड़ा-बहुत', 'Thoda-bahut')),
        o('no', 'the result did not match what they asked for', l('No', 'नहीं', 'Nahi')),
      ],
    },
    aspects: [
      o('designs', 'design options', l('Design options', 'डिज़ाइन के विकल्प', 'Design options')),
      o('finish', 'print and finish', l('Print and finish', 'प्रिंट और फ़िनिश', 'Print aur finish')),
      o('listening', 'how well they understood the idea', l('Understanding my idea', 'मेरी बात समझना', 'Mera idea samajhna')),
      o('time', 'time taken', l('Time taken', 'लगा हुआ समय', 'Kitna time laga')),
      price, staff,
    ],
    prompt: l('How did the finished piece turn out?', 'तैयार होकर कैसा लगा?', 'Ready hone ke baad kaisa laga?'),
  },
  {
    id: 'repair',
    label: l('Got a repair', 'फ़ोन ठीक कराया', 'Phone repair karaya'),
    fact: 'had a phone repaired or serviced',
    ask: l('What needed fixing?', 'क्या ठीक कराना था?', 'Kya theek karana tha?'),
    options: [
      o('screen', 'the screen', l('Screen', 'स्क्रीन', 'Screen')),
      o('battery', 'the battery', l('Battery', 'बैटरी', 'Battery')),
      o('charging', 'charging', l('Charging', 'चार्जिंग', 'Charging')),
      o('sound', 'the speaker or mic', l('Speaker or mic', 'स्पीकर या माइक', 'Speaker ya mic')),
      o('camera', 'the camera', l('Camera', 'कैमरा', 'Camera')),
      o('software', 'a software problem', l('Software', 'सॉफ़्टवेयर', 'Software')),
      o('water', 'water damage', l('Water damage', 'पानी से ख़राबी', 'Paani se kharabi')),
      other,
    ],
    detail: l('Phone model', 'फ़ोन मॉडल', 'Phone model'),
    outcome: {
      ask: l('Is it working properly now?', 'क्या अब फ़ोन ठीक चल रहा है?', 'Kya ab phone theek chal raha hai?'),
      options: [
        o('yes', 'the phone is working properly now', l('Yes', 'हाँ', 'Haan')),
        o('partly', 'the phone is only partly working properly now', l('Partly', 'थोड़ा-बहुत', 'Thoda-bahut')),
        o('no', 'the phone is still not working properly', l('No', 'नहीं', 'Nahi')),
        o('early', 'it is too early to say whether the repair worked', l('Too early to say', 'अभी कहना जल्दी है', 'Abhi kehna jaldi hai')),
      ],
    },
    aspects: [
      o('explain', 'how the problem was explained', l('Explaining the problem', 'समस्या समझाना', 'Problem samjhana')),
      o('work', 'quality of the repair work', l('Repair work', 'रिपेयर का काम', 'Repair ka kaam')),
      o('time', 'time taken', l('Time taken', 'लगा हुआ समय', 'Kitna time laga')),
      price,
      o('updates', 'updates during the repair', l('Updates', 'बीच में जानकारी देना', 'Beech mein updates')),
      staff,
    ],
    prompt: l('What was wrong, and how did it go?', 'क्या ख़राबी थी, और कैसा रहा?', 'Kya kharabi thi, aur kaisa raha?'),
  },
  {
    id: 'enquiry',
    label: l('Asked about something', 'कुछ पूछने गए', 'Kuch poochne gaye'),
    fact: 'made an enquiry at the shop',
    ask: l('What did you ask about?', 'किस बारे में पूछा?', 'Kis baare mein poocha?'),
    options: [
      o('phone', 'a phone', l('A phone', 'फ़ोन', 'Phone')),
      o('accessory', 'an accessory', l('An accessory', 'एक्सेसरी', 'Accessory')),
      o('custom', 'customization', l('Customization', 'कस्टमाइज़ेशन', 'Customization')),
      o('repair', 'a repair', l('A repair', 'रिपेयर', 'Repair')),
      other,
    ],
    detail: l('The product or problem', 'प्रोडक्ट या समस्या', 'Product ya problem'),
    outcome: {
      ask: l('Did you get the answer you needed?', 'क्या आपको सही जवाब मिला?', 'Kya aapko sahi jawab mila?'),
      options: [
        o('yes', 'they got the answer they needed', l('Yes', 'हाँ', 'Haan')),
        o('partly', 'they only partly got the answer they needed', l('Partly', 'थोड़ा-बहुत', 'Thoda-bahut')),
        o('no', 'they did not get the answer they needed', l('No', 'नहीं', 'Nahi')),
      ],
    },
    aspects: [
      o('knowledge', 'product knowledge', l('Knowledge', 'जानकारी', 'Jaankari')),
      o('options', 'options shown', l('Options shown', 'दिखाए गए विकल्प', 'Dikhaye gaye options')),
      o('pricing', 'price information', l('Price information', 'कीमत की जानकारी', 'Price ki jaankari')),
      staff, wait,
    ],
    prompt: l('How was your question handled?', 'आपके सवाल पर कैसा जवाब मिला?', 'Aapke sawaal par kaisa response mila?'),
  },
  {
    id: 'visit',
    label: l('Just visited', 'बस दुकान देखी', 'Bas shop visit ki'),
    fact: 'visited the shop',
    ask: l('What brought you in?', 'किसलिए आए थे?', 'Kisliye aaye the?'),
    options: [
      o('browse', 'to look around', l('Looking around', 'देखने', 'Dekhne')),
      o('company', 'to accompany someone', l('Came with someone', 'किसी के साथ', 'Kisi ke saath')),
      o('pickup', 'to pick something up', l('Picking something up', 'कुछ लेने', 'Kuch pick up karne')),
      other,
    ],
    detail: l('Anything you looked at', 'आपने क्या देखा', 'Kya dekha'),
    outcome: {
      ask: l('Did you find what you came for?', 'जिसके लिए आए थे, वह मिला?', 'Jiske liye aaye the, woh mila?'),
      options: [
        o('yes', 'they found what they came for', l('Yes', 'हाँ', 'Haan')),
        o('partly', 'they only partly found what they came for', l('Partly', 'थोड़ा-बहुत', 'Thoda-bahut')),
        o('no', 'they did not find what they came for', l('No', 'नहीं', 'Nahi')),
        o('looking', 'they were only looking', l('Only looking', 'बस देख रहे थे', 'Bas dekh rahe the')),
      ],
    },
    aspects: [
      o('range', 'range of products', l('Range of products', 'सामान के विकल्प', 'Products ki range')),
      o('display', 'display and layout', l('Display and layout', 'सजावट और लेआउट', 'Display aur layout')),
      o('clean', 'cleanliness', l('Cleanliness', 'साफ़-सफ़ाई', 'Saaf-safai')),
      staff, wait,
    ],
    prompt: l('What stood out on your visit?', 'दुकान में क्या ख़ास लगा?', 'Visit mein kya alag laga?'),
  },
];

export const journeyById = (id: unknown) => JOURNEYS.find((j) => j.id === id);

export type Length = 'short' | 'medium' | 'long';
export const LENGTHS: Length[] = ['short', 'medium', 'long'];
export const MAX = { note: 600, detail: 80 };

export type Answers = {
  journey: JourneyId | null;
  options: string[];
  detail: string;
  overall: string | null;
  outcome: string | null;
  aspects: Record<string, 'good' | 'bad'>;
  note: string;
};
export const emptyAnswers = (journey: JourneyId | null = null): Answers => ({
  journey, options: [], detail: '', overall: null, outcome: null, aspects: {}, note: '',
});

const words = (s: string) => s.trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

/** Is there enough here to write a review without making anything up? Shared by the browser and the server. */
export function enoughDetail(a: Answers): boolean {
  if (words(a.note) >= 4) return true;
  if (words(a.detail) || a.options.some((x) => x !== 'other')) return true;
  const points = Object.keys(a.aspects).length + (a.outcome ? 1 : 0) + (a.overall ? 1 : 0) + (words(a.note) ? 1 : 0);
  return points >= 2;
}
